// Cube model: Kociemba cubie representation, implemented from the
// published description (no solver code copied).
// Faces: U=0,R=1,F=2,D=3,L=4,B=5. Facelet order U1..U9,R1..R9,F1..F9,
// D1..D9,L1..L9,B1..B9 (54 chars, Kociemba order).
// Corners: URF=0,UFL=1,ULB=2,UBR=3,DFR=4,DLF=5,DBL=6,DRB=7
// Edges: UR=0,UF=1,UL=2,UB=3,DR=4,DF=5,DL=6,DB=7,FR=8,FL=9,BL=10,BR=11

export const FACES = "URFDLB";
export const SOLVED =
  "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB";

// Move index: face*3 + pow, pow 0 = clockwise, 1 = double, 2 = ccw (').
export const MOVE_NAMES = [
  "U", "U2", "U'", "R", "R2", "R'", "F", "F2", "F'",
  "D", "D2", "D'", "L", "L2", "L'", "B", "B2", "B'",
];
export function moveFace(m) { return (m / 3) | 0; }
export function movePow(m) { return m % 3; } // 0,1,2 -> 1,2,3 quarter turns
export function moveInverse(m) {
  const f = moveFace(m), p = movePow(m);
  return f * 3 + (p === 1 ? 1 : 2 - p);
}
export function parseMove(s) {
  const f = FACES.indexOf(s[0]);
  if (f < 0) return -1;
  if (s.length === 1) return f * 3;
  if (s === s[0] + "2") return f * 3 + 1;
  if (s === s[0] + "'") return f * 3 + 2;
  return -1;
}

const cornerFacelet = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const edgeFacelet = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const cornerColor = [
  ["U", "R", "F"], ["U", "F", "L"], ["U", "L", "B"], ["U", "B", "R"],
  ["D", "F", "R"], ["D", "L", "F"], ["D", "B", "L"], ["D", "R", "B"],
];
const edgeColor = [
  ["U", "R"], ["U", "F"], ["U", "L"], ["U", "B"],
  ["D", "R"], ["D", "F"], ["D", "L"], ["D", "B"],
  ["F", "R"], ["F", "L"], ["B", "L"], ["B", "R"],
];

// Clockwise base moves (Kociemba moveCube tables).
const cpMove = [
  [3, 0, 1, 2, 4, 5, 6, 7],
  [4, 1, 2, 0, 7, 5, 6, 3],
  [1, 5, 2, 3, 0, 4, 6, 7],
  [0, 1, 2, 3, 5, 6, 7, 4],
  [0, 2, 6, 3, 4, 1, 5, 7],
  [0, 1, 3, 7, 4, 5, 2, 6],
];
const coMove = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 0, 1, 1, 0, 0, 2],
  [1, 2, 0, 0, 2, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 2, 0, 0, 2, 1, 0],
  [0, 0, 1, 2, 0, 0, 2, 1],
];
const epMove = [
  [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11],
  [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0],
  [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11],
  [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11],
  [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11],
  [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7],
];
const eoMove = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
];

export class CubieCube {
  cp; co; ep; eo;
  constructor(cp, co, ep, eo) {
    this.cp = cp || [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = co || [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = ep || [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = eo || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  clone() {
    return new CubieCube(this.cp.slice(), this.co.slice(), this.ep.slice(), this.eo.slice());
  }
  isSolved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }
  // Apply one clockwise quarter turn of face f (0..5).
  applyFace(f) {
    const cp = this.cp, co = this.co, ep = this.ep, eo = this.eo;
    const ncp = new Array(8), nco = new Array(8);
    const nep = new Array(12), neo = new Array(12);
    for (let i = 0; i < 8; i++) {
      ncp[i] = cp[cpMove[f][i]];
      nco[i] = (co[cpMove[f][i]] + coMove[f][i]) % 3;
    }
    for (let i = 0; i < 12; i++) {
      nep[i] = ep[epMove[f][i]];
      neo[i] = (eo[epMove[f][i]] + eoMove[f][i]) % 2;
    }
    this.cp = ncp; this.co = nco; this.ep = nep; this.eo = neo;
  }
  // Apply move index 0..17.
  applyMove(m) {
    const f = moveFace(m), turns = movePow(m) + 1;
    for (let i = 0; i < turns; i++) this.applyFace(f);
  }
  applyMoves(moves) { for (const m of moves) this.applyMove(m); }
  toFacelet() {
    const f = new Array(54);
    // Centres are fixed.
    f[4] = "U"; f[13] = "R"; f[22] = "F"; f[31] = "D"; f[40] = "L"; f[49] = "B";
    for (let i = 0; i < 8; i++) {
      const cub = this.cp[i], ori = this.co[i];
      for (let j = 0; j < 3; j++)
        f[cornerFacelet[i][(j + ori) % 3]] = cornerColor[cub][j];
    }
    for (let i = 0; i < 12; i++) {
      const cub = this.ep[i], ori = this.eo[i];
      for (let j = 0; j < 2; j++)
        f[edgeFacelet[i][(j + ori) % 2]] = edgeColor[cub][j];
    }
    return f.join("");
  }
  static fromFacelet(s) {
    if (s.length !== 54) throw new Error("facelet length " + s.length);
    const c = new CubieCube();
    // Corners: identify cubie by its 3 colours, orientation by U/D colour slot.
    for (let i = 0; i < 8; i++) {
      const fl = cornerFacelet[i];
      const cols = [s[fl[0]], s[fl[1]], s[fl[2]]];
      let found = -1, ori = -1;
      for (let cub = 0; cub < 8; cub++) {
        const cc = cornerColor[cub];
        for (let o = 0; o < 3; o++) {
          if (cols[0] === cc[o] && cols[1] === cc[(o + 1) % 3] && cols[2] === cc[(o + 2) % 3]) {
            found = cub; ori = o; break;
          }
        }
        if (found >= 0) break;
      }
      if (found < 0) throw new Error("bad corner at " + i);
      c.cp[i] = found; c.co[i] = (3 - ori) % 3; // toFacelet writes slot (j+ori)%3, so detected o = -ori mod 3
    }
    for (let i = 0; i < 12; i++) {
      const fl = edgeFacelet[i];
      const cols = [s[fl[0]], s[fl[1]]];
      let found = -1, ori = -1;
      for (let e = 0; e < 12; e++) {
        const ec = edgeColor[e];
        if (cols[0] === ec[0] && cols[1] === ec[1]) { found = e; ori = 0; break; }
        if (cols[0] === ec[1] && cols[1] === ec[0]) { found = e; ori = 1; break; }
      }
      if (found < 0) throw new Error("bad edge at " + i);
      c.ep[i] = found; c.eo[i] = ori;
    }
    return c;
  }
}
