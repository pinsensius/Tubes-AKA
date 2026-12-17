import React, { useState } from 'react';
import type { Destination } from '../types/graph';
import {
  type BenchmarkMode,
  type BenchmarkRow,
  type BenchmarkScenario,
  DEFAULT_SCENARIOS,
  runComplexityBenchmark,
} from '../algorithms/benchmark';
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

const MODE_LABELS: Record<BenchmarkMode, string> = {
  full: 'Full-Graph DFS (Theta(V + E))',
  worst: 'Worst Case: Tujuan Tidak Terhubung (O(V + E))',
  best: 'Best Case: Tetangga Pertama Langsung (O(1))',
};

export const BenchmarkScreen: React.FC<Props> = ({ destinations }) => {
  const [rows, setRows] = useState<BenchmarkRow[]>([]);
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<BenchmarkMode>('full');
  const [iterations, setIterations] = useState<number>(300);
  const [usePresetScenarios, setUsePresetScenarios] = useState<boolean>(true);
  const [customSizesText, setCustomSizesText] = useState<string>(
    '50, 100, 150, 200, 250, 300, 350, 400, 437'
  );
  const [fixedRadiusKm, setFixedRadiusKm] = useState<number>(50);
  const [inputError, setInputError] = useState<string | null>(null);

  const parseCustomScenarios = (): BenchmarkScenario[] | null => {
    const maxV = destinations.length;
    const rawValues = customSizesText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 2 && n <= maxV)
      .map((n) => Math.floor(n));

    const uniqueSorted = Array.from(new Set(rawValues)).sort((a, b) => a - b);
    if (uniqueSorted.length === 0) {
      setInputError(`Masukkan minimal satu ukuran input V berupa angka antara 2 sampai ${maxV}.`);
      return null;
    }

    setInputError(null);
    return uniqueSorted.map((count) => ({ count, radiusKm: fixedRadiusKm }));
  };

  const handleRun = () => {
    const scenariosToRun = usePresetScenarios ? DEFAULT_SCENARIOS : parseCustomScenarios();
    if (!scenariosToRun) return;

    setInputError(null);
    setRunning(true);
    setTimeout(() => {
      const res = runComplexityBenchmark(destinations, {
        scenarios: scenariosToRun,
        mode,
        iterations,
      });
      setRows(res);
      setRunning(false);
    }, 30);
  };

  const handleDownloadCsv = () => {
    if (rows.length === 0) return;
    const header =
      'Skenario,Mode,V,E,V+E,Radius_km,Operasi_Iteratif,Operasi_Rekursif,Max_Stack,DFS_Iteratif_ms,DFS_Rekursif_ms\n';
    const body = rows
      .map(
        (r) =>
          `"${r.scenario}","${r.mode}",${r.v},${r.e},${r.vPlusE},${r.radiusKm},${r.iterativeOps},${r.recursiveOps},${r.maxStackDepth},${r.iterativeMs},${r.recursiveMs}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hasil_benchmark_dfs_${mode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pengujian Empiris Kompleksitas DFS Iteratif vs Rekursif
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Menggunakan pengukuran waktu batch untuk menguji skenario Best Case, Worst Case, dan
              penelusuran graf penuh hingga graf lengkap (R = 720 km).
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1.5">Skenario Uji</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as BenchmarkMode)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="full">{MODE_LABELS.full}</option>
              <option value="worst">{MODE_LABELS.worst}</option>
              <option value="best">{MODE_LABELS.best}</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1.5">
              Konfigurasi Ukuran Input
            </label>
            <select
              value={usePresetScenarios ? 'preset' : 'custom'}
              onChange={(e) => setUsePresetScenarios(e.target.value === 'preset')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="preset">Preset 10 Skenario (50 V hingga graf lengkap 437 V)</option>
              <option value="custom">Tentukan Ukuran V dan Radius Sendiri</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1.5">
              Jumlah Pengulangan (10 sampai 5000)
            </label>
            <input
              type="number"
              min={10}
              max={5000}
              value={iterations}
              onChange={(e) => setIterations(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {!usePresetScenarios && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
            <div className="md:col-span-2">
              <label className="block font-medium text-slate-700 mb-1.5">
                Daftar Jumlah Destinasi V (pisahkan dengan koma, rentang 2 sampai{' '}
                {destinations.length})
              </label>
              <input
                type="text"
                value={customSizesText}
                onChange={(e) => setCustomSizesText(e.target.value)}
                placeholder="Contoh: 20, 50, 100, 200, 300, 437"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1.5 tabular-nums">
                <span>Radius Tetap (R)</span>
                <span className="text-blue-600 font-semibold">{fixedRadiusKm} km</span>
              </div>
              <input
                type="range"
                min={3}
                max={720}
                value={fixedRadiusKm}
                onChange={(e) => setFixedRadiusKm(Number(e.target.value))}
                className="w-full accent-blue-600 mt-2"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>3 km</span>
                <span>720 km (graf lengkap)</span>
              </div>
            </div>
          </div>
        )}

        {inputError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {inputError}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="bg-white p-14 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
          Pilih skenario dan ukuran input, lalu tekan <strong>Jalankan Pengujian</strong> untuk
          melihat perbandingan waktu eksekusi serta grafik proporsional terhadap V + E.
        </div>
      ) : (
        <>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="text-xs font-semibold text-slate-900">
                Kurva Waktu Eksekusi Rata-rata (ms) terhadap Ukuran Input (V + E)
              </div>
              <span className="text-[11px] text-slate-500">
                Mode aktif: {MODE_LABELS[rows[0].mode]}
              </span>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 10, right: 24, left: 16, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="vPlusE"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tickFormatter={(v) => Number(v).toLocaleString('id-ID')}
                    label={{
                      value: 'Ukuran Input (V + E)',
                      position: 'insideBottom',
                      offset: -14,
                      fontSize: 12,
                    }}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    domain={[0, 'auto']}
                    label={{
                      value: 'Waktu Rata-rata (ms)',
                      angle: -90,
                      position: 'insideLeft',
                      offset: -4,
                      fontSize: 12,
                    }}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    labelFormatter={(label) => `V + E = ${Number(label).toLocaleString('id-ID')}`}
                  />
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
                    <th className="px-4 py-3 font-semibold">Skenario</th>
                    <th className="px-4 py-3 font-semibold">Simpul (V)</th>
                    <th className="px-4 py-3 font-semibold">Jalur (E)</th>
                    <th className="px-4 py-3 font-semibold text-slate-900">V + E</th>
                    <th className="px-4 py-3 font-semibold">Op. Iteratif</th>
                    <th className="px-4 py-3 font-semibold">Op. Rekursif</th>
                    <th className="px-4 py-3 font-semibold">Stack Maks</th>
                    <th className="px-4 py-3 font-semibold text-blue-600">Iteratif (ms)</th>
                    <th className="px-4 py-3 font-semibold text-emerald-600">Rekursif (ms)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{r.scenario}</td>
                      <td className="px-4 py-3">{r.v}</td>
                      <td className="px-4 py-3">{r.e.toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {r.vPlusE.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3">{r.iterativeOps.toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3">{r.recursiveOps.toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3">{r.maxStackDepth}</td>
                      <td className="px-4 py-3 font-medium text-blue-600">
                        {r.iterativeMs.toFixed(6)}
                      </td>
                      <td className="px-4 py-3 font-medium text-emerald-600">
                        {r.recursiveMs.toFixed(6)}
                      </td>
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