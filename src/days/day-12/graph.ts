import assert from "node:assert";
import { Vector2D } from "../../common/vec2d";
import {
  ALL_DIRECTIONS,
  ALL_ENTRANCES,
  directionKey,
  getEntrancePosition,
} from "./common";
import type {
  Edges,
  Entrance,
  Graph,
  Grid,
  NodeRegistry,
  Room,
  RoomMap,
} from "./types";
import { UnreachableError } from "../../unreachable";
import { getCell } from "./grid";

function nodeKey(position: Vector2D, entrance: Entrance) {
  return `${position.x}:${position.y}:${entrance}`;
}

function getOrAddNode(
  registry: NodeRegistry,
  position: Vector2D,
  entrance: Entrance,
) {
  const key = nodeKey(position, entrance);
  const saved = registry.nodes.get(key);
  if (saved != null) {
    return saved;
  }
  registry.lastId++;
  registry.nodes.set(key, registry.lastId);
  return registry.lastId;
}

function addDistance(edges: Edges, from: number, to: number, distance: number) {
  let fromBucket = edges.get(from);
  if (!fromBucket) {
    fromBucket = new Map();
    edges.set(from, fromBucket);
  }
  let toBucket = edges.get(to);
  if (!toBucket) {
    toBucket = new Map();
    edges.set(to, toBucket);
  }
  fromBucket.set(to, distance);
  toBucket.set(from, distance);
}

interface GridNeighbour {
  position: Vector2D;
  connect: [Entrance, Entrance];
}

type LocalDirection = "up" | "down" | "left" | "right";
const ALL_LOCAL_DIRECTIONS: LocalDirection[] = ["up", "down", "left", "right"];

function getDirectionVector(dir: LocalDirection): Vector2D {
  switch (dir) {
    case "down":
      return new Vector2D(0, 1);
    case "left":
      return new Vector2D(-1, 0);
    case "right":
      return new Vector2D(1, 0);
    case "up":
      return new Vector2D(0, -1);
    default:
      throw new UnreachableError(dir);
  }
}

function getConnectedEntrances(dir: LocalDirection): [Entrance, Entrance] {
  switch (dir) {
    case "down":
      return ["bottom", "top"];
    case "left":
      return ["left", "right"];
    case "right":
      return ["right", "left"];
    case "up":
      return ["top", "bottom"];
    default:
      throw new UnreachableError(dir);
  }
}

function getNeighours(grid: Grid, self: Vector2D) {
  const result: GridNeighbour[] = [];
  for (const direction of ALL_LOCAL_DIRECTIONS) {
    const vector = getDirectionVector(direction);
    const position = Vector2D.add(self, vector);
    if (position.x < 0 || position.x >= grid.width) {
      continue;
    }
    if (position.y < 0 || position.y >= grid.height) {
      continue;
    }
    result.push({ position, connect: getConnectedEntrances(direction) });
  }
  return result;
}

function hasEntrance(
  room: Room,
  level: number,
  entrance: Entrance,
  map: RoomMap,
) {
  const pos = getEntrancePosition(room.recursiveLayout, entrance);
  const cell = getCell(room.recursiveLayout, pos, "-");
  const other = map.get(cell);
  assert(other);
  const entrances = other.entrancesByLevel.get(level - 1);
  assert(entrances);
  return entrances.has(entrance);
}

function buildEntrances(
  room: Room,
  level: number,
  registry: NodeRegistry,
  map: RoomMap,
): Partial<Record<Entrance, number>> {
  const result: Partial<Record<Entrance, number>> = {};
  const layout = room.recursiveLayout;
  assert(layout.width % 2 === 1);
  assert(layout.height % 2 === 1);

  const positions: Record<Entrance, Vector2D> = {
    left: new Vector2D(0, (layout.height - 1) / 2),
    right: new Vector2D(layout.width - 1, (layout.height - 1) / 2),
    top: new Vector2D((layout.width - 1) / 2, 0),
    bottom: new Vector2D((layout.width - 1) / 2, layout.height - 1),
  };

  for (const entrance of ALL_ENTRANCES) {
    if (hasEntrance(room, level, entrance, map)) {
      result[entrance] = getOrAddNode(registry, positions[entrance], entrance);
    }
  }

  return result;
}

export function buildGraph(room: Room, level: number, map: RoomMap): Graph {
  const edges: Edges = new Map();
  const layout = room.recursiveLayout;
  const registry: NodeRegistry = { lastId: 0, nodes: new Map() };

  for (let x = 0; x < layout.width; x++) {
    for (let y = 0; y < layout.height; y++) {
      const position = new Vector2D(x, y);
      const cell = getCell(layout, position);
      assert(cell != null);
      const other = map.get(cell);
      assert(other);
      const distances = other.distancesByLevel.get(level - 1);
      assert(distances);
      const entrances = other.entrancesByLevel.get(level - 1);
      assert(entrances);
      const nodes: Partial<Record<Entrance, number>> = {};
      for (const entrance of ALL_ENTRANCES) {
        if (entrances.has(entrance)) {
          nodes[entrance] = getOrAddNode(registry, position, entrance);
        }
      }

      for (const direction of ALL_DIRECTIONS) {
        const distance = distances.get(directionKey(direction));
        if (distance == null) {
          continue;
        }
        const [from, to] = direction;
        const fromNode = nodes[from];
        const toNode = nodes[to];
        if (fromNode == undefined || toNode == undefined) {
          continue;
        }
        addDistance(edges, fromNode, toNode, distance);
      }

      for (const neighbour of getNeighours(layout, position)) {
        const from = getOrAddNode(registry, position, neighbour.connect[0]);
        const to = getOrAddNode(
          registry,
          neighbour.position,
          neighbour.connect[1],
        );
        addDistance(edges, from, to, 1);
      }
    }
  }

  return { edges, entrances: buildEntrances(room, level, registry, map) };
}
