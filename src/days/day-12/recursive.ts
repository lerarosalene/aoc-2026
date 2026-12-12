import assert from "node:assert";
import { Heap } from "../../common/heap";
import { ALL_DIRECTIONS, ALL_ENTRANCES, directionKey } from "./common";
import { buildGraph } from "./graph";
import type { Entrance, Graph, Room, RoomMap } from "./types";

interface SearchState {
  node: number;
  cost: number;
}

function solveDirection(
  graph: Graph,
  direction: [Entrance, Entrance],
): number | null {
  const start = graph.entrances[direction[0]];
  const end = graph.entrances[direction[1]];
  if (start == undefined || end == undefined) {
    return null;
  }
  const costs = new Map<number, number>();
  const queue = new Heap<SearchState>((a, b) => a.cost - b.cost);
  const startState: SearchState = { node: start, cost: 0 };
  queue.push(startState);
  costs.set(start, 0);

  while (!queue.isEmpty) {
    const state = queue.pop();
    assert(state);
    if (state.node === end) {
      return state.cost;
    }
    const neighbours = graph.edges.get(state.node);
    if (!neighbours) {
      continue;
    }
    for (const [neighbour, cost] of neighbours) {
      const nextCost = state.cost + cost;
      const current = costs.get(neighbour);
      if (current != undefined && nextCost >= current) {
        continue;
      }
      queue.push({ node: neighbour, cost: nextCost });
      costs.set(neighbour, nextCost);
    }
  }

  return null;
}

export function solveRecursive(room: Room, level: number, map: RoomMap) {
  const graph = buildGraph(room, level, map);
  let distancesBucket = room.distancesByLevel.get(level);
  if (!distancesBucket) {
    distancesBucket = new Map();
    room.distancesByLevel.set(level, distancesBucket);
  }

  let entrancesBucket = room.entrancesByLevel.get(level);
  if (!entrancesBucket) {
    entrancesBucket = new Set();
    room.entrancesByLevel.set(level, entrancesBucket);
  }

  for (const direction of ALL_DIRECTIONS) {
    const distance = solveDirection(graph, direction);
    if (distance === null) {
      continue;
    }
    const key = directionKey(direction);
    distancesBucket.set(key, distance);
  }

  for (const entrance of ALL_ENTRANCES) {
    if (graph.entrances[entrance] != undefined) {
      entrancesBucket.add(entrance);
    }
  }
}
