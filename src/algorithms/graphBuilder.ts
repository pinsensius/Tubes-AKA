import type { AdjacencyList, Destination } from '../types/graph';

// Menghitung jarak geografis (km) antara dua titik koordinat Lat/Long
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius bumi dalam km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Membangun graf tak berarah dalam bentuk Adjacency List
export function buildTourismGraph(
  destinations: Destination[],
  maxRadiusKm: number
): { adjList: AdjacencyList; vertexCount: number; edgeCount: number } {
  const adjList: AdjacencyList = new Map();
  let edgeCount = 0;

  // Daftarkan seluruh simpul maksudnya vertex
  for (const dest of destinations) {
    adjList.set(dest.id, []);
  }

  // Hubungkan dua simpul dengan sisi atau edge jika jaraknya <= maxRadiusKm
  for (let i = 0; i < destinations.length; i++) {
    for (let j = i + 1; j < destinations.length; j++) {
      const u = destinations[i];
      const v = destinations[j];
      const dist = haversineKm(u.lat, u.long, v.lat, v.long);

      if (dist <= maxRadiusKm) {
        //Mengapa ada 2E di kompleksitas worst karena setiap ada edge(hubungan/koneksi antar v) maka akan masuk 2 entry ke adjlist
        adjList.get(u.id)!.push({ to: v.id, distanceKm: dist });
        adjList.get(v.id)!.push({ to: u.id, distanceKm: dist });
        edgeCount++;
      }
    }
  }

  return {
    adjList,
    vertexCount: destinations.length,
    edgeCount,
  };
}