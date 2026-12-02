// Kociemba two-phase search, written from the published algorithm
// description. Phase 1 reaches the G1 subgroup (twist 0, flip 0, slice
// edges in the E-slice); phase 2 (U/D quarter turns + half turns of
// R/L/F/B) solves from there. Heuristics are the exact BFS distances
// from lib/tables.ts (combined tables: twist/flip x slice, corner/edge
// perm x slice perm). Node budget is deterministic (no clock).
// Strategy: best-so-far within a node budget. Phase-1 DFS (depth <= 12,
// the proven maximum to reach G1) tries phase 2 at every G1 node, but
// only for totals that beat the best solution found so far. This never
// wastes nodes proving a too-small total infeasible.
import { CubieCube, moveFace } from "./cube.ts";
import {
  TWIST_MOVE, FLIP_MOVE, SLICE_MOVE, CPERM_MOVE, EPERM_MOVE,
  SPERM_MOVE, SLICE_SOLVED, P2_MOVES, twistEncode, flipEncode,
  sliceEncode, permEncode,
} from "./coord.ts";

export function coordsOfCube(cube) {
  const pos = [];
  for (let i = 0; i < 12; i++) if (cube.ep[i] >= 8) pos.push(i);
  return {
    twist: twistEncode(cube.co), flip: flipEncode(cube.eo),
    slice: sliceEncode(pos), cp: permEncode(cube.cp),
    ep: permEncode(cube.ep.slice(0, 8)),
    sp: permEncode(cube.ep.slice(8, 12).map((v) => v - 8)),
  };
}

function h1(t, tw, fl, sl) {
  const a = t.flipSliceDist[fl * 495 + sl];
  const b = t.twistSliceDist[tw * 495 + sl];
  return a > b ? a : b;
}
function h2(t, cp, ep, sp) {
  const a = t.cpSpDist[cp * 24 + sp];
  const b = t.epSpDist[ep * 24 + sp];
  return a > b ? a : b;
}

// Merge consecutive same-face moves; drop full turns. Shortens output.
export function simplify(moves) {
  const out = [];
  for (const m of moves) {
    const f = moveFace(m), q = (m % 3) + 1;
    const last = out.length - 1;
    if (last >= 0 && moveFace(out[last]) === f) {
      const nq = (((out[last] % 3) + 1 + q - 1) % 4) + 1;
      if (nq === 4) out.pop();
      else out[last] = f * 3 + (nq - 1);
    } else out.push(m);
  }
  return out;
}

export function solveCube(cube, tables, nodeBudget, d1max, d2max, cap) {
  d1max = d1max === undefined ? 12 : d1max;
  d2max = d2max === undefined ? 18 : d2max;
  const c0 = coordsOfCube(cube);
  const state = { nodes: 0, aborted: false };
  const p1 = []; // phase-1 move stack
  const p2 = []; // phase-2 move stack
  let best = null;
  // cap: only accept solutions strictly shorter than this (lets callers
  // share the best length found by an earlier variant, so later variants
  // prune hard and finish fast instead of re-proving the same length).
  let bestLen = cap === undefined ? Infinity : cap;

  function phase2(depth, limit, cp, ep, sp, lastFace) {
    if (best !== null && p1.length + depth >= bestLen) return false;
    if (++state.nodes > nodeBudget) { state.aborted = true; return false; }
    const h = h2(tables, cp, ep, sp);
    if (h === 0) {
      const sol = simplify(p1.concat(p2));
      if (sol.length < bestLen) { best = sol; bestLen = sol.length; }
      return true;
    }
    if (depth + h > limit) return false;
    if (depth >= limit) return false;
    const succ = [];
    for (let mi = 0; mi < 10; mi++) {
      const m = P2_MOVES[mi];
      if (moveFace(m) === lastFace) continue;
      const ncp = CPERM_MOVE[cp * 10 + mi];
      const nep = EPERM_MOVE[ep * 10 + mi];
      const nsp = SPERM_MOVE[sp * 10 + mi];
      succ.push([h2(tables, ncp, nep, nsp), mi, ncp, nep, nsp]);
    }
    succ.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
    for (const s of succ) {
      p2.push(P2_MOVES[s[1]]);
      if (phase2(depth + 1, limit, s[2], s[3], s[4], moveFace(P2_MOVES[s[1]]))) return true;
      p2.pop();
      if (state.aborted) return false;
    }
    return false;
  }

  // Phase-2 IDA* from the current phase-1 path (cube is in G1).
  // Only accepts totals beating bestLen.
  function tryPhase2() {
    const limit = Math.min(d2max, bestLen - 1 - p1.length);
    if (limit < 0) return false;
    let a = c0.cp, b = c0.ep, c = c0.sp;
    for (const m of p1) {
      const mi = P2_MOVES.indexOf(m);
      if (mi < 0) {
        // Quarter turn of R/L/F/B: replay on a cubie cube instead.
        const cube2 = cube.clone();
        cube2.applyMoves(p1);
        const cc = coordsOfCube(cube2);
        return phase2From(cc.cp, cc.ep, cc.sp, limit);
      }
      a = CPERM_MOVE[a * 10 + mi];
      b = EPERM_MOVE[b * 10 + mi];
      c = SPERM_MOVE[c * 10 + mi];
    }
    return phase2From(a, b, c, limit);
  }
  function phase2From(cp, ep, sp, limit) {
    const h = h2(tables, cp, ep, sp);
    if (h > limit) return false;
    for (let d2 = h; d2 <= limit; d2++) {
      p2.length = 0;
      if (phase2(0, d2, cp, ep, sp, p1.length ? moveFace(p1[p1.length - 1]) : -1)) return true;
      if (state.aborted) return false;
    }
    return false;
  }

  function phase1(depth, tw, fl, sl, lastFace) {
    if (++state.nodes > nodeBudget) { state.aborted = true; return; }
    if (depth >= bestLen) return; // phase 2 needs >= 0 moves; cannot improve
    const h = h1(tables, tw, fl, sl);
    if (depth + h > d1max) return;
    if (h === 0) {
      tryPhase2();
      if (state.aborted) return;
      if (depth >= d1max) return;
    }
    const succ = [];
    for (let m = 0; m < 18; m++) {
      if (moveFace(m) === lastFace) continue;
      const ntw = TWIST_MOVE[tw * 18 + m];
      const nfl = FLIP_MOVE[fl * 18 + m];
      const nsl = SLICE_MOVE[sl * 18 + m];
      succ.push([h1(tables, ntw, nfl, nsl), m, ntw, nfl, nsl]);
    }
    succ.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
    for (const s of succ) {
      p1.push(s[1]);
      phase1(depth + 1, s[2], s[3], s[4], moveFace(s[1]));
      p1.pop();
      if (state.aborted) return;
    }
  }

  phase1(0, c0.twist, c0.flip, c0.slice, -1);
  return { moves: best, nodes: state.nodes, aborted: state.aborted };
}
