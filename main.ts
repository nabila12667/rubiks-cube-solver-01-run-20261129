// Rubik's Cube solver entry: reads /input/<id>/cube.txt (54 facelets),
// writes /output/<id>/solution.txt. Node built-ins only.
import * as fs from "node:fs";
import * as path from "node:path";
import { CubieCube, MOVE_NAMES } from "./lib/cube.ts";
import { buildTables } from "./lib/tables.ts";
import { solveCube } from "./lib/search.ts";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Per-cube node budgets (deterministic; no clock is read for the search).
const BUDGET_FIRST = 2000000;
const BUDGET_RETRY = 20000000;

function solveOne(facelets, tables) {
  const cube = CubieCube.fromFacelet(facelets);
  if (cube.isSolved()) return [];
  let r = solveCube(cube, tables, BUDGET_FIRST);
  if (!r.moves) r = solveCube(cube, tables, BUDGET_RETRY);
  return r.moves || [];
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
