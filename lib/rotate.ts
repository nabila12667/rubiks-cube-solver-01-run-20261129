// Whole-cube rotations (24 orientations), built from 3D coordinates.
// Each facelet has a 3D position; a rotation is a signed permutation
// matrix with determinant +1. Rotating the cube and solving the rotated
// cube gives a different two-phase split; mapping the moves back through
// the rotation solves the original cube.
import { CubieCube, SOLVED, moveFace } from "./cube.ts";

// Face normals: U=(0,1,0) R=(1,0,0) F=(0,0,1) D=(0,-1,0) L=(-1,0,0) B=(0,0,-1)
const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const FACE_BASE = [0, 9, 18, 27, 36, 45];

function posFromIndex(face, idx) {
  const r = (idx / 3) | 0, c = idx % 3;
  switch (face) {
    case 0: return [-1 + c, 1, -1 + r];       // U
    case 1: return [1, 1 - r, 1 - c];         // R
    case 2: return [-1 + c, 1 - r, 1];        // F
    case 3: return [-1 + c, -1, 1 - r];        // D (row 0 is the F side)
    case 4: return [-1, 1 - r, -1 + c];       // L
    default: return [1 - c, 1 - r, -1];       // B
  }
}
function indexFromFacePos(face, x, y, z) {
  switch (face) {
    case 0: return (z + 1) * 3 + (x + 1);
    case 1: return (1 - y) * 3 + (1 - z);
    case 2: return (1 - y) * 3 + (x + 1);
    case 3: return (1 - z) * 3 + (x + 1);
    case 4: return (1 - y) * 3 + (z + 1);
    default: return (1 - y) * 3 + (1 - x);
  }
}
function faceFromNormal(n) {
  for (let f = 0; f < 6; f++)
    if (NORMALS[f][0] === n[0] && NORMALS[f][1] === n[1] && NORMALS[f][2] === n[2]) return f;
  return -1;
}
function applyMat(m, v) {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}
function permSign(p) {
  let inv = 0;
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (p[i] > p[j]) inv++;
  return inv % 2 === 0 ? 1 : -1;
}

// All 24 rotation matrices: axis permutation x signs, determinant +1.
export function allRotations() {
  const rots = [];
  const axes = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of axes) {
    for (let mask = 0; mask < 8; mask++) {
      const s = [mask & 1 ? -1 : 1, mask & 2 ? -1 : 1, mask & 4 ? -1 : 1];
      if (permSign(p) * s[0] * s[1] * s[2] !== 1) continue;
      const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let row = 0; row < 3; row++) m[row][p[row]] = s[row];
      const perm = new Array(54);
      const faceMap = new Array(6); // faceMap[newFace] = oldFace
      for (let f = 0; f < 6; f++) {
        const nf = faceFromNormal(applyMat(m, NORMALS[f]));
        faceMap[nf] = f;
        for (let idx = 0; idx < 9; idx++) {
          const oldPos = posFromIndex(f, idx);
          const np = applyMat(m, oldPos);
          const ni = FACE_BASE[nf] + indexFromFacePos(nf, np[0], np[1], np[2]);
          perm[FACE_BASE[f] + idx] = ni;
        }
      }
      rots.push({ matrix: m, perm, faceMap });
    }
  }
  return rots;
}

// multiply(A, B) = cubie state after applying A then B.
// (Matches CubieCube.applyFace: new cp[i] = A.cp[B.cp[i]], etc.)
export function multiplyCubes(A, B) {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) { cp[i] = A.cp[B.cp[i]]; co[i] = (A.co[B.cp[i]] + B.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { ep[i] = A.ep[B.ep[i]]; eo[i] = (A.eo[B.ep[i]] + B.eo[i]) % 2; }
  return new CubieCube(cp, co, ep, eo);
}

// The rotation itself as a cubie state: the solved cube with facelets
// permuted by the rotation (a valid state, the "rotated identity").
export function rotationState(rot) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[rot.perm[i]] = SOLVED[i];
  return CubieCube.fromFacelet(out.join(""));
}

// Relabelled cube: the conjugate R * C * R^-1. A move sequence solving
// this cube maps back (through the inverse face map) to a solution of C.
// (Plain left-multiplication R*C is NOT a relabelling: it is not even a
// single face turn when C is one.)
export function rotateCube(cube, rot) {
  const R = rotationState(rot);
  return multiplyCubes(multiplyCubes(R, cube), invertCube(R));
}

// Map moves found on the relabelled cube back to the original cube.
// The relabelling sends face f to faceMap's inverse, so invert it.
export function mapMovesBack(moves, rot) {
  const inv = new Array(6);
  for (let f = 0; f < 6; f++) inv[rot.faceMap[f]] = f;
  return moves.map((m) => inv[moveFace(m)] * 3 + (m % 3));
}

export function invertCube(cube) {
  const c = new CubieCube();
  for (let i = 0; i < 8; i++) {
    c.cp[cube.cp[i]] = i;
    c.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    c.ep[cube.ep[i]] = i;
    c.eo[cube.ep[i]] = cube.eo[i];
  }
  return c;
}
