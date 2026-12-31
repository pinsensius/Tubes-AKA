import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Destination } from '../types/graph';
import { buildTourismGraph } from '../algorithms/graphBuilder';
import { dfsIterative, dfsRecursive } from '../algorithms/dfs';

interface Props {
  destinations: Destination[];
  radiusKm: number;
  onRadiusChange: (r: number) => void;
}

function measureAvgMs<T>(
  fn: () => T,
  minBatchMs = 5,
  maxRuns = 10_000,
): { result: T; avgMs: number } {
  // 1. Ambil hasil asli sekaligus warm-up JIT (dibatasi 1 ms agar graf besar tidak lag)
  const warmupStart = performance.now();
  let result = fn();
  for (let i = 1; i < 20 && performance.now() - warmupStart < 1; i++) {
    result = fn();
  }

  // 2. Pengukuran batch adaptif (berhenti saat total >= 5 ms atau mencapai 10.000 putaran)
  let runs = 0;
  let elapsed = 0;
  const start = performance.now();

  while (runs < maxRuns && elapsed < minBatchMs) {
    result = fn();
    runs++;
    elapsed = performance.now() - start;
  }

  return { result, avgMs: elapsed / runs };
}

function formatMs(ms: number): string {
  if (ms <= 0) return '< 0.0001';
  return ms < 0.001 ? ms.toFixed(6) : ms.toFixed(4);
}

const MAP_W = 640;
const MAP_H = 400;
const DEFAULT_VIEW = { x: 0, y: 0, w: MAP_W, h: MAP_H };

