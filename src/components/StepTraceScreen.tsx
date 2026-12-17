import React, { useMemo, useState } from 'react';
import type { Destination } from '../types/graph';
import { buildTourismGraph } from '../algorithms/graphBuilder';
import { dfsIterative, dfsRecursive, traceDfsExecution } from '../algorithms/dfs';

interface Props {
  destinations: Destination[];
  radiusKm: number;
}

export const StepTraceScreen: React.FC<Props> = ({ destinations, radiusKm }) => {
  const cities = useMemo(
    () => Array.from(new Set(destinations.map((d) => d.city))),
    [destinations]
  );

  const [city, setCity] = useState<string>(() =>
    destinations.some((d) => d.city === 'Surabaya') ? 'Surabaya' : cities[0] || ''
  );
  const [mode, setMode] = useState<'iterative' | 'recursive'>('iterative');

  const cityDestinations = useMemo(
    () => destinations.filter((d) => d.city === city),
    [destinations, city]
  );

  const [startId, setStartId] = useState<number>(() => cityDestinations[0]?.id ?? 1);
  const [targetId, setTargetId] = useState<number>(
    () => cityDestinations[Math.min(5, cityDestinations.length - 1)]?.id ?? 2
  );

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const list = destinations.filter((d) => d.city === nextCity);
    if (list.length >= 2) {
      setStartId(list[0].id);
      setTargetId(list[Math.min(5, list.length - 1)].id);
    } else if (list.length === 1) {
      setStartId(list[0].id);
      setTargetId(list[0].id);
    }
  };

  const graph = useMemo(
    () => buildTourismGraph(cityDestinations, radiusKm),
    [cityDestinations, radiusKm]
  );

  const iterSummary = useMemo(
    () => dfsIterative(graph.adjList, startId, targetId),
    [graph, startId, targetId]
  );
  const recSummary = useMemo(
    () => dfsRecursive(graph.adjList, startId, targetId),
    [graph, startId, targetId]
  );

  const traceSteps = useMemo(
    () => traceDfsExecution(graph.adjList, startId, targetId, mode, 100),
    [graph, startId, targetId, mode]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Simulasi Langkah Penelusuran Stack
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Bandingkan urutan kunjungan simpul dan kedalaman tumpukan antara versi iteratif dan
              rekursif.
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
              Explicit Stack (Iteratif)
            </button>
            <button
              onClick={() => setMode('recursive')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                mode === 'recursive'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Call Stack (Rekursif)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Wilayah Kota</label>
            <select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Titik Awal</label>
            <select
              value={startId}
              onChange={(e) => setStartId(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              {cityDestinations.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} - {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Titik Tujuan</label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              {cityDestinations.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} - {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs tabular-nums">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="font-semibold text-slate-900">Ringkasan DFS Iteratif</div>
            <div className="text-slate-700">
              Tinggi stack maks: <strong>{iterSummary.maxStackDepth}</strong> · Simpul dikunjungi:{' '}
              <strong>{iterSummary.visitedCount}</strong> · Operasi:{' '}
              <strong>{iterSummary.operations.toLocaleString('id-ID')}</strong>
            </div>
            <div className="flex flex-wrap items-center gap-y-1.5 pt-0.5">
              <span className="text-slate-500 mr-2">Urutan kunjungan:</span>
              {iterSummary.visitedOrder.slice(0, 8).map((id, idx, arr) => (
                <React.Fragment key={`${id}-${idx}`}>
                  <span className="px-2 py-0.5 border border-slate-300 bg-white text-slate-800 font-semibold rounded-xs">
                    {id}
                  </span>
                  {idx < arr.length - 1 && (
                    <span className="mx-1.5 text-slate-400 font-semibold select-none">--</span>
                  )}
                </React.Fragment>
              ))}
              {iterSummary.visitedOrder.length > 8 && (
                <span className="ml-2 text-slate-500">
                  (+{iterSummary.visitedOrder.length - 8} lainnya)
                </span>
              )}
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="font-semibold text-slate-900">Ringkasan DFS Rekursif</div>
            <div className="text-slate-700">
              Tinggi stack maks: <strong>{recSummary.maxStackDepth}</strong> · Simpul dikunjungi:{' '}
              <strong>{recSummary.visitedCount}</strong> · Operasi:{' '}
              <strong>{recSummary.operations.toLocaleString('id-ID')}</strong>
            </div>
            <div className="flex flex-wrap items-center gap-y-1.5 pt-0.5">
              <span className="text-slate-500 mr-2">Urutan kunjungan:</span>
              {recSummary.visitedOrder.slice(0, 8).map((id, idx, arr) => (
                <React.Fragment key={`${id}-${idx}`}>
                  <span className="px-2 py-0.5 border border-slate-300 bg-white text-slate-800 font-semibold rounded-xs">
                    {id}
                  </span>
                  {idx < arr.length - 1 && (
                    <span className="mx-1.5 text-slate-400 font-semibold select-none">--</span>
                  )}
                </React.Fragment>
              ))}
              {recSummary.visitedOrder.length > 8 && (
                <span className="ml-2 text-slate-500">
                  (+{recSummary.visitedOrder.length - 8} lainnya)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-800">
          Catatan Langkah Penelusuran (maksimal 100 langkah pertama)
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-white text-slate-600 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-5 py-3 font-semibold">Langkah</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Keterangan</th>
                <th className="px-5 py-3 font-semibold">Tinggi Stack</th>
                <th className="px-5 py-3 font-semibold">Isi Stack</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {traceSteps.map((s) => (
                <tr key={s.step} className="hover:bg-slate-50">
                  <td className="px-5 py-2.5 text-slate-500">{s.step}</td>
                  <td className="px-5 py-2.5 font-semibold text-slate-800">{s.action}</td>
                  <td className="px-5 py-2.5 text-slate-700">{s.detail}</td>
                  <td className="px-5 py-2.5">{s.stackDepth}</td>
                  <td className="px-5 py-2.5 text-slate-500">
                    {s.stackSnapshot.length === 0
                      ? 'Kosong'
                      : `${s.stackSnapshot
                          .slice(-6)
                          .map((id) => `#${id}`)
                          .join(', ')}${
                          s.stackSnapshot.length > 6 ? ` (+${s.stackSnapshot.length - 6})` : ''
                        }`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};