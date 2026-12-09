import assert from "node:assert";
import { createSolver } from "../../solver";
import { Vector2D } from "../../common/vec2d";

interface Board {
  cells: string[][];
  width: number;
  height: number;
}

type Direction = "top" | "right" | "bottom" | "left";

const vectors: Record<Direction, Vector2D> = {
  top: new Vector2D(0, -1),
  right: new Vector2D(1, 0),
  bottom: new Vector2D(0, 1),
  left: new Vector2D(-1, 0),
};

const opposites: Record<Direction, Direction> = {
  top: "bottom",
  right: "left",
  bottom: "top",
  left: "right",
};

const connections: Record<string, [Direction, Direction]> = {
  "-": ["left", "right"],
  "|": ["top", "bottom"],
  F: ["right", "bottom"],
  "7": ["left", "bottom"],
  L: ["top", "right"],
  J: ["top", "left"],
};

const prices: Record<string, number> = {
  "|": 2,
  "-": 3,
  F: 5,
  "7": 7,
  L: 11,
  J: 13,
};

type ConnectionStatus = "possible" | "forced" | "forbidden";

function getConnectionStatus(
  board: Board,
  point: Vector2D,
  direction: Direction,
): ConnectionStatus {
  const vector = vectors[direction];
  const neighbourCoords = Vector2D.add(point, vector);
  if (neighbourCoords.x < 0 || neighbourCoords.x >= board.width) {
    return "forbidden";
  }
  if (neighbourCoords.y < 0 || neighbourCoords.y >= board.height) {
    return "forbidden";
  }
  const neighbour = board.cells[neighbourCoords.y][neighbourCoords.x];
  if (neighbour === "#") {
    return "forbidden";
  }
  if (neighbour === ".") {
    return "possible";
  }
  const neighbourConnections = connections[neighbour];
  assert(neighbourConnections);
  if (connections[neighbour].map((dir) => opposites[dir]).includes(direction)) {
    return "forced";
  }
  return "forbidden";
}

function boardToString(board: Board) {
  return board.cells.map((row) => row.join("")).join("\n");
}

function parse(input: string): Board {
  const cells = input
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length)
    .map((line) => line.split(""));
  const width = cells[0].length;
  assert(cells.every((entry) => entry.length === width));
  return { cells, width, height: cells.length };
}

function evaluate(board: Board) {
  let value = 0;
  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      const price = prices[board.cells[y][x]];
      if (price == undefined) {
        continue;
      }
      value += price * (1 + y + 1000 * x);
    }
  }
  return value;
}

function collectConnectionStatuses(
  board: Board,
  point: Vector2D,
): Record<Direction, ConnectionStatus> {
  return {
    top: getConnectionStatus(board, point, "top"),
    right: getConnectionStatus(board, point, "right"),
    bottom: getConnectionStatus(board, point, "bottom"),
    left: getConnectionStatus(board, point, "left"),
  };
}

function deduce(board: Board) {
  let progress = true;
  while (progress) {
    progress = false;
    for (let x = 0; x < board.width; x++) {
      for (let y = 0; y < board.height; y++) {
        const cell = board.cells[y][x];
        if (cell !== ".") {
          continue;
        }

        const statuses = collectConnectionStatuses(board, new Vector2D(x, y));
        const countForced = Object.values(statuses).reduce(
          (acc, value) => acc + (value === "forced" ? 1 : 0),
          0,
        );
        const countPossible = Object.values(statuses).reduce(
          (acc, value) => acc + (value === "possible" ? 1 : 0),
          0,
        );

        if (countForced === 2) {
          const shape = Object.entries(statuses)
            .filter((entry) => entry[1] === "forced")
            .map((entry) => entry[0]) as Direction[];

          const shapeSet = new Set(shape);
          assert(shapeSet.size === 2);
          for (const [connection, value] of Object.entries(connections)) {
            if (value.every((v) => shapeSet.has(v))) {
              board.cells[y][x] = connection;
              progress = true;
            }
          }
        } else if (countForced + countPossible === 2) {
          const shape = Object.entries(statuses)
            .filter((entry) => entry[1] === "forced" || entry[1] === "possible")
            .map((entry) => entry[0]) as Direction[];

          const shapeSet = new Set(shape);
          assert(shapeSet.size === 2);
          for (const [connection, value] of Object.entries(connections)) {
            if (value.every((v) => shapeSet.has(v))) {
              board.cells[y][x] = connection;
              progress = true;
            }
          }
        }
      }
    }
  }
}

