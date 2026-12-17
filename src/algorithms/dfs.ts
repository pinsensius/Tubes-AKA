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

  if (!adjList.has(startId)) {
    return {
      mode: 'iterative',
      connected: false,
      path: [],
      visitedOrder: [],
      totalDistanceKm: 0,
      visitedCount: 0,
      operations: 0,
      maxStackDepth: 0,
      executionTimeMs: performance.now() - startTime,
    };
  }

  const visited = new Set<number>([startId]);
  const visitedOrder: number[] = [startId];
  const parent = new Map<number, number | null>([[startId, null]]);
  const stack: Array<{ node: number; nextIdx: number }> = [{ node: startId, nextIdx: 0 }];

  let operations = 1;
  let maxStackDepth = 1;
  let found = startId === targetId;

  while (!found && stack.length > 0) {
    const top = stack[stack.length - 1];
    const neighbors = adjList.get(top.node) || [];

    if (top.nextIdx < neighbors.length) {
      const edge = neighbors[top.nextIdx++];
      operations++;

      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        visitedOrder.push(edge.to);
        parent.set(edge.to, top.node);
        stack.push({ node: edge.to, nextIdx: 0 });
        operations++;

        if (stack.length > maxStackDepth) {
          maxStackDepth = stack.length;
        }

        if (edge.to === targetId) {
          found = true;
          break;
        }
      }
    } else {
      stack.pop();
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

  if (!adjList.has(startId)) {
    return {
      mode: 'recursive',
      connected: false,
      path: [],
      visitedOrder: [],
      totalDistanceKm: 0,
      visitedCount: 0,
      operations: 0,
      maxStackDepth: 0,
      executionTimeMs: performance.now() - startTime,
    };
  }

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

  const found = traverse(startId, 1);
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

export function fullGraphDfsIterative(adjList: AdjacencyList): {
  operations: number;
  maxStackDepth: number;
  executionTimeMs: number;
} {
  const startTime = performance.now();
  const visited = new Set<number>();
  let operations = 0;
  let maxStackDepth = 0;

  for (const startNode of adjList.keys()) {
    operations++;
    if (visited.has(startNode)) continue;

    visited.add(startNode);
    const stack: Array<{ node: number; nextIdx: number }> = [{ node: startNode, nextIdx: 0 }];
    if (stack.length > maxStackDepth) {
      maxStackDepth = stack.length;
    }

    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const neighbors = adjList.get(top.node) || [];

      if (top.nextIdx < neighbors.length) {
        const edge = neighbors[top.nextIdx++];
        operations++;
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          stack.push({ node: edge.to, nextIdx: 0 });
          if (stack.length > maxStackDepth) {
            maxStackDepth = stack.length;
          }
        }
      } else {
        stack.pop();
      }
    }
  }

  return {
    operations,
    maxStackDepth,
    executionTimeMs: performance.now() - startTime,
  };
}

