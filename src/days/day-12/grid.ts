import type { Vector2D } from "../../common/vec2d";
import type { Grid } from "./types";

export function getCell(grid: Grid, position: Vector2D): string | null;
export function getCell(
  grid: Grid,
  position: Vector2D,
  fallback: string,
): string;
export function getCell(grid: Grid, position: Vector2D, fallback?: string) {
  if (position.x < 0 || position.x >= grid.width) {
    return fallback ?? null;
  }
  if (position.y < 0 || position.y >= grid.height) {
    return fallback ?? null;
  }
  return grid.cells[position.y][position.x];
}
