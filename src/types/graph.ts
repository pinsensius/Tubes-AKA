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

export interface Edge {
  to: number;
  distanceKm: number;
}

export type AdjacencyList = Map<number, Edge[]>;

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