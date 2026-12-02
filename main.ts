// Rubik's Cube solver entry: reads /input/<id>/cube.txt (54 facelets),
// writes /output/<id>/solution.txt. Node built-ins only.
// Two-phase Kociemba search (lib/search.ts) over several variants of
// each cube — the cube itself, its inverse, and whole-cube rotations
// onto each of the three U/D axes (lib/rotate.ts) — keeping the
// shortest solution found. Node budgets are deterministic (no clock).
import * as fs from "node:fs";
import * as path from "node:path";
import { CubieCube, MOVE_NAMES, moveInverse } from "./lib/cube.ts";
import { buildTables } from "./lib/tables.ts";
import { solveCube, simplify } from "./lib/search.ts";
import { allRotations, rotateCube, mapMovesBack, invertCube } from "./lib/rotate.ts";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Per-cube node budgets (deterministic; no clock is read for the search).
const BUDGET_FIRST = 2000000;
const BUDGET_ROT = 1000000;
const BUDGET_RETRY = 5000000; // small: a 20M retry costs ~9s per cube and risks the 60s wall
// A 17-move solution already meets the target average; stop early.
const GOOD_ENOUGH = 17;
// Only spend the big retry budget when the best is still long.
const RETRY_ABOVE = 21;

// Inverse of a move sequence: reverse order, invert each move.
function invertSequence(moves) {
  const out = [];
  for (let i = moves.length - 1; i >= 0; i--) out.push(moveInverse(moves[i]));
  return out;
}

function solveOne(facelets, tables) {
  const cube = CubieCube.fromFacelet(facelets);
  if (cube.isSolved()) return [];
  let best = null;
  const consider = (moves) => {
    if (!moves) return;
    const s = simplify(moves);
    if (best === null || s.length < best.length) best = s;
  };
  // Identity orientation, then the inverse cube (its solution, inverted,
  // solves the original — the search often finds a shorter path there).
  // Every later variant gets the current best length as a cap, so it
  // only searches for something strictly shorter and prunes hard.
  consider(solveCube(cube, tables, BUDGET_FIRST).moves);
  const cap = () => (best === null ? undefined : best.length);
  if (best === null || best.length > GOOD_ENOUGH) {
    const rInv = solveCube(invertCube(cube), tables, BUDGET_FIRST, undefined, undefined, cap());
    if (rInv.moves) consider(invertSequence(rInv.moves));
  }
  // Whole-cube rotations: one representative per U/D axis (the two-phase
  // split depends on the axis). The axis is the unordered U/D pair, so
  // key it by min(faceMap[0], faceMap[3]): 0 = U/D, 1 = R/L, 2 = F/B.
  // Skip axes once a target solution exists.
  if (best === null || best.length > GOOD_ENOUGH) {
    const rots = allRotations();
    const seenAxes = new Set([0]); // axis 0 is the identity orientation
    for (const rot of rots) {
      const axis = Math.min(rot.faceMap[0], rot.faceMap[3]);
      if (seenAxes.has(axis)) continue;
      seenAxes.add(axis);
      const rotated = rotateCube(cube, rot);
      const r = solveCube(rotated, tables, BUDGET_ROT, undefined, undefined, cap());
      if (r.moves) consider(mapMovesBack(r.moves, rot));
      if (best !== null && best.length <= GOOD_ENOUGH) break;
      const rInv = solveCube(invertCube(rotated), tables, BUDGET_ROT, undefined, undefined, cap());
      if (rInv.moves) consider(mapMovesBack(invertSequence(rInv.moves), rot));
      if (best !== null && best.length <= GOOD_ENOUGH) break;
    }
  }
  // Big retry when the best is still long (or nothing was found).
  if (best === null || best.length > RETRY_ABOVE) {
    consider(solveCube(cube, tables, BUDGET_RETRY, undefined, undefined, cap()).moves);
    const rInv = solveCube(invertCube(cube), tables, BUDGET_RETRY, undefined, undefined, cap());
    if (rInv.moves) consider(invertSequence(rInv.moves));
  }
  return best || [];
}

function main() {
  const tables = buildTables();
  for (let i = 1; i <= 10; i++) {
    const id = "i" + String(i).padStart(3, "0");
    const inFile = path.join(inputDir, id, "cube.txt");
    const outDir = path.join(outputDir, id);
    const facelets = fs.readFileSync(inFile, "utf8").trim();
    const moves = solveOne(facelets, tables);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "solution.txt"), moves.map((m) => MOVE_NAMES[m]).join(" ") + "\n", "utf8");
  }
}
main();
