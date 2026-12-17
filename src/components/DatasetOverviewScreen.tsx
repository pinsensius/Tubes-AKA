import React, { useMemo, useState } from 'react';
import type { Destination } from '../types/graph';
import { buildTourismGraph } from '../algorithms/graphBuilder';

interface Props {
  destinations: Destination[];
  radiusKm: number;
  onRadiusChange: (r: number) => void;
}

export const DatasetOverviewScreen: React.FC<Props> = ({
  destinations,
  radiusKm,
  onRadiusChange,
}) => {
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('Semua Kota');
  const [inspectId, setInspectId] = useState<number>(destinations[0]?.id ?? 1);

  const cities = useMemo(
    () => ['Semua Kota', ...Array.from(new Set(destinations.map((d) => d.city)))],
    [destinations]
  );

  const graph = useMemo(
    () => buildTourismGraph(destinations, radiusKm),
    [destinations, radiusKm]
  );

  const destMap = useMemo(() => {
    const m = new Map<number, Destination>();
    destinations.forEach((d) => m.set(d.id, d));
    return m;
  }, [destinations]);

  const filteredRows = useMemo(() => {
    return destinations.filter((d) => {
      const matchCity = cityFilter === 'Semua Kota' || d.city === cityFilter;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        String(d.id) === q;
      return matchCity && matchQuery;
    });
  }, [destinations, cityFilter, search]);

  const maxPossibleEdges = (graph.vertexCount * (graph.vertexCount - 1)) / 2;
  const densityPct = maxPossibleEdges > 0 ? (graph.edgeCount / maxPossibleEdges) * 100 : 0;
  const avgDegree = graph.vertexCount > 0 ? (2 * graph.edgeCount) / graph.vertexCount : 0;
  const inspectedNeighbors = graph.adjList.get(inspectId) || [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="text-xs text-slate-500">Total Destinasi (V)</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{graph.vertexCount}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="text-xs text-slate-500">Jalur Penghubung (E)</div>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {graph.edgeCount.toLocaleString('id-ID')}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="text-xs text-slate-500">Rata-rata Tetangga</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{avgDegree.toFixed(1)}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="text-xs text-slate-500">Kepadatan Graf</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{densityPct.toFixed(2)}%</div>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-xs font-medium text-slate-700 shrink-0 tabular-nums">
            Atur batas jarak antar-destinasi: <strong className="text-blue-600">{radiusKm} km</strong>
          </span>
          <input
            type="range"
            min={3}
            max={160}
            value={radiusKm}
            onChange={(e) => onRadiusChange(Number(e.target.value))}
            className="flex-1 accent-blue-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama tempat wisata, kategori, atau nomor ID..."
              className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto max-h-[420px] border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Nama Destinasi</th>
                  <th className="px-4 py-3 font-semibold">Kota</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Jumlah Tetangga</th>
                  <th className="px-4 py-3 font-semibold text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((d) => {
                  const deg = graph.adjList.get(d.id)?.length ?? 0;
                  const isSelected = d.id === inspectId;
                  return (
                    <tr
                      key={d.id}
                      className={isSelected ? 'bg-blue-50/60 font-medium' : 'hover:bg-slate-50'}
                    >
                      <td className="px-4 py-2.5 text-slate-500">#{d.id}</td>
                      <td className="px-4 py-2.5 text-slate-900 font-medium">{d.name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{d.city}</td>
                      <td className="px-4 py-2.5 text-slate-600">{d.category}</td>
                      <td className="px-4 py-2.5">{deg} lokasi</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => setInspectId(d.id)}
                          className="px-3 py-1 text-xs font-medium border border-slate-300 rounded-md bg-white hover:bg-blue-600 hover:text-white hover:border-blue-600 transition cursor-pointer"
                        >
                          Lihat Tetangga
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="text-xs text-slate-500">
            Menampilkan {filteredRows.length} dari {destinations.length} destinasi wisata
          </div>
        </div>

        <div className="lg:col-span-4 bg-white p-5 rounded-xl border border-slate-200 flex flex-col max-h-[530px]">
          <div className="text-xs font-medium text-blue-600">Daftar Tetangga (Adjacency List)</div>
          <div className="font-bold text-sm text-slate-900 mt-1">
            #{inspectId}: {destMap.get(inspectId)?.name}
          </div>
          <p className="text-xs text-slate-500 mt-1 mb-3">
            Terhubung dengan {inspectedNeighbors.length} lokasi dalam radius {radiusKm} km:
          </p>

          <div className="overflow-y-auto flex-1 space-y-2 pr-1">
            {inspectedNeighbors.length === 0 ? (
              <div className="text-xs text-slate-500 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                Belum ada tempat wisata lain yang masuk dalam radius {radiusKm} km dari lokasi ini.
              </div>
            ) : (
              inspectedNeighbors.map((edge) => {
                const nb = destMap.get(edge.to);
                return (
                  <div
                    key={edge.to}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex justify-between items-center gap-2"
                  >
                    <div className="truncate">
                      <span className="text-slate-400 font-medium">#{edge.to}</span>{' '}
                      <span className="font-semibold text-slate-800">{nb?.name}</span>
                      <div className="text-slate-500 mt-0.5">{nb?.city}</div>
                    </div>
                    <span className="font-semibold text-slate-700 shrink-0 tabular-nums">
                      {edge.distanceKm.toFixed(1)} km
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};