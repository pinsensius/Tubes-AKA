import type {
  AdjacencyList,
  ConnectedCluster,
  Destination,
  DFSResult,
  TraceStep,
} from '../types/graph';

export function dfsIterative(
  adjList: AdjacencyList,
  startId: number,
  targetId: number
): DFSResult {
  const startTime = performance.now();
  const visited = new Set<number>();
  const visitedOrder: number[] = [];
  const parent = new Map<number, number | null>();
  const stack: Array<{ node: number; from: number | null }> = [{ node: startId, from: null }];

  let operations = 0;
  let maxStackDepth = 1;
  let found = false;

  while (stack.length > 0) {
    if (stack.length > maxStackDepth) {
      maxStackDepth = stack.length;
    }

    const { node, from } = stack.pop()!;
    operations++;

    if (visited.has(node)) continue;
    visited.add(node);
    visitedOrder.push(node);
    parent.set(node, from);

    if (node === targetId) {
      found = true;
      break;
    }

    const neighbors = adjList.get(node) || [];
    for (const edge of neighbors) {
      operations++;
      if (!visited.has(edge.to)) {
        stack.push({ node: edge.to, from: node });
      }
    }
  }

  const path = found ? reconstructPath(parent, targetId) : [];
  const totalDistanceKm = calculatePathDistance(adjList, path);
  const executionTimeMs = performance.now() - startTime;

  return {
    mode: 'iterative',
    connected: found,
    path,
    visitedOrder,
    totalDistanceKm,
    visitedCount: visited.size,
    operations,
    maxStackDepth,
    executionTimeMs,
  };
}

export function dfsRecursive(
  adjList: AdjacencyList,
  startId: number,
  targetId: number
): DFSResult {
  const startTime = performance.now();
  const visited = new Set<number>();
  const visitedOrder: number[] = [];
  const parent = new Map<number, number | null>([[startId, null]]);
  let operations = 0;
  let maxStackDepth = 0;

  function traverse(current: number, depth: number): boolean {
    if (depth > maxStackDepth) {
      maxStackDepth = depth;
    }

    visited.add(current);
    visitedOrder.push(current);
    operations++;

    if (current === targetId) return true;

    const neighbors = adjList.get(current) || [];
    for (const edge of neighbors) {
      operations++;
      if (!visited.has(edge.to)) {
        parent.set(edge.to, current);
        if (traverse(edge.to, depth + 1)) return true;
      }
    }
    return false;
  }

  const found = adjList.has(startId) ? traverse(startId, 1) : false;
  const path = found ? reconstructPath(parent, targetId) : [];
  const totalDistanceKm = calculatePathDistance(adjList, path);
  const executionTimeMs = performance.now() - startTime;

  return {
    mode: 'recursive',
    connected: found,
    path,
    visitedOrder,
    totalDistanceKm,
    visitedCount: visited.size,
    operations,
    maxStackDepth,
    executionTimeMs,
  };
}

export function analyzeClusters(
  adjList: AdjacencyList,
  destMap: Map<number, Destination>,
  mode: 'iterative' | 'recursive'
): { clusters: ConnectedCluster[]; operations: number; executionTimeMs: number } {
  const startTime = performance.now();
  const visited = new Set<number>();
  const clusters: ConnectedCluster[] = [];
  let operations = 0;

  function collectIterative(startNode: number): number[] {
    const nodes: number[] = [];
    const stack: number[] = [startNode];
    while (stack.length > 0) {
      const u = stack.pop()!;
      operations++;
      if (visited.has(u)) continue;
      visited.add(u);
      nodes.push(u);

      const neighbors = adjList.get(u) || [];
      for (const edge of neighbors) {
        operations++;
        if (!visited.has(edge.to)) {
          stack.push(edge.to);
        }
      }
    }
    return nodes;
  }

  function collectRecursive(u: number, nodes: number[]) {
    visited.add(u);
    nodes.push(u);
    operations++;

    const neighbors = adjList.get(u) || [];
    for (const edge of neighbors) {
      operations++;
      if (!visited.has(edge.to)) {
        collectRecursive(edge.to, nodes);
      }
    }
  }

  let clusterIndex = 1;
  for (const nodeId of adjList.keys()) {
    operations++;
    if (visited.has(nodeId)) continue;

    let componentNodes: number[] = [];
    if (mode === 'iterative') {
      componentNodes = collectIterative(nodeId);
    } else {
      collectRecursive(nodeId, componentNodes);
    }

    const citySet = new Set<string>();
    componentNodes.forEach((id) => {
      const c = destMap.get(id)?.city;
      if (c) citySet.add(c);
    });

    clusters.push({
      clusterId: clusterIndex++,
      nodeIds: componentNodes,
      size: componentNodes.length,
      cities: Array.from(citySet),
    });
  }

  clusters.sort((a, b) => b.size - a.size);
  return {
    clusters,
    operations,
    executionTimeMs: performance.now() - startTime,
  };
}

