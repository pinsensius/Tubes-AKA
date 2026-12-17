import type { AdjacencyList, Destination } from '../types/graph';
import { buildTourismGraph } from './graphBuilder';

export interface BenchmarkRow {
  scenario: string;
  v: number;
  e: number;
  vPlusE: number;
  radiusKm: number;
  operations: number;
  iterativeMs: number;
  recursiveMs: number;
}

// Penelusuran DFS Iteratif menyeluruh pada graf G = (V, E) untuk mengukur batas atas O(V + E)
function fullGraphDfsIterative(adjList: AdjacencyList): { timeMs: number; ops: number } {
  const start = performance.now();
  const visited = new Set<number>();
  let ops = 0;

  for (const startNode of adjList.keys()) {
    ops++; // Evaluasi simpul pada loop utama (total V kali)
    if (visited.has(startNode)) continue;

    const stack: number[] = [startNode];
    visited.add(startNode);
    ops++; // Kunjungan simpul awal komponen

    while (stack.length > 0) {
      const u = stack.pop()!;
      const neighbors = adjList.get(u) || [];
      for (const edge of neighbors) {
        ops++; // Telusuri setiap sisi pada adjacency list (total 2E kali)
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          ops++; // Kunjungan simpul baru (total V kali)
          stack.push(edge.to);
        }
      }
    }
  }

  return { timeMs: performance.now() - start, ops };
}

// Penelusuran DFS Rekursif menyeluruh pada graf G = (V, E)
function fullGraphDfsRecursive(adjList: AdjacencyList): { timeMs: number; ops: number } {
  const start = performance.now();
  const visited = new Set<number>();
  let ops = 0;

  function visit(u: number) {
    visited.add(u);
    ops++; // Kunjungan simpul (total V kali)
    const neighbors = adjList.get(u) || [];
    for (const edge of neighbors) {
      ops++; // Telusuri setiap sisi pada adjacency list (total 2E kali)
      if (!visited.has(edge.to)) {
        visit(edge.to);
      }
    }
  }

  for (const startNode of adjList.keys()) {
    ops++; // Evaluasi simpul pada loop utama (total V kali)
    if (!visited.has(startNode)) {
      visit(startNode);
    }
  }

  return { timeMs: performance.now() - start, ops };
}

export function runComplexityBenchmark(
  allDestinations: Destination[],
  iterations = 300
): BenchmarkRow[] {
  const scenarios = [
    { label: 'Skenario 1 (50 V, R=15km)', count: 50, radius: 15 },
    { label: 'Skenario 2 (100 V, R=15km)', count: 100, radius: 15 },
    { label: 'Skenario 3 (160 V, R=20km)', count: 160, radius: 20 },
    { label: 'Skenario 4 (230 V, R=25km)', count: 230, radius: 25 },
    { label: 'Skenario 5 (300 V, R=30km)', count: 300, radius: 30 },
    { label: 'Skenario 6 (370 V, R=40km)', count: 370, radius: 40 },
    { label: 'Skenario 7 (437 V, R=50km)', count: 437, radius: 50 },
    { label: 'Skenario 8 (437 V, R=100km)', count: 437, radius: 100 },
    { label: 'Skenario 9 (437 V, R=150km)', count: 437, radius: 150 },
  ];

  const results: BenchmarkRow[] = [];

  for (const sc of scenarios) {
    const subset = allDestinations.slice(0, sc.count);
    const { adjList, vertexCount, edgeCount } = buildTourismGraph(subset, sc.radius);

    // Fase warm-up JIT compiler browser agar pengukuran stabil
    for (let w = 0; w < 30; w++) {
      fullGraphDfsIterative(adjList);
      fullGraphDfsRecursive(adjList);
    }

    let totalIterMs = 0;
    let totalRecMs = 0;
    let recordedOps = 0;

    for (let i = 0; i < iterations; i++) {
      const iterRes = fullGraphDfsIterative(adjList);
      const recRes = fullGraphDfsRecursive(adjList);
      totalIterMs += iterRes.timeMs;
      totalRecMs += recRes.timeMs;
      recordedOps = iterRes.ops;
    }

    results.push({
      scenario: sc.label,
      v: vertexCount,
      e: edgeCount,
      vPlusE: vertexCount + edgeCount,
      radiusKm: sc.radius,
      operations: recordedOps,
      iterativeMs: Number((totalIterMs / iterations).toFixed(4)),
      recursiveMs: Number((totalRecMs / iterations).toFixed(4)),
    });
  }

  return results;
}