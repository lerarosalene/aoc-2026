import assert from "node:assert";
import { createSolver } from "../../solver";
import { Vector2D } from "../../common/vec2d";
import { Heap } from "../../common/heap";

interface Region {
  width: number;
  height: number;
  board: string[];
}

const movements = [
  new Vector2D(0, 1),
  new Vector2D(0, -1),
  new Vector2D(1, 0),
  new Vector2D(-1, 0),
];

function getCell(region: Region, point: Vector2D) {
  if (point.x < 0 || point.x >= region.width) {
    return "#";
  }
  if (point.y < 0 || point.y >= region.height) {
    return "#";
  }
  return region.board[point.y][point.x];
}

function findCells(region: Region, symbol: string) {
  const robots: Vector2D[] = [];
  for (let x = 0; x < region.width; x++) {
    for (let y = 0; y < region.height; y++) {
      const vec = new Vector2D(x, y);
      if (getCell(region, vec) === symbol) {
        robots.push(vec);
      }
    }
  }
  return robots;
}

function parseRegion(input: string): Region {
  const board = input
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  assert(board);
  const width = board[0].length;
  assert(board.every((row) => row.length === width));
  return { width, height: board.length, board };
}

function key(cell: Vector2D) {
  return `${cell.x}:${cell.y}`;
}

function getRegionMap(region: Region) {
  let map = new Map<string, number>();
  let queue = findCells(region, "S");
  for (const item of queue) {
    map.set(key(item), 0);
  }

  while (queue.length) {
    const nextQueue: Vector2D[] = [];
    for (const item of queue) {
      const current = map.get(key(item));
      assert(current != undefined);
      const next = movements.map((m) => Vector2D.add(item, m));
      for (const nextPoint of next) {
        const cell = getCell(region, nextPoint);
        if (cell === "#") {
          continue;
        }
        if (map.has(key(nextPoint))) {
          continue;
        }
        map.set(key(nextPoint), current + 1);
        nextQueue.push(nextPoint);
      }
    }
    queue = nextQueue;
  }
  return map;
}

interface SharedState {
  region: Region;
  map: Map<string, number>;
  shelters: Set<string>;
}

interface SearchState {
  robots: Vector2D[];
  steps: number;
  heuristic: number;
}

function searchKey(state: SearchState) {
  return state.robots.map(key).join(",");
}

function attemptMove(region: Region, robot: Vector2D, movement: Vector2D) {
  const nextPos = Vector2D.add(robot, movement);
  if (getCell(region, nextPos) === "#") {
    return robot;
  }
  return nextPos;
}

function isSolved(shared: SharedState, search: SearchState) {
  return search.robots.every((robot) => shared.map.get(key(robot)) == 0);
}

function getNextStates(shared: SharedState, search: SearchState) {
  let result = Array<SearchState>();
  for (const movement of movements) {
    const nextRobotPositions = search.robots.map((robot) =>
      attemptMove(shared.region, robot, movement),
    );
    const nextRobotDistances = nextRobotPositions.map((robot) =>
      shared.map.get(key(robot)),
    );
    assert(nextRobotDistances.every((d) => d != undefined));

    result.push({
      robots: nextRobotPositions,
      steps: search.steps + 1,
      heuristic: Math.max(...nextRobotDistances),
    });
  }
  return result;
}

function createInitialSearchState(
  shared: SharedState,
  robots: Vector2D[],
): SearchState {
  const distances = robots.map((robot) => shared.map.get(key(robot)));
  assert(distances.every((d) => d != undefined));
  return { robots, steps: 0, heuristic: Math.max(...distances) };
}

function solveRegionP2(region: Region) {
  const robots = findCells(region, "@");
  const shelters = new Set(findCells(region, "S").map(key));
  const map = getRegionMap(region);
  const distances = new Map<string, number>();

  const shared: SharedState = {
    region,
    map,
    shelters,
  };

  const start = createInitialSearchState(shared, robots);

  const queue = new Heap<SearchState>(
    (a, b) => a.steps + a.heuristic - b.steps - b.heuristic,
  );
  queue.push(start);
  distances.set(searchKey(start), start.steps);
  while (!queue.isEmpty) {
    const state = queue.pop();
    assert(state);
    if (isSolved(shared, state)) {
      return state.steps;
    }
    const nextStates = getNextStates(shared, state);
    for (const next of nextStates) {
      const existing = distances.get(searchKey(next)) ?? Infinity;
      if (next.steps < existing) {
        queue.push(next);
        distances.set(searchKey(next), next.steps);
      }
    }
  }
  throw new Error(`No solution :(`);
}

function solveRegion(region: Region) {
  const robots = findCells(region, "@");
  const map = getRegionMap(region);
  const distances = robots.map((robot) => map.get(key(robot)));
  assert(distances.every((d) => d != undefined));
  return distances.reduce((acc, value) => acc + value, 0);
}

function parse(input: string) {
  const regions = input
    .split("\n\n")
    .map((r) => r.trim())
    .filter((r) => r.length > 0);
  return regions.map(parseRegion);
}

function part1(input: string) {
  const regions = parse(input);
  return regions.map(solveRegion).reduce((acc, value) => acc * value, 1);
}

function part2(input: string) {
  const regions = parse(input);
  return regions.map(solveRegionP2).reduce((acc, value) => acc * value, 1);
}

export const D10Solver = createSolver(part1, part2);
