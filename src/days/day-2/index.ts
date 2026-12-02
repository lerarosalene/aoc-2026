import assert from "node:assert";
import { createSolver } from "../../solver";

const map: Record<string, number> = {
  r: 0,
  o: 1,
  y: 2,
  g: 3,
  b: 4,
  v: 5,
};

function distance(current: string, next: string) {
  const d = map[next] - map[current];
  return d < 1 ? d + 6 : d;
}

function part1(input: string) {
  let total = 0;
  let pos = "r";
  for (const sym of input.trim()) {
    let dist = distance(pos, sym);
    total += dist;
    pos = sym;
  }
  return total;
}

function part2(input: string) {
  let total = 0;
  let pos = "r";
  const instructions = input
    .trim()
    .split("")
    .reduce((instructions, waypoint) => {
      instructions.set(waypoint, (instructions.get(waypoint) ?? 0) + 1);
      return instructions;
    }, new Map<string, number>());

  while (instructions.size) {
    let furthest = instructions.keys().next().value;
    assert(furthest);
    for (const instruction of instructions.keys()) {
      if (distance(pos, instruction) > distance(pos, furthest)) {
        furthest = instruction;
      }
    }
    const count = instructions.get(furthest);
    assert(count);
    total += distance(pos, furthest) + (count - 1) * 6;
    pos = furthest;
    instructions.delete(furthest);
  }

  return total;
}

export const D2Solver = createSolver(part1, part2);
