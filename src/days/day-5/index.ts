import assert from "node:assert";
import { createSolver } from "../../solver";
import { UnreachableError } from "../../unreachable";

interface ButtonAdd {
  a: number;
  kind: "add";
}

interface ButtonMult {
  a: number;
  kind: "mult";
}

interface ButtonDiv {
  a: number;
  kind: "div";
}

interface ButtonReplace {
  a: number;
  b: number;
  kind: "replace";
}

interface ButtonBksp {
  kind: "bksp";
}

interface ButtonOct {
  kind: "oct";
}

type Button =
  | ButtonAdd
  | ButtonMult
  | ButtonDiv
  | ButtonReplace
  | ButtonBksp
  | ButtonOct;

function parseButton(group: string): Button {
  if (group === "[oct]") {
    return { kind: "oct" };
  }
  if (group === "[bksp]") {
    return { kind: "bksp" };
  }
  if (/^\[\d+\]$/.test(group)) {
    return { kind: "add", a: Number(group.slice(1, -1)) };
  }

  const possbileMult = group.match(/^\[\*(\d+)\]$/);
  if (possbileMult) {
    return { kind: "mult", a: Number(possbileMult[1]) };
  }

  const possbileDiv = group.match(/^\[\/(\d+)\]$/);
  if (possbileDiv) {
    return { kind: "div", a: Number(possbileDiv[1]) };
  }

  const possibleRepl = group.match(/^\[(\d+)->(\d+)\]$/);
  if (possibleRepl) {
    return {
      kind: "replace",
      a: Number(possibleRepl[1]),
      b: Number(possibleRepl[2]),
    };
  }

  assert(false);
}

function exec(number: number, button: Button) {
  switch (button.kind) {
    case "add":
      return number * 10 + button.a;
    case "mult":
      return number * button.a;
    case "div":
      return Math.floor(number / button.a);
    case "bksp":
      return Number(String(number).slice(0, -1));
    case "oct":
      return parseInt(number.toString(8), 10);
    case "replace":
      return Number(
        String(number).replaceAll(String(button.a), String(button.b)),
      );
    default:
      throw new UnreachableError(button);
  }
}

function parse(input: string) {
  return (
    input
      .trim()
      .match(/\[[^\]\[]*\]/g)
      ?.map(parseButton) ?? []
  );
}

function part1(input: string) {
  const buttons = parse(input);
  let possible = new Set([0]);
  let queue = [...possible];
  for (let i = 0; i < 3; ++i) {
    let nextQueue: number[] = [];
    for (const item of queue) {
      for (const button of buttons) {
        const next = exec(item, button);
        if (!possible.has(next)) {
          possible.add(next);
          nextQueue.push(next);
        }
      }
    }
    queue = nextQueue;
  }
  return [...possible].reduce((a, b) => a + b, 0);
}

function part2(input: string) {
  const buttons = parse(input);
  let possible = new Set([0]);
  let queue = [...possible];
  while (queue.length > 0) {
    let nextQueue: number[] = [];
    for (const item of queue) {
      for (const button of buttons) {
        const next = exec(item, button);
        if (String(next).length <= 4 && !possible.has(next)) {
          possible.add(next);
          nextQueue.push(next);
        }
      }
    }
    queue = nextQueue;
  }
  return [...possible].reduce((a, b) => a + b, 0);
}

export const D5Solver = createSolver(part1, part2);
