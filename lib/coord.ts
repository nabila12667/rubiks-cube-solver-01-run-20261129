// Coordinates for Kociemba two-phase search, built from the cubie move
// tables in lib/cube.ts (factorial / binomial encodings, written here).
//   twist  : corner orientation, 3^7 = 2187
//   flip   : edge orientation,   2^11 = 2048
//   slice  : positions of the 4 E-slice edges among 12, C(12,4) = 495
//   cperm  : corner permutation, 8! = 40320
//   eperm  : U/D edge permutation, 8! = 40320
//   sperm  : E-slice edge permutation, 4! = 24
// Solved indices: twist 0, flip 0, slice 494, cperm 0, eperm 0, sperm 0.

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const CNK = [];
for (let n = 0; n <= 12; n++) {
  CNK[n] = [];
  for (let k = 0; k <= 12; k++)
    CNK[n][k] = k > n ? 0 : k === 0 || k === n ? 1 : CNK[n - 1][k - 1] + CNK[n - 1][k];
}

// Base (clockwise) cubie move tables, duplicated here in compact form so
// this module is self-contained (same values as lib/cube.ts).
const CP = [
  [3, 0, 1, 2, 4, 5, 6, 7], [4, 1, 2, 0, 7, 5, 6, 3],
  [1, 5, 2, 3, 0, 4, 6, 7], [0, 1, 2, 3, 5, 6, 7, 4],
  [0, 2, 6, 3, 4, 1, 5, 7], [0, 1, 3, 7, 4, 5, 2, 6],
];
const CO = [
  [0, 0, 0, 0, 0, 0, 0, 0], [2, 0, 0, 1, 1, 0, 0, 2],
  [1, 2, 0, 0, 2, 1, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 2, 0, 0, 2, 1, 0], [0, 0, 1, 2, 0, 0, 2, 1],
];
const EP = [
  [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11],
  [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0],
  [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11],
  [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11],
  [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11],
  [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7],
];
const EO = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
];

export function twistEncode(co) {
  let t = 0;
  for (let i = 6; i >= 0; i--) t = t * 3 + co[i];
  return t;
}
export function twistDecode(t, co) {
  let s = 0;
  for (let i = 0; i < 7; i++) { co[i] = t % 3; s += co[i]; t = (t / 3) | 0; }
  co[7] = (3 - (s % 3)) % 3;
}
export function flipEncode(eo) {
  let f = 0;
  for (let i = 10; i >= 0; i--) f = f * 2 + eo[i];
  return f;
}
export function flipDecode(f, eo) {
  let s = 0;
  for (let i = 0; i < 11; i++) { eo[i] = f % 2; s += eo[i]; f = (f / 2) | 0; }
  eo[11] = s % 2;
}
export function sliceEncode(pos) { // pos: sorted ascending positions of slice edges
  return CNK[pos[0]][1] + CNK[pos[1]][2] + CNK[pos[2]][3] + CNK[pos[3]][4];
}
export function sliceDecode(s, pos) {
  // largest a with C(a,4)<=s etc.
  let rem = s;
  for (let k = 4; k >= 1; k--) {
    let a = k - 1;
    while (CNK[a + 1][k] <= rem) a++;
    pos[k - 1] = a; rem -= CNK[a][k];
  }
}
export function permEncode(p) { // Lehmer code, p length n
  const n = p.length;
  let idx = 0;
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) c++;
    idx += c * FACT[n - 1 - i];
  }
  return idx;
}
export function permDecode(idx, p) {
  const n = p.length;
  const avail = [];
  for (let i = 0; i < n; i++) avail.push(i);
  for (let i = 0; i < n; i++) {
    const f = FACT[n - 1 - i];
    const q = (idx / f) | 0;
    p[i] = avail.splice(q, 1)[0];
    idx -= q * f;
  }
}

// Apply a clockwise face turn to a corner-orientation array in place.
function twistFace(co, f) {
  const n = new Array(8);
  for (let i = 0; i < 8; i++) n[i] = (co[CP[f][i]] + CO[f][i]) % 3;
  for (let i = 0; i < 8; i++) co[i] = n[i];
}
function flipFace(eo, f) {
  const n = new Array(12);
  for (let i = 0; i < 12; i++) n[i] = (eo[EP[f][i]] + EO[f][i]) % 2;
  for (let i = 0; i < 12; i++) eo[i] = n[i];
}
function permFace(p, tab, f) {
  const n = new Array(p.length);
  for (let i = 0; i < p.length; i++) n[i] = p[tab[f][i]];
  for (let i = 0; i < p.length; i++) p[i] = n[i];
}