export function fullGraphDfsRecursive(adjList: AdjacencyList): {
  operations: number;
  maxStackDepth: number;
  executionTimeMs: number;
} {
  const startTime = performance.now();
  const visited = new Set<number>();
  let operations = 0;
  let maxStackDepth = 0;

  function visit(u: number, depth: number) {
    if (depth > maxStackDepth) {
      maxStackDepth = depth;
    }
    visited.add(u);
    const neighbors = adjList.get(u) || [];
    for (const edge of neighbors) {
      operations++;
      if (!visited.has(edge.to)) {
        visit(edge.to, depth + 1);
      }
    }
  }

  for (const startNode of adjList.keys()) {
    operations++;
    if (!visited.has(startNode)) {
      visit(startNode, 1);
    }
  }

  return {
    operations,
    maxStackDepth,
    executionTimeMs: performance.now() - startTime,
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
    const nodes: number[] = [startNode];
    visited.add(startNode);
    const stack: Array<{ node: number; nextIdx: number }> = [{ node: startNode, nextIdx: 0 }];

    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const neighbors = adjList.get(top.node) || [];

      if (top.nextIdx < neighbors.length) {
        const edge = neighbors[top.nextIdx++];
        operations++;
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          nodes.push(edge.to);
          stack.push({ node: edge.to, nextIdx: 0 });
        }
      } else {
        stack.pop();
      }
    }
    return nodes;
  }

  function collectRecursive(u: number, nodes: number[]) {
    visited.add(u);
    nodes.push(u);
    const neighbors = adjList.get(u) || [];
    for (const edge of neighbors) {
      operations++;
      if (!visited.has(edge.to)) {
        collectRecursive(edge.to, nodes);
      }
    }
  }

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
      clusterId: 0,
      nodeIds: componentNodes,
      size: componentNodes.length,
      cities: Array.from(citySet),
    });
  }

  clusters.sort((a, b) => b.size - a.size);
  const numberedClusters = clusters.map((cluster, idx) => ({
    ...cluster,
    clusterId: idx + 1,
  }));

  return {
    clusters: numberedClusters,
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
  if (!adjList.has(startId)) return steps;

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
    const stack: Array<{ node: number; nextIdx: number }> = [{ node: startId, nextIdx: 0 }];
    const stackIds: number[] = [startId];
    visited.add(startId);
    pushStep(
      'VISIT',
      startId,
      `Push dan kunjungi titik awal #${startId} (sudah dikunjungi: ${visited.size})`,
      stackIds
    );

    if (startId === targetId) {
      pushStep('FOUND', startId, `Tujuan #${targetId} ditemukan pada kedalaman stack 1`, stackIds);
      return steps;
    }

    let found = false;
    while (!found && stack.length > 0 && steps.length < maxSteps) {
      const top = stack[stack.length - 1];
      const neighbors = adjList.get(top.node) || [];

      if (top.nextIdx < neighbors.length) {
        const edge = neighbors[top.nextIdx++];
        if (!visited.has(edge.to)) {
          pushStep(
            'PUSH_OR_CALL',
            edge.to,
            `Tetangga #${edge.to} (${edge.distanceKm.toFixed(1)} km) belum dikunjungi, push ke stack`,
            stackIds
          );
          visited.add(edge.to);
          stack.push({ node: edge.to, nextIdx: 0 });
          stackIds.push(edge.to);
          pushStep(
            'VISIT',
            edge.to,
            `Kunjungi destinasi #${edge.to} (total dikunjungi: ${visited.size})`,
            stackIds
          );
          if (edge.to === targetId) {
            found = true;
            pushStep(
              'FOUND',
              edge.to,
              `Tujuan #${targetId} ditemukan pada kedalaman stack ${stackIds.length}`,
              stackIds
            );
          }
        } else {
          pushStep(
            'CHECK_EDGE',
            edge.to,
            `Tetangga #${edge.to} (${edge.distanceKm.toFixed(1)} km) sudah dikunjungi, lewati`,
            stackIds
          );
        }
      } else {
        stack.pop();
        stackIds.pop();
        pushStep('BACKTRACK', top.node, `Semua tetangga #${top.node} selesai dicek, pop stack`, stackIds);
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
        `Panggil traverse(${u}) dan kunjungi destinasi #${u} (total dikunjungi: ${visited.size})`,
        callStack
      );

      if (u === targetId) {
        found = true;
        pushStep(
          'FOUND',
          u,
          `Tujuan #${targetId} ditemukan pada kedalaman rekursi ${callStack.length}`,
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
            `Masuk rekursi ke tetangga #${edge.to} (${edge.distanceKm.toFixed(1)} km)`,
            callStack
          );
          visitRec(edge.to);
        } else {
          pushStep(
            'CHECK_EDGE',
            edge.to,
            `Tetangga #${edge.to} (${edge.distanceKm.toFixed(1)} km) sudah dikunjungi, lewati`,
            callStack
          );
        }
      }

      callStack.pop();
      if (!found && steps.length < maxSteps) {
        pushStep('BACKTRACK', u, `Cabang #${u} selesai dicek, kembali dari rekursi`, callStack);
      }
    }

    visitRec(startId);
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