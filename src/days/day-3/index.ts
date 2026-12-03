import { createSolver } from "../../solver";

interface Tree {
  x: number;
  y: number;
}

function parse(input: string) {
  let result: Tree[] = [];
  const lines = input
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  for (let y = 0; y < lines.length; y++) {
    const line = lines[y];
    for (let x = 0; x < line.length; x++) {
      const char = line[x];
      if (char === "#") {
        result.push({ x, y });
      }
    }
  }
  return result;
}

function part1(input: string) {
  const trees = parse(input);
  const positions = new Set<string>();
  for (const tree of trees) {
    positions.add(`${tree.x}:${tree.y}`);
  }
  let total = 0;
  for (let i = 0; i < trees.length; i++) {
    for (let j = i + 1; j < trees.length; j++) {
      const hasCorner1 = positions.has(`${trees[i].x}:${trees[j].y}`);
      const hasCorner2 = positions.has(`${trees[j].x}:${trees[i].y}`);
      if (
        hasCorner1 &&
        hasCorner2 &&
        trees[i].x !== trees[j].x &&
        trees[i].y !== trees[j].y &&
        trees[j].y - trees[i].y === trees[j].x - trees[i].x
      ) {
        total++;
      }
    }
  }
  return total;
}

function part2(input: string) {
  const trees = parse(input);
  const positions = new Set<string>();
  for (const tree of trees) {
    positions.add(`${tree.x}:${tree.y}`);
  }
  let total = 0;
  for (let i = 0; i < trees.length; i++) {
    for (let j = i + 1; j < trees.length; j++) {
      if (trees[j].x > trees[i].x) {
        continue;
      }
      const mx = trees[i].x + trees[j].x;
      const my = trees[i].y + trees[j].y;
      const v1x = trees[i].x * 2 - mx;
      const v1y = trees[i].y * 2 - my;
      const c1x = mx + v1y;
      const c1y = my - v1x;
      if (c1x % 2 !== 0 || c1y % 2 !== 0) {
        continue;
      }
      const hasCorner1 = positions.has(`${c1x/2}:${c1y/2}`);
      const v2x = trees[j].x * 2 - mx;
      const v2y = trees[j].y * 2 - my;
      const c2x = mx + v2y;
      const c2y = my - v2x;
      if (c2x % 2 !== 0 || c2y % 2 !== 0) {
        continue;
      }
      const hasCorner2 = positions.has(`${c2x/2}:${c2y/2}`);
      if (hasCorner1 && hasCorner2) {
        total++;
      }
    }
  }
  return total;
}

export const D3Solver = createSolver(part1, part2);
