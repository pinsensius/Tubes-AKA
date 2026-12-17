import React, { useState } from 'react';
import type { Destination } from '../types/graph';
import { type BenchmarkRow, runComplexityBenchmark } from '../algorithms/benchmark';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface Props {
  destinations: Destination[];
}

export const BenchmarkScreen: React.FC<Props> = ({ destinations }) => {
  const [rows, setRows] = useState<BenchmarkRow[]>([]);
  const [running, setRunning] = useState(false);

  const handleRun = () => {
    setRunning(true);
    setTimeout(() => {
      const res = runComplexityBenchmark(destinations, 300);
      setRows(res);
      setRunning(false);
    }, 50);
  };

  const handleDownloadCsv = () => {
    if (rows.length === 0) return;
    const header = 'Skenario,V,E,V+E,Radius_km,Operasi_Dasar,DFS_Iteratif_ms,DFS_Rekursif_ms\n';
    const body = rows
      .map(
        (r) =>
          `"${r.scenario}",${r.v},${r.e},${r.vPlusE},${r.radiusKm},${r.operations},${r.iterativeMs},${r.recursiveMs}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hasil_benchmark_dfs_aka.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Pengujian Empiris Kompleksitas O(V + E)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mengukur rata-rata waktu eksekusi (300 kali pengulangan) pada 9 variasi jumlah simpul
            dan jalur.
          </p>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={handleRun}
            disabled={running}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition cursor-pointer"
          >
            {running ? 'Sedang Menguji...' : 'Jalankan Pengujian'}
          </button>

          {rows.length > 0 && (
            <button
              onClick={handleDownloadCsv}
              className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold px-4 py-2.5 rounded-lg transition cursor-pointer"
            >
              Unduh CSV
            </button>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white p-14 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
          Belum ada data pengujian. Tekan tombol <strong>Jalankan Pengujian</strong> untuk melihat
          grafik pertumbuhan waktu eksekusi terhadap ukuran graf.
        </div>
      ) : (
        <>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <div className="text-xs font-semibold text-slate-900 mb-4">
              Kurva Waktu Eksekusi Rata-rata (ms) terhadap Ukuran Input (V + E)
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="vPlusE"
                    label={{
                      value: 'Ukuran Input (V + E)',
                      position: 'insideBottom',
                      offset: -10,
                      fontSize: 12,
                    }}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    label={{
                      value: 'Waktu Rata-rata (ms)',
                      angle: -90,
                      position: 'insideLeft',
                      fontSize: 12,
                    }}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Legend verticalAlign="top" height={36} />
                  <Line
                    type="monotone"
                    dataKey="iterativeMs"
                    name="DFS Iteratif (ms)"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="recursiveMs"
                    name="DFS Rekursif (ms)"
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Skenario</th>
                    <th className="px-5 py-3 font-semibold">Simpul (V)</th>
                    <th className="px-5 py-3 font-semibold">Jalur (E)</th>
                    <th className="px-5 py-3 font-semibold text-slate-900">V + E</th>
                    <th className="px-5 py-3 font-semibold">Total Operasi</th>
                    <th className="px-5 py-3 font-semibold text-blue-600">Iteratif (ms)</th>
                    <th className="px-5 py-3 font-semibold text-emerald-600">Rekursif (ms)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {r.scenario.replace(/^Skenario \d+ /, '')}
                      </td>
                      <td className="px-5 py-3">{r.v}</td>
                      <td className="px-5 py-3">{r.e.toLocaleString('id-ID')}</td>
                      <td className="px-5 py-3 font-bold text-slate-900">
                        {r.vPlusE.toLocaleString('id-ID')}
                      </td>
                      <td className="px-5 py-3">{r.operations.toLocaleString('id-ID')}</td>
                      <td className="px-5 py-3 font-medium text-blue-600">{r.iterativeMs}</td>
                      <td className="px-5 py-3 font-medium text-emerald-600">{r.recursiveMs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};