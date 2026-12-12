import assert from "node:assert";
import { createSolver } from "../../solver";
import { solveMundane } from "./mundane";
import { parse } from "./parse";
import { solveRecursive } from "./recursive";
import type { Room } from "./types";
import { directionKey } from "./common";

function part1(input: string) {
  const rooms = parse(input);
  const roomMap = rooms.reduce((acc, room) => {
    acc.set(room.name, room);
    return acc;
  }, new Map<string, Room>());
  for (const room of rooms) {
    solveMundane(room);
  }
  for (let i = 1; i <= 8; i++) {
    for (const room of rooms) {
      solveRecursive(room, i, roomMap);
    }
  }
  const tRoom = roomMap.get("T");
  assert(tRoom);
  solveRecursive(tRoom, 9, roomMap);
  const distances = tRoom.distancesByLevel.get(9);
  assert(distances);
  const result = distances.get(directionKey(["left", "right"]));
  assert(result != undefined);
  return result;
}

export const D12Solver = createSolver(part1);
