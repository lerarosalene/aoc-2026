import assert from "node:assert";
import type { Grid, Room } from "./types";

const nameRegex = /^Room "([^"])":$/;

function parseGrid(grid: string): Grid {
  const lines = grid
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const height = lines.length;
  const width = lines[0].length;

  assert(lines.every((line) => line.length === width));

  return { width, height, cells: lines };
}

function parseRegion(region: string): Room {
  const [namePart, recursive, mundane] = region
    .split("\n\n")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const nameMatch = namePart.match(nameRegex);
  assert(nameMatch);

  const recursiveLayout = parseGrid(recursive);
  const mundaneLayout = parseGrid(mundane);

  assert(recursiveLayout.width === mundaneLayout.width);
  assert(recursiveLayout.height === mundaneLayout.height);

  return {
    name: nameMatch[1],
    distancesByLevel: new Map(),
    entrancesByLevel: new Map(),

    recursiveLayout,
    mundaneLayout,

    width: recursiveLayout.width,
    height: recursiveLayout.height,
  };
}

export function parse(input: string) {
  const regions = input
    .split("\n\n\n")
    .map((region) => region.trim())
    .filter((region) => region.length > 0);

  return regions.map(parseRegion);
}
