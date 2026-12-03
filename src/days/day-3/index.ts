import { RotationDirection } from "../../common/rotationDirection";
import { Vector2D } from "../../common/vec2d";
import { createSolver } from "../../solver";

function key(vec: Vector2D) {
  return `${vec.x}:${vec.y}`;
}

function parse(input: string) {
  let result: Vector2D[] = [];
  const lines = input
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  for (let y = 0; y < lines.length; y++) {
    const line = lines[y];
    for (let x = 0; x < line.length; x++) {
      const char = line[x];
      if (char === "#") {
        result.push(new Vector2D(x, y));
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
      const hasCorner1 = positions.has(
        key(new Vector2D(trees[i].x, trees[j].y)),
      );
      const hasCorner2 = positions.has(
        key(new Vector2D(trees[j].x, trees[i].y)),
      );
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
      const m = Vector2D.add(trees[i], trees[j]);
      const v1 = Vector2D.sub(Vector2D.mult(trees[i], 2), m);
      const v2 = Vector2D.sub(Vector2D.mult(trees[j], 2), m);
      const c1 = Vector2D.add(Vector2D.rot(v1, RotationDirection.Clockwise), m);
      const c2 = Vector2D.add(Vector2D.rot(v2, RotationDirection.Clockwise), m);
      if (c1.x % 2 !== 0 || c1.y % 2 !== 0) {
        continue;
      }
      if (!positions.has(key(Vector2D.div(c1, 2)))) {
        continue;
      }
      if (c2.x % 2 !== 0 || c2.y % 2 !== 0) {
        continue;
      }
      if (!positions.has(key(Vector2D.div(c2, 2)))) {
        continue;
      }
      total++;
    }
  }
  return total;
}

export const D3Solver = createSolver(part1, part2);
