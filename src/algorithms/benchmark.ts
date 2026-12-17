import type { AdjacencyList, Destination } from '../types/graph';
import { buildTourismGraph } from './graphBuilder';
import {
  dfsIterative,
  dfsRecursive,
  fullGraphDfsIterative,
  fullGraphDfsRecursive,
} from './dfs';

export type BenchmarkMode = 'full' | 'worst' | 'best';

export interface BenchmarkScenario {
  count: number;
  radiusKm: number;
}

export interface BenchmarkRow {
  scenario: string;
  mode: BenchmarkMode;
  v: number;
  e: number;
  vPlusE: number;
  radiusKm: number;
  iterativeOps: number;
  recursiveOps: number;
  maxStackDepth: number;
  iterativeMs: number;
  recursiveMs: number;
}

export const DEFAULT_SCENARIOS: BenchmarkScenario[] = [
  { count: 50, radiusKm: 15 },
  { count: 100, radiusKm: 15 },
  { count: 160, radiusKm: 20 },
  { count: 230, radiusKm: 25 },
  { count: 300, radiusKm: 30 },
  { count: 370, radiusKm: 40 },
  { count: 437, radiusKm: 50 },
  { count: 437, radiusKm: 100 },
  { count: 437, radiusKm: 150 },
  { count: 437, radiusKm: 720 },
];

function findHighestDegreeNode(adjList: AdjacencyList): number {
  let bestId = -1;
  let maxDeg = -1;
  for (const [id, edges] of adjList.entries()) {
    if (edges.length > maxDeg) {
      maxDeg = edges.length;
      bestId = id;
    }
  }
  return bestId;
}

export function runComplexityBenchmark(
  allDestinations: Destination[],
  options: {
    scenarios: BenchmarkScenario[];
    mode: BenchmarkMode;
    iterations: number;
  }
): BenchmarkRow[] {
  const { scenarios, mode, iterations } = options;
  const safeIterations = Math.max(10, Math.min(5000, Math.floor(iterations)));
  const warmupRuns = Math.min(30, Math.max(5, Math.floor(safeIterations / 5)));
  const results: BenchmarkRow[] = [];

  for (let idx = 0; idx < scenarios.length; idx++) {
    const sc = scenarios[idx];
    const clampedCount = Math.max(2, Math.min(allDestinations.length, Math.floor(sc.count)));
    const clampedRadius = Math.max(1, Math.min(720, sc.radiusKm));
    const subset = allDestinations.slice(0, clampedCount);
    const { adjList, vertexCount, edgeCount } = buildTourismGraph(subset, clampedRadius);

    const hubId = findHighestDegreeNode(adjList);
    const firstNeighborId = adjList.get(hubId)?.[0]?.to ?? hubId;
    const targetId = mode === 'best' ? firstNeighborId : -1;

    const runIter = () =>
      mode === 'full'
        ? fullGraphDfsIterative(adjList)
        : dfsIterative(adjList, hubId, targetId);

    const runRec = () =>
      mode === 'full'
        ? fullGraphDfsRecursive(adjList)
        : dfsRecursive(adjList, hubId, targetId);

    for (let w = 0; w < warmupRuns; w++) {
      runIter();
      runRec();
    }

    let lastIterOps = 0;
    let lastRecOps = 0;
    let lastMaxStack = 0;

    const iterStart = performance.now();
    for (let i = 0; i < safeIterations; i++) {
      const r = runIter();
      lastIterOps = r.operations;
      lastMaxStack = r.maxStackDepth;
    }
    const iterAvgMs = (performance.now() - iterStart) / safeIterations;

    const recStart = performance.now();
    for (let i = 0; i < safeIterations; i++) {
      const r = runRec();
      lastRecOps = r.operations;
    }
    const recAvgMs = (performance.now() - recStart) / safeIterations;

    results.push({
      scenario: `Skenario ${idx + 1} (${vertexCount} V, R=${clampedRadius} km)`,
      mode,
      v: vertexCount,
      e: edgeCount,
      vPlusE: vertexCount + edgeCount,
      radiusKm: clampedRadius,
      iterativeOps: lastIterOps,
      recursiveOps: lastRecOps,
      maxStackDepth: lastMaxStack,
      iterativeMs: Number(iterAvgMs.toFixed(6)),
      recursiveMs: Number(recAvgMs.toFixed(6)),
    });
  }

  return results;
}