function cellKey(point: Vector2D) {
  return `${point.x}:${point.y}`;
}

function dfsHelper(
  board: Board,
  targetSize: number,
  visited: Set<string>,
  position: Vector2D,
  previousDirection: Direction | null,
  mapping: Map<string, string>,
  startFrom: Vector2D,
): Map<string, string> | null {
  if (
    visited.size === targetSize &&
    Math.abs(position.x - startFrom.x) + Math.abs(position.y - startFrom.y) ===
      1
  ) {
    return mapping;
  }
  const currentCell = board.cells[position.y][position.x];
  let outgoingDirections: Direction[] =
    currentCell === "."
      ? ["top", "right", "bottom", "left"]
      : connections[currentCell];
  assert(outgoingDirections);
  outgoingDirections = outgoingDirections.filter((d) => {
    const nextPoint = Vector2D.add(position, vectors[d]);
    if (visited.has(cellKey(nextPoint))) {
      return false;
    }
    if (nextPoint.x < 0 || nextPoint.x >= board.width) {
      return false;
    }
    if (nextPoint.y < 0 || nextPoint.y >= board.height) {
      return false;
    }
    const nextCell = board.cells[nextPoint.y][nextPoint.x];
    if (nextCell === "#") {
      return false;
    }
    if (nextCell === ".") {
      return true;
    }
    const incomingDirections = connections[nextCell].map((d) => opposites[d]);
    return incomingDirections.includes(d);
  });

  for (const direction of outgoingDirections) {
    const nextPoint = Vector2D.add(position, vectors[direction]);
    const currentCell = board.cells[position.y][position.x];
    const nextMapping = currentCell === "." ? new Map(mapping) : mapping;
    if (currentCell === "." && previousDirection != null) {
      let backwardsDirection = opposites[previousDirection];
      const entry = Object.entries(connections).find(
        (entry) =>
          entry[1].includes(backwardsDirection) && entry[1].includes(direction),
      );
      if (!entry) {
        throw new Error(`Impossible state`);
      }
      nextMapping.set(cellKey(position), entry[0]);
    }
    const result = dfsHelper(
      board,
      targetSize,
      new Set([...visited, cellKey(nextPoint)]),
      nextPoint,
      direction,
      nextMapping,
      startFrom,
    );
    if (result != null) {
      return result;
    }
  }

  return null;
}

function findStartingPoint(board: Board) {
  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      if (board.cells[y][x] !== "#") {
        return new Vector2D(x, y);
      }
    }
  }
  throw new Error(`Board is all walls`);
}

function getTargetSize(board: Board) {
  let target = 0;
  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      if (board.cells[y][x] !== "#") {
        target++;
      }
    }
  }
  return target;
}

function solve(board: Board) {
  const start = findStartingPoint(board);
  return dfsHelper(
    board,
    getTargetSize(board),
    new Set([cellKey(start)]),
    start,
    null,
    new Map(),
    start,
  );
}

function part1(input: string) {
  const board = parse(input);
  deduce(board);
  return evaluate(board);
}

function part2(input: string) {
  const board = parse(input);
  deduce(board);
  const mapping = solve(board);
  assert(mapping);
  for (const [key, value] of mapping) {
    const [x, y] = key.split(":").map((p) => Number(p));
    board.cells[y][x] = value;
  }
  deduce(board);
  return evaluate(board);
}

export const D9Solver = createSolver(part1, part2);
