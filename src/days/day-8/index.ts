import assert from "node:assert";
import { createSolver } from "../../solver";

interface Task {
  seed: string;
  start: number;
  length: number;
}

function parse(input: string): Task {
  const lines = input
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  let seed: string | null = null;
  let start: number | null = null;
  let length: number | null = null;
  for (const line of lines) {
    const [key, value] = line
      .split(":")
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    if (key.toLowerCase() === "seed") {
      seed = value;
    } else if (key.toLowerCase() === "password start") {
      start = Number(value);
    } else if (key.toLowerCase() === "password length") {
      length = Number(value);
    } else {
      throw new Error(`Corrupted line: ${line}`);
    }
  }

  assert(
    seed != null &&
      start != null &&
      length != null &&
      Number.isInteger(start) &&
      Number.isInteger(length),
  );

  return { seed, start, length };
}

function getPasswordLetter(seed: string, number: number) {
  if (number <= seed.length) {
    return seed[number - 1];
  }
  const numberInExtendedPart = number - seed.length;
  const extensionIndex = Math.ceil(
    (Math.sqrt(1 + 8 * numberInExtendedPart) - 1) / 2,
  );
  const extensionStart = ((extensionIndex - 1) * extensionIndex) / 2 + 1;
  const numberInExtension = numberInExtendedPart - extensionStart + 1;
  return getPasswordLetter(
    seed,
    extensionIndex - numberInExtension + extensionIndex,
  );
}

function getPassword(task: Task) {
  return Array(task.length)
    .fill(0)
    .map((_, index) => getPasswordLetter(task.seed, task.start + index))
    .join("");
}

function convertTaskForP2(task: Task): Task {
  const { seed, start, length } = task;
  return { seed, length, start: start + 100000000000000 };
}

function part1(input: string) {
  const task = parse(input);
  return getPassword(task);
}

function part2(input: string) {
  const task = parse(input);
  const converted = convertTaskForP2(task);
  return getPassword(converted);
}

export const D8Solver = createSolver(part1, part2);