export const RoutePlannerScreen: React.FC<Props> = ({
  destinations,
  radiusKm,
  onRadiusChange,
}) => {
  const cities = useMemo(
    () => ['Semua Kota', ...Array.from(new Set(destinations.map((d) => d.city)))],
    [destinations]
  );

  const [selectedCity, setSelectedCity] = useState<string>(() =>
    destinations.some((d) => d.city === 'Bandung') ? 'Bandung' : 'Semua Kota'
  );
  const [activeMode, setActiveMode] = useState<'iterative' | 'recursive'>('iterative');

  const filteredDestinations = useMemo(() => {
    if (selectedCity === 'Semua Kota') return destinations;
    return destinations.filter((d) => d.city === selectedCity);
  }, [destinations, selectedCity]);

  const [startId, setStartId] = useState<number>(
    () => filteredDestinations[0]?.id ?? destinations[0]?.id ?? 1
  );
  const [targetId, setTargetId] = useState<number>(
    () => filteredDestinations[Math.min(10, filteredDestinations.length - 1)]?.id ?? 2
  );

  const handleCityChange = (city: string) => {
    setSelectedCity(city);
    const nextList =
      city === 'Semua Kota' ? destinations : destinations.filter((d) => d.city === city);
    if (nextList.length >= 2) {
      setStartId(nextList[0].id);
      setTargetId(nextList[Math.min(10, nextList.length - 1)].id);
    } else if (nextList.length === 1) {
      setStartId(nextList[0].id);
      setTargetId(nextList[0].id);
    }
  };

  const graph = useMemo(
    () => buildTourismGraph(filteredDestinations, radiusKm),
    [filteredDestinations, radiusKm]
  );

  const { result: iterativeRes, avgMs: iterativeAvgMs } = useMemo(() => {
    if (!graph.adjList.has(startId) || !graph.adjList.has(targetId)) {
      return { result: null, avgMs: 0 };
    }
    return measureAvgMs(() => dfsIterative(graph.adjList, startId, targetId));
  }, [graph, startId, targetId]);

  const { result: recursiveRes, avgMs: recursiveAvgMs } = useMemo(() => {
    if (!graph.adjList.has(startId) || !graph.adjList.has(targetId)) {
      return { result: null, avgMs: 0 };
    }
    return measureAvgMs(() => dfsRecursive(graph.adjList, startId, targetId));
  }, [graph, startId, targetId]);

  const activeResult = activeMode === 'iterative' ? iterativeRes : recursiveRes;

  const destMap = useMemo(() => {
    const map = new Map<number, Destination>();
    destinations.forEach((d) => map.set(d.id, d));
    return map;
  }, [destinations]);

  const iterativePackagePrice = useMemo(() => {
    if (!iterativeRes?.connected) return 0;
    return iterativeRes.path.reduce((sum, id) => sum + (destMap.get(id)?.price ?? 0), 0);
  }, [iterativeRes, destMap]);

  const recursivePackagePrice = useMemo(() => {
    if (!recursiveRes?.connected) return 0;
    return recursiveRes.path.reduce((sum, id) => sum + (destMap.get(id)?.price ?? 0), 0);
  }, [recursiveRes, destMap]);

  const svgPoints = useMemo(() => {
    if (filteredDestinations.length === 0) return new Map<number, { x: number; y: number }>();
    const lats = filteredDestinations.map((d) => d.lat);
    const longs = filteredDestinations.map((d) => d.long);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLong = Math.min(...longs);
    const maxLong = Math.max(...longs);

    const pad = 32;
    const w = 640 - pad * 2;
    const h = 400 - pad * 2;

    const map = new Map<number, { x: number; y: number }>();
    filteredDestinations.forEach((d) => {
      const nx = maxLong === minLong ? 0.5 : (d.long - minLong) / (maxLong - minLong);
      const ny = maxLat === minLat ? 0.5 : (d.lat - minLat) / (maxLat - minLat);
      map.set(d.id, {
        x: pad + nx * w,
        y: pad + (1 - ny) * h,
      });
    });
    return map;
  }, [filteredDestinations]);

  const backgroundEdges = useMemo(() => {
    const lines: React.ReactNode[] = [];
    const step = Math.max(1, Math.floor(graph.edgeCount / 3000));
    let seen = 0;

    for (const [uId, edges] of graph.adjList.entries()) {
      const p1 = svgPoints.get(uId);
      if (!p1) continue;
      for (const edge of edges) {
        if (uId >= edge.to) continue;
        seen++;
        if (seen % step !== 0) continue;
        const p2 = svgPoints.get(edge.to);
        if (!p2) continue;
        lines.push(
          <line
            key={`${uId}-${edge.to}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke="#cbd5e1"
            strokeWidth={0.8}
            strokeOpacity={0.55}
            vectorEffect="non-scaling-stroke"
          />
        );
      }
    }
    return lines;
  }, [graph, svgPoints]);

  const pathSet = useMemo(() => new Set(activeResult?.path ?? []), [activeResult]);

  const [mapView, setMapView] = useState(DEFAULT_VIEW);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const zoomFactor = MAP_W / mapView.w;

  const clampView = (x: number, y: number, w: number) => {
    const nextW = Math.min(MAP_W, Math.max(16, w));
    const nextH = nextW * (MAP_H / MAP_W);
    const maxX = MAP_W - nextW;
    const maxY = MAP_H - nextH;
    return {
      x: Math.min(maxX, Math.max(0, x)),
      y: Math.min(maxY, Math.max(0, y)),
      w: nextW,
      h: nextH,
    };
  };

  const zoomBy = (scale: number) => {
    setMapView((v) => {
      const nextW = Math.min(MAP_W, Math.max(16, v.w * scale));
      const nextH = nextW * (MAP_H / MAP_W);
      const cx = v.x + v.w / 2;
      const cy = v.y + v.h / 2;
      return clampView(cx - nextW / 2, cy - nextH / 2, nextW);
    });
  };

  const handleFocusPath = () => {
    if (!activeResult?.connected || activeResult.path.length === 0) return;
    const pts = activeResult.path
      .map((id) => svgPoints.get(id))
      .filter((p): p is { x: number; y: number } => Boolean(p));
    if (pts.length === 0) return;

    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const spanX = Math.max(maxX - minX, 12);
    const spanY = Math.max(maxY - minY, 12);
    const vw = Math.max(spanX * 2.2, spanY * 2.2 * (MAP_W / MAP_H), 20);
    const vh = vw * (MAP_H / MAP_W);
    setMapView(clampView((minX + maxX) / 2 - vw / 2, (minY + maxY) / 2 - vh / 2, vw));
  };

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const scale = e.deltaY < 0 ? 0.8 : 1.25;
      setMapView((v) => {
        const nextW = Math.min(MAP_W, Math.max(16, v.w * scale));
        const nextH = nextW * (MAP_H / MAP_W);
        const uni = Math.max(v.w / rect.width, v.h / rect.height);
        const ox = (rect.width - v.w / uni) / 2;
        const oy = (rect.height - v.h / uni) / 2;
        const rx = (e.clientX - rect.left - ox) * uni;
        const ry = (e.clientY - rect.top - oy) * uni;
        return clampView(v.x + rx - (rx / v.w) * nextW, v.y + ry - (ry / v.h) * nextH, nextW);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cek Keterhubungan Rute Wisata
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih lokasi awal dan tujuan untuk menyusun paket wisata yang saling terhubung.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs">
            <button
              onClick={() => setActiveMode('iterative')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                activeMode === 'iterative'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              DFS Iteratif
            </button>
            <button
              onClick={() => setActiveMode('recursive')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                activeMode === 'recursive'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              DFS Rekursif
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Wilayah Kota</label>
            <select
              value={selectedCity}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Destinasi Awal
            </label>
            <select
              value={startId}
              onChange={(e) => setStartId(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {filteredDestinations.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} - {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Destinasi Tujuan
            </label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {filteredDestinations.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} - {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5 tabular-nums">
              <span>Jarak Maksimal Antar-Titik</span>
              <span className="text-blue-600 font-semibold">{radiusKm} km</span>
            </div>
            <input
              type="range"
              min={3}
              max={160}
              value={radiusKm}
              onChange={(e) => onRadiusChange(Number(e.target.value))}
              className="w-full accent-blue-600 mt-2"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>3 km</span>
              <span>160 km</span>
            </div>
          </div>
        </div>
      </div>

      {iterativeRes && recursiveRes && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  activeResult?.connected ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              <span className={activeResult?.connected ? 'text-emerald-700' : 'text-rose-700'}>
                {activeResult?.connected
                  ? `Rute Ditemukan (${activeResult.path.length} Destinasi)`
                  : 'Rute Tidak Terhubung pada Radius Ini'}
              </span>
            </div>
            <span className="text-slate-500 tabular-nums">
              Graf aktif: {graph.vertexCount} simpul dan {graph.edgeCount.toLocaleString('id-ID')}{' '}
              jalur penghubung
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-slate-200 text-slate-500 bg-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Metode DFS</th>
                  <th className="px-4 py-3 font-semibold">Jumlah Pemberhentian</th>
                  <th className="px-4 py-3 font-semibold">Simpul Dikunjungi</th>
                  <th className="px-4 py-3 font-semibold">Total Operasi</th>
                  <th className="px-4 py-3 font-semibold">Tinggi Stack Maks</th>
                  <th className="px-4 py-3 font-semibold">Waktu (ms)</th>
                  <th className="px-4 py-3 font-semibold">Jarak Tempuh</th>
                  <th className="px-4 py-3 font-semibold">Estimasi Tiket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className={activeMode === 'iterative' ? 'bg-blue-50/40' : ''}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    Iteratif (Explicit Stack)
                  </td>
                  <td className="px-4 py-3">{iterativeRes.path.length} tempat</td>
                  <td className="px-4 py-3">{iterativeRes.visitedCount} destinasi</td>
                  <td className="px-4 py-3">{iterativeRes.operations.toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3">{iterativeRes.maxStackDepth}</td>
                  <td className="px-4 py-3 text-blue-600 font-medium">
                    {formatMs(iterativeAvgMs)}
                  </td>
                  <td className="px-4 py-3">
                    {iterativeRes.connected ? `${iterativeRes.totalDistanceKm.toFixed(1)} km` : '-'}
                  </td>
                  <td className="px-4 py-3">
                    {iterativeRes.connected
                      ? `Rp ${iterativePackagePrice.toLocaleString('id-ID')}`
                      : '-'}
                  </td>
                </tr>
                <tr className={activeMode === 'recursive' ? 'bg-blue-50/40' : ''}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    Rekursif (Call Stack)
                  </td>
                  <td className="px-4 py-3">{recursiveRes.path.length} tempat</td>
                  <td className="px-4 py-3">{recursiveRes.visitedCount} destinasi</td>
                  <td className="px-4 py-3">{recursiveRes.operations.toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3">{recursiveRes.maxStackDepth}</td>
                  <td className="px-4 py-3 text-emerald-600 font-medium">
                    {formatMs(recursiveAvgMs)}
                  </td>
                  <td className="px-4 py-3">
                    {recursiveRes.connected ? `${recursiveRes.totalDistanceKm.toFixed(1)} km` : '-'}
                  </td>
                  <td className="px-4 py-3">
                    {recursiveRes.connected
                      ? `Rp ${recursivePackagePrice.toLocaleString('id-ID')}`
                      : '-'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
            <span className="font-semibold text-slate-900">
              Peta Sebaran dan Jalur Kunjungan ({selectedCity})
            </span>
            <div className="flex flex-wrap items-center gap-3 text-slate-600">
              <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={handleFocusPath}
                  disabled={!activeResult?.connected}
                  className="px-2 py-0.5 rounded bg-white text-slate-700 hover:text-blue-600 disabled:opacity-40 cursor-pointer"
                >
                  Fokus Jalur
                </button>
                <button
                  type="button"
                  onClick={() => zoomBy(0.75)}
                  className="px-2 py-0.5 rounded bg-white text-slate-700 hover:text-blue-600 cursor-pointer"
                  title="Perbesar"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => zoomBy(1.33)}
                  className="px-2 py-0.5 rounded bg-white text-slate-700 hover:text-blue-600 cursor-pointer"
                  title="Perkecil"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setMapView(DEFAULT_VIEW)}
                  className="px-2 py-0.5 rounded bg-white text-slate-700 hover:text-blue-600 cursor-pointer"
                >
                  Reset
                </button>
              </div>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Titik Awal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Titik Tujuan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Jalur DFS
              </span>
            </div>
          </div>

          <svg
            ref={svgRef}
            viewBox={`${mapView.x} ${mapView.y} ${mapView.w} ${mapView.h}`}
            className="w-full h-[410px] bg-slate-50 rounded-lg border border-slate-200 cursor-grab active:cursor-grabbing select-none"
            onMouseDown={(e) => {
              dragRef.current = { x: e.clientX, y: e.clientY };
            }}
            onMouseMove={(e) => {
              if (!dragRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const dx = e.clientX - dragRef.current.x;
              const dy = e.clientY - dragRef.current.y;
              dragRef.current = { x: e.clientX, y: e.clientY };
              setMapView((v) => {
                const uni = Math.max(v.w / rect.width, v.h / rect.height);
                return clampView(v.x - dx * uni, v.y - dy * uni, v.w);
              });
            }}
            onMouseUp={() => {
              dragRef.current = null;
            }}
            onMouseLeave={() => {
              dragRef.current = null;
            }}
          >
            {backgroundEdges}

            {activeResult?.connected &&
              activeResult.path.map((nodeId, idx) => {
                if (idx === activeResult.path.length - 1) return null;
                const p1 = svgPoints.get(nodeId);
                const p2 = svgPoints.get(activeResult.path[idx + 1]);
                if (!p1 || !p2) return null;
                return (
                  <line
                    key={`path-${nodeId}-${activeResult.path[idx + 1]}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}

            {filteredDestinations.map((d) => {
              const pt = svgPoints.get(d.id);
              if (!pt) return null;
              const isStart = d.id === startId;
              const isTarget = d.id === targetId;
              const inPath = pathSet.has(d.id);

              let fill = '#94a3b8';
              let radius = 3.5;
              if (inPath) {
                fill = '#2563eb';
                radius = 5;
              }
              if (isStart) {
                fill = '#059669';
                radius = 7;
              }
              if (isTarget) {
                fill = '#e11d48';
                radius = 7;
              }

              return (
                <circle
                  key={d.id}
                  cx={pt.x}
                  cy={pt.y}
                  r={radius / zoomFactor}
                  fill={fill}
                  stroke="#ffffff"
                  strokeWidth={1 / zoomFactor}
                >
                  <title>
                    #{d.id} {d.name} ({d.category})
                  </title>
                </circle>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-4 bg-white p-5 rounded-xl border border-slate-200 flex flex-col max-h-[485px]">
          <div className="text-xs font-semibold text-slate-900 mb-3">
            Urutan Paket Wisata ({activeResult?.path.length ?? 0} Pemberhentian)
          </div>

          {!activeResult?.connected ? (
            <div className="text-xs text-slate-600 bg-slate-50 p-4 rounded-lg border border-slate-200 leading-relaxed">
              Kedua lokasi wisata terpisah jarak lebih dari <strong>{radiusKm} km</strong> per
              langkahnya. Perbesar slider jarak maksimal di atas atau pilih destinasi yang berada
              dalam satu area kota.
            </div>
          ) : (
            <div className="overflow-y-auto space-y-2.5 pr-1">
              {activeResult.path.map((id, index) => {
                const dest = destMap.get(id);
                if (!dest) return null;
                return (
                  <div
                    key={`${id}-${index}`}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-semibold flex items-center justify-center shrink-0 tabular-nums">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 truncate">{dest.name}</div>
                      <div className="text-slate-500 mt-0.5">
                        {dest.city} · {dest.category}
                      </div>
                      <div className="text-slate-700 font-medium mt-1 tabular-nums">
                        Tiket Rp {dest.price.toLocaleString('id-ID')} · Rating {dest.rating}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};