// Build move tables: moveTables[coord][move] over all 18 moves.
function buildTwistMove() {
  const tab = new Int32Array(2187 * 18);
  const co = new Array(8);
  for (let t = 0; t < 2187; t++) {
    for (let m = 0; m < 18; m++) {
      twistDecode(t, co);
      const turns = (m % 3) + 1, f = (m / 3) | 0;
      for (let k = 0; k < turns; k++) twistFace(co, f);
      tab[t * 18 + m] = twistEncode(co);
    }
  }
  return tab;
}
function buildFlipMove() {
  const tab = new Int32Array(2048 * 18);
  const eo = new Array(12);
  for (let f0 = 0; f0 < 2048; f0++) {
    for (let m = 0; m < 18; m++) {
      flipDecode(f0, eo);
      const turns = (m % 3) + 1, f = (m / 3) | 0;
      for (let k = 0; k < turns; k++) flipFace(eo, f);
      tab[f0 * 18 + m] = flipEncode(eo);
    }
  }
  return tab;
}
function buildSliceMove() {
  const tab = new Int32Array(495 * 18);
  const pos = new Array(4);
  for (let s = 0; s < 495; s++) {
    sliceDecode(s, pos);
    let mask = 0;
    for (const p of pos) mask |= 1 << p;
    for (let m = 0; m < 18; m++) {
      const turns = (m % 3) + 1, f = (m / 3) | 0;
      let mk = mask;
      for (let k = 0; k < turns; k++) {
        let nm = 0;
        for (let i = 0; i < 12; i++) if (mk & (1 << EP[f][i])) nm |= 1 << i;
        mk = nm;
      }
      const np = [];
      for (let i = 0; i < 12; i++) if (mk & (1 << i)) np.push(i);
      tab[s * 18 + m] = sliceEncode(np);
    }
  }
  return tab;
}
// Permutation move tables for phase 2 (10 moves: U,U2,U',D,D2,D',R2,L2,F2,B2).
// A phase-2 move is composed as a whole on the full position set first,
// then restricted to the subset (a single quarter-turn of R2 etc. would
// leak slice edges through U/D positions mid-turn).
export const P2_MOVES = [0, 1, 2, 9, 10, 11, 13, 16, 7, 4];
function buildPermMovePos(n, positions, fullTab) {
  const N = fullTab[0].length;
  const out = new Int32Array(FACT[n] * 10);
  const p = new Array(n);
  for (let idx = 0; idx < FACT[n]; idx++) {
    permDecode(idx, p);
    for (let mi = 0; mi < 10; mi++) {
      const m = P2_MOVES[mi];
      const turns = (m % 3) + 1, f = (m / 3) | 0;
      let src = [];
      for (let i = 0; i < N; i++) src.push(i);
      for (let k = 0; k < turns; k++) {
        const ns = new Array(N);
        for (let i = 0; i < N; i++) ns[i] = src[fullTab[f][i]];
        src = ns;
      }
      const np = new Array(n);
      for (let i = 0; i < n; i++) np[i] = p[positions.indexOf(src[positions[i]])];
      out[idx * 10 + mi] = permEncode(np);
    }
  }
  return out;
}
function buildPermMove(n, tab) {
  const positions = [];
  for (let i = 0; i < n; i++) positions.push(i);
  return buildPermMovePos(n, positions, tab);
}

export const TWIST_MOVE = buildTwistMove();
export const FLIP_MOVE = buildFlipMove();
export const SLICE_MOVE = buildSliceMove();
export const CPERM_MOVE = buildPermMove(8, CP);
export const EPERM_MOVE = buildPermMovePos(8, [0, 1, 2, 3, 4, 5, 6, 7], EP);
export const SPERM_MOVE = buildPermMovePos(4, [8, 9, 10, 11], EP);
export const SLICE_SOLVED = 494;
