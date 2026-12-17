import React, { useMemo, useState } from 'react';
import type { Destination } from '../types/graph';
import { buildTourismGraph } from '../algorithms/graphBuilder';
import { analyzeClusters } from '../algorithms/dfs';

interface Props {
  destinations: Destination[];
  radiusKm: number;
  onRadiusChange: (r: number) => void;
}

export const ReachabilityScreen: React.FC<Props> = ({
  destinations,
  radiusKm,
  onRadiusChange,
}) => {
  const [basecampId, setBasecampId] = useState<number>(destinations[0]?.id ?? 1);
  const [mode, setMode] = useState<'iterative' | 'recursive'>('iterative');

  const destMap = useMemo(() => {
    const m = new Map<number, Destination>();
    destinations.forEach((d) => m.set(d.id, d));
    return m;
  }, [destinations]);

  const graph = useMemo(
    () => buildTourismGraph(destinations, radiusKm),
    [destinations, radiusKm]
  );

  const clusterAnalysis = useMemo(
    () => analyzeClusters(graph.adjList, destMap, mode),
    [graph, destMap, mode]
  );

  const reachableCluster = useMemo(() => {
    return clusterAnalysis.clusters.find((c) => c.nodeIds.includes(basecampId));
  }, [clusterAnalysis, basecampId]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Analisis Jangkauan dan Klaster Wilayah
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Melihat semua destinasi yang bisa dikunjungi dari satu titik awal dan pengelompokan
              wilayahnya.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs">
            <button
              onClick={() => setMode('iterative')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                mode === 'iterative'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              DFS Iteratif
            </button>
            <button
              onClick={() => setMode('recursive')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                mode === 'recursive'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              DFS Rekursif
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Titik Awal Keberangkatan
            </label>
            <select
              value={basecampId}
              onChange={(e) => setBasecampId(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} - {d.name} ({d.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5 tabular-nums">
              <span>Radius Koneksi Antar-Titik</span>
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
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-2 tabular-nums">
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-xs text-slate-500">Total Klaster Terpisah</div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              {clusterAnalysis.clusters.length} klaster
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-xs text-slate-500">Destinasi Terjangkau</div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              {reachableCluster?.size ?? 0} tempat
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-xs text-slate-500">Total Operasi</div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              {clusterAnalysis.operations.toLocaleString('id-ID')}
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-xs text-slate-500">Waktu Eksekusi</div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              {clusterAnalysis.executionTimeMs.toFixed(3)} ms
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-xs text-slate-500">Cakupan Kota</div>
            <div className="text-sm font-semibold text-slate-900 mt-1.5">
              {reachableCluster?.cities.join(', ') || '-'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-900 mb-3">
            Daftar Klaster Wilayah ({clusterAnalysis.clusters.length} Kelompok)
          </div>
          <div className="overflow-x-auto max-h-96 border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-semibold">Klaster</th>
                  <th className="px-4 py-3 font-semibold">Jumlah Titik</th>
                  <th className="px-4 py-3 font-semibold">Wilayah Kota</th>
                  <th className="px-4 py-3 font-semibold">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clusterAnalysis.clusters.map((c) => {
                  const hasBasecamp = c.nodeIds.includes(basecampId);
                  return (
                    <tr key={c.clusterId} className={hasBasecamp ? 'bg-blue-50/60 font-medium' : ''}>
                      <td className="px-4 py-2.5 text-slate-600">Klaster {c.clusterId}</td>
                      <td className="px-4 py-2.5">{c.size} destinasi</td>
                      <td className="px-4 py-2.5 text-slate-700">{c.cities.join(', ')}</td>
                      <td className="px-4 py-2.5">
                        {hasBasecamp ? (
                          <span className="text-emerald-700 font-semibold">Lokasi dipilih</span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-900 mb-3">
            Destinasi yang Dapat Dikunjungi dari #{basecampId} {destMap.get(basecampId)?.name}
          </div>
          <div className="overflow-y-auto max-h-96 space-y-2 pr-1">
            {(reachableCluster?.nodeIds ?? []).map((id) => {
              const d = destMap.get(id);
              if (!d) return null;
              return (
                <div
                  key={id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex justify-between items-center gap-2"
                >
                  <div className="truncate">
                    <span className="text-slate-400 font-medium">#{d.id}</span>{' '}
                    <span className="font-semibold text-slate-800">{d.name}</span>
                    <span className="text-slate-500"> · {d.city}</span>
                  </div>
                  <span className="text-slate-600 shrink-0">{d.category}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};