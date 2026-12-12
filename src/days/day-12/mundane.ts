import assert from "node:assert";
import { Vector2D } from "../../common/vec2d";
import {
  ALL_DIRECTIONS,
  ALL_ENTRANCES,
  directionKey,
  getEntrancePosition,
  pointKey,
} from "./common";
import type { Entrance, Grid, Room } from "./types";
import { Heap } from "../../common/heap";
import { getCell } from "./grid";

interface SearchState {
  position: Vector2D;
  key: string;
  cost: number;
}

const neighbours: Vector2D[] = [
  new Vector2D(0, 1),
  new Vector2D(1, 0),
  new Vector2D(0, -1),
  new Vector2D(-1, 0),
];

function getNeighbours(position: Vector2D, grid: Grid) {
  const positions = neighbours.map((n) => Vector2D.add(n, position));
  return positions.filter((pos) => getCell(grid, pos, "#") === ".");
}

function hasEntrance(room: Room, entrance: Entrance) {
  const grid = room.mundaneLayout;
  return getCell(grid, getEntrancePosition(grid, entrance), "#") === ".";
}

function solveDirection(room: Room, direction: [Entrance, Entrance]) {
  const grid = room.mundaneLayout;
  const start = getEntrancePosition(grid, direction[0]);
  const end = getEntrancePosition(grid, direction[1]);
  if (!hasEntrance(room, direction[0]) || !hasEntrance(room, direction[1])) {
    return null;
  }
  const visited = new Set<string>();
  const queue = new Heap<SearchState>((a, b) => a.cost - b.cost);
  const startState: SearchState = {
    position: start,
    key: pointKey(start),
    cost: 0,
  };
  queue.push(startState);
  visited.add(startState.key);

  while (!queue.isEmpty) {
    const state = queue.pop();
    assert(state);
    if (state.position.x === end.x && state.position.y === end.y) {
      return state.cost;
    }
    for (const neighbour of getNeighbours(state.position, grid)) {
      const key = pointKey(neighbour);
      if (visited.has(key)) {
        continue;
      }
      const next: SearchState = {
        position: neighbour,
        key,
        cost: state.cost + 1,
      };
      visited.add(key);
      queue.push(next);
    }
  }
  return null;
}

export function solveMundane(room: Room) {
  let bucket = room.distancesByLevel.get(0);
  if (!bucket) {
    bucket = new Map();
    room.distancesByLevel.set(0, bucket);
  }
  let entranceBucket = room.entrancesByLevel.get(0);
  if (!entranceBucket) {
    entranceBucket = new Set();
    room.entrancesByLevel.set(0, entranceBucket);
  }
  for (const direction of ALL_DIRECTIONS) {
    const distance = solveDirection(room, direction);
    if (distance === null) {
      continue;
    }
    bucket.set(directionKey(direction), distance);
  }
  for (const entrance of ALL_ENTRANCES) {
    if (hasEntrance(room, entrance)) {
      entranceBucket.add(entrance);
    }
  }
}
