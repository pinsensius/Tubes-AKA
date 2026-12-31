export interface Destination {
  id: number;
  name: string;
  city: string;
  category: string;
  price: number;
  rating: number;
  lat: number;
  long: number;
}

// setiap edge memiliki nomor lokasi edge(key) dan distancenya
export interface Edge {
  to: number;
  distanceKm: number;
}

// pada setiap adjlist terdapat sebuah data map yang berisi key (nomor) dan edgenya
export type AdjacencyList = Map<number, Edge[]>;

//Examplenya untuk pnguunann radus 5 km ( n <= 5.00): 
/*
211 => [
  { to: 220, distanceKm: 4.76 }, // Dusun Bambu
  { to: 225, distanceKm: 3.84 }, // Orchid Forest Cikole
  { to: 246, distanceKm: 4.56 }, // Curug Tilu Leuwi Opat
  { to: 261, distanceKm: 4.18 }, // Ciwangun Indah Camp Official
  { to: 273, distanceKm: 4.92 }, // Curug Bugbrug
  { to: 275, distanceKm: 4.81 }, // Curug Cipanas
  { to: 289, distanceKm: 4.34 }  // Curug Aseupan
]
*/

export interface DFSResult {
  mode: 'iterative' | 'recursive';
  connected: boolean;
  path: number[];
  visitedOrder: number[];
  totalDistanceKm: number;
  visitedCount: number;
  operations: number;
  maxStackDepth: number;
  executionTimeMs: number;
}

export interface TraceStep {
  step: number;
  action: 'VISIT' | 'CHECK_EDGE' | 'PUSH_OR_CALL' | 'BACKTRACK' | 'FOUND';
  nodeId: number;
  detail: string;
  stackDepth: number;
  stackSnapshot: number[];
}

export interface ConnectedCluster {
  clusterId: number;
  nodeIds: number[];
  size: number;
  cities: string[];
}