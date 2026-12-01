// Pruning tables: exact BFS distances from solved for each coordinate,
// generated deterministically at startup. 255 = unvisited.
import {
  TWIST_MOVE, FLIP_MOVE, SLICE_MOVE, CPERM_MOVE, EPERM_MOVE,
  SPERM_MOVE, SLICE_SOLVED,
} from "./coord.ts";

function bfs(size, start, movesPerState, apply) {
  const dist = new Uint8Array(size).fill(255);
  const q = new Int32Array(size);
  let head = 0, tail = 0;
  dist[start] = 0;
  q[tail++] = start;
  while (head < tail) {
    const s = q[head++];
    const d = dist[s] + 1;
    for (let m = 0; m < movesPerState; m++) {
      const ns = apply(s, m);
      if (dist[ns] === 255) { dist[ns] = d; q[tail++] = ns; }
    }
  }
  return dist;
}

export function buildTables() {
  const t0 = Date.now();
  const twistDist = bfs(2187, 0, 18, (s, m) => TWIST_MOVE[s * 18 + m]);
  const flipSliceDist = bfs(2048 * 495, SLICE_SOLVED, 18, (s, m) => {
    const flip = (s / 495) | 0, slice = s % 495;
    return FLIP_MOVE[flip * 18 + m] * 495 + SLICE_MOVE[slice * 18 + m];
  });
  const twistSliceDist = bfs(2187 * 495, SLICE_SOLVED, 18, (s, m) => {
    const tw = (s / 495) | 0, slice = s % 495;
    return TWIST_MOVE[tw * 18 + m] * 495 + SLICE_MOVE[slice * 18 + m];
  });
  const cpDist = bfs(40320, 0, 10, (s, m) => CPERM_MOVE[s * 10 + m]);
  const epDist = bfs(40320, 0, 10, (s, m) => EPERM_MOVE[s * 10 + m]);
  const spDist = bfs(24, 0, 10, (s, m) => SPERM_MOVE[s * 10 + m]);
  const cpSpDist = bfs(40320 * 24, 0, 10, (s, m) => {
    const cp = (s / 24) | 0, sp = s % 24;
    return CPERM_MOVE[cp * 10 + m] * 24 + SPERM_MOVE[sp * 10 + m];
  });
  const epSpDist = bfs(40320 * 24, 0, 10, (s, m) => {
    const ep = (s / 24) | 0, sp = s % 24;
    return EPERM_MOVE[ep * 10 + m] * 24 + SPERM_MOVE[sp * 10 + m];
  });
  const tables = { twistDist, flipSliceDist, twistSliceDist, cpDist, epDist, spDist, cpSpDist, epSpDist };
  tables.buildMs = Date.now() - t0;
  return tables;
}

export function maxDist(dist) {
  let mx = 0;
  for (let i = 0; i < dist.length; i++) if (dist[i] !== 255 && dist[i] > mx) mx = dist[i];
  return mx;
}
