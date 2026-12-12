import assert from "node:assert";
import { Vector2D } from "../../common/vec2d";
import type { Entrance, Grid } from "./types";
import { UnreachableError } from "../../unreachable";

export function directionKey(direction: [Entrance, Entrance]) {
  const [from, to] = direction;
  return `${from}:${to}`;
}

export const ALL_ENTRANCES: Entrance[] = ["top", "right", "bottom", "left"];
export const ALL_DIRECTIONS: [Entrance, Entrance][] = getAllDirections();

function getAllDirections(): [Entrance, Entrance][] {
  const result: [Entrance, Entrance][] = [];
  for (const entrance of ALL_ENTRANCES) {
    for (const other of ALL_ENTRANCES) {
      if (entrance === other) {
        continue;
      }
      result.push([entrance, other]);
    }
  }
  return result;
}

export function pointKey(point: Vector2D): string {
  return `${point.x}:${point.y}`;
}

export function getEntrancePosition(grid: Grid, entrance: Entrance): Vector2D {
  assert(grid.width % 2 === 1);
  assert(grid.height % 2 === 1);

  switch (entrance) {
    case "top":
      return new Vector2D((grid.width - 1) / 2, 0);
    case "right":
      return new Vector2D(grid.width - 1, (grid.height - 1) / 2);
    case "bottom":
      return new Vector2D((grid.width - 1) / 2, grid.height - 1);
    case "left":
      return new Vector2D(0, (grid.height - 1) / 2);
    default:
      throw new UnreachableError(entrance);
  }
}
