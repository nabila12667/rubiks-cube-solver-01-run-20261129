# Rubik's Cube Solver

[![Competition](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![Rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/nabila12667/rubiks-cube-solver-01-run-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![Reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/nabila12667/rubiks-cube-solver-01-run-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)

A from-scratch Rubik's Cube solver in Node.js (standard library only), built
for make.fun's "Build the best Rubik's Cube solver, 29 November 2026" bounty.
It implements Herbert Kociemba's two-phase algorithm from the published
description — no solver code was copied.

## How it works

- `lib/cube.ts` — cubie model (corner/edge permutation + orientation),
  facelet conversion, and the 18 quarter/half turns.
- `lib/coord.ts` + `lib/tables.ts` — two-phase coordinates and the exact
  BFS pruning tables (twist/flip x slice, corner/edge permutation x slice).
- `lib/search.ts` — two-phase IDA* search with a deterministic node
  budget and best-so-far pruning; a `cap` argument lets later variants
  search only for something strictly shorter than the best already found.
- `lib/rotate.ts` — all 24 whole-cube rotations (signed permutation
  matrices, determinant +1), cube conjugation, and mapping solutions
  back through the rotation.
- `main.ts` — solves each cube several ways and keeps the shortest:
  the cube itself, its inverse, and rotations onto each of the three
  U/D axes (plus their inverses), with a small retry budget when the
  best is still long.

## Running it

```sh
node main.ts
```

It reads `/input/<id>/cube.txt` (54 facelets, Kociemba order) for
`i001`–`i010` and writes `/output/<id>/solution.txt` (space-separated
moves like `R U R' U2`). `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR`
override the directories. No clock is read anywhere: node budgets make
every run byte-identical.

## Practice results

On a deterministic 10-cube practice set (scrambles of 16–18 moves,
same shape as the graded set): 10/10 solved, average 19.5 moves
(down from 21.8 without the multi-orientation search), estimated
score ~679,000, in ~23 seconds — inside the grader's 60-second wall
budget. Verified by re-applying every solution to its cube, and by
two runs producing byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