export function traceDfsExecution(
  adjList: AdjacencyList,
  startId: number,
  targetId: number,
  mode: 'iterative' | 'recursive',
  maxSteps = 120
): TraceStep[] {
  const steps: TraceStep[] = [];
  const visited = new Set<number>();

  const pushStep = (
    action: TraceStep['action'],
    nodeId: number,
    detail: string,
    stackSnapshot: number[]
  ) => {
    if (steps.length >= maxSteps) return;
    steps.push({
      step: steps.length + 1,
      action,
      nodeId,
      detail,
      stackDepth: stackSnapshot.length,
      stackSnapshot: [...stackSnapshot],
    });
  };

  if (mode === 'iterative') {
    const stack: number[] = [startId];
    pushStep('PUSH_OR_CALL', startId, `Masukkan titik awal #${startId} ke stack`, stack);

    while (stack.length > 0 && steps.length < maxSteps) {
      const u = stack.pop()!;
      if (visited.has(u)) {
        pushStep('BACKTRACK', u, `Ambil #${u} dari stack (sudah dikunjungi, lewati)`, stack);
        continue;
      }

      visited.add(u);
      pushStep('VISIT', u, `Kunjungi destinasi #${u} (sudah dicek: ${visited.size})`, stack);

      if (u === targetId) {
        pushStep('FOUND', u, `Tujuan #${targetId} ketemu, pencarian selesai`, stack);
        break;
      }

      const neighbors = adjList.get(u) || [];
      for (const edge of neighbors) {
        if (steps.length >= maxSteps) break;
        if (!visited.has(edge.to)) {
          stack.push(edge.to);
          pushStep(
            'PUSH_OR_CALL',
            edge.to,
            `Tetangga #${edge.to} (${edge.distanceKm.toFixed(1)} km) belum dikunjungi, masukkan ke stack`,
            stack
          );
        }
      }
    }
  } else {
    const callStack: number[] = [];
    let found = false;

    function visitRec(u: number) {
      if (found || steps.length >= maxSteps) return;
      callStack.push(u);
      visited.add(u);
      pushStep(
        'VISIT',
        u,
        `Panggil traverse(${u}) untuk mengunjungi destinasi #${u} (total: ${visited.size})`,
        callStack
      );

      if (u === targetId) {
        found = true;
        pushStep(
          'FOUND',
          u,
          `Tujuan #${targetId} ketemu pada kedalaman rekursi ${callStack.length}`,
          callStack
        );
        callStack.pop();
        return;
      }

      const neighbors = adjList.get(u) || [];
      for (const edge of neighbors) {
        if (found || steps.length >= maxSteps) break;
        if (!visited.has(edge.to)) {
          pushStep(
            'PUSH_OR_CALL',
            edge.to,
            `Masuk ke cabang tetangga #${edge.to} (${edge.distanceKm.toFixed(1)} km)`,
            callStack
          );
          visitRec(edge.to);
        }
      }

      callStack.pop();
      if (!found && steps.length < maxSteps) {
        pushStep('BACKTRACK', u, `Cabang #${u} mentok, kembali ke simpul sebelumnya`, callStack);
      }
    }

    if (adjList.has(startId)) {
      visitRec(startId);
    }
  }

  return steps;
}

function reconstructPath(parent: Map<number, number | null>, targetId: number): number[] {
  const path: number[] = [];
  let curr: number | null | undefined = targetId;
  while (curr !== null && curr !== undefined) {
    path.push(curr);
    curr = parent.get(curr);
  }
  return path.reverse();
}

function calculatePathDistance(adjList: AdjacencyList, path: number[]): number {
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const edge = adjList.get(path[i])?.find((e) => e.to === path[i + 1]);
    if (edge) total += edge.distanceKm;
  }
  return total;
}