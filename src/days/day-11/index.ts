import assert from "node:assert";
import { createSolver } from "../../solver";

type ConditionKind = "gt" | "lt";
type InstructionKind = "add" | "sub";

interface Condition {
  kind: ConditionKind;
  value: number;
}

interface Instruction {
  kind: InstructionKind;
  value: number;
  condition: Condition | null;
}

function extractCondition(line: string) {
  let [, condition] = line.split("if");
  condition = condition.trim();
  const isGreater = condition.indexOf(">") > -1;
  const isLesser = condition.indexOf("<") > -1;
  assert(isGreater !== isLesser);
  const kind: ConditionKind = isGreater ? "gt" : "lt";
  const separator = kind === "gt" ? ">" : "<";
  let [, rhs] = condition.split(separator);
  rhs = rhs.trim();
  const rhsNum = Number(rhs);
  assert(Number.isSafeInteger(rhsNum));
  return { kind, value: rhsNum };
}

function parseInstruction(line: string): Instruction {
  let condition: Condition | null = null;
  if (line.indexOf("if") > -1) {
    condition = extractCondition(line);
  }
  let [lhs] = line.split("if");
  lhs = lhs.trim();
  let [acc, expr] = lhs.split("=");
  assert(acc.trim() === "acc");
  expr = expr.trim();
  const isAdd = expr.indexOf("+") > -1;
  if (isAdd) {
    let [, num] = expr.split("+");
    num = num.trim();
    return { condition, kind: "add", value: Number(num) };
  } else {
    let [num] = expr.split(/-\s*acc/i);
    num = num.trim();
    return { condition, kind: "sub", value: Number(num) };
  }
}

function parse(input: string) {
  const lines = input
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return lines.map(parseInstruction);
}

function compile(instructions: Instruction[]) {
  let body: string[] = [];
  for (const instruction of instructions) {
    let line =
      instruction.kind === "add"
        ? `acc += ${instruction.value};`
        : `acc = ${instruction.value} - acc;`;
    if (instruction.condition) {
      line =
        instruction.condition.kind === "gt"
          ? `if (acc > ${instruction.condition.value}) { ${line} }`
          : `if (acc < ${instruction.condition.value}) { ${line} }`;
    }
    body.push(line);
  }
  body.push(`return acc;`);
  return new Function("acc", body.join("\n")) as (input: number) => number;
}

interface Interval {
  // [a; b]
  left: number | null;
  right: number | null;
}

function isCompleteInterval(
  value: Interval,
): value is { left: number; right: number } {
  return value.left !== null && value.right !== null;
}

function intersect(a: Interval, b: Interval): Interval | null {
  let left: number | null = null;
  if (a.left === null && b.left === null) {
    left = null;
  } else if (a.left !== null && b.left === null) {
    left = a.left;
  } else if (a.left === null && b.left !== null) {
    left = b.left;
  } else {
    left = Math.max(a.left!, b.left!);
  }

  let right: number | null = null;
  if (a.right === null && b.right === null) {
    right = null;
  } else if (a.right !== null && b.right === null) {
    right = a.right;
  } else if (a.right === null && b.right !== null) {
    right = b.right;
  } else {
    right = Math.min(a.right!, b.right!);
  }

  if (left !== null && right !== null && left > right) {
    return null;
  }
  return { left, right };
}

type TokenKind = "start" | "end";

interface Token {
  kind: TokenKind;
  value: number;
}

function normalize(state: Interval[]) {
  const hasLeftInfinity = state.some((i) => i.left === null);
  const hasRightInfinity = state.some((i) => i.right === null);

  let tokens: Token[] = [];
  for (const interval of state) {
    if (interval.left !== null) {
      tokens.push({ kind: "start", value: interval.left });
    }
    if (interval.right !== null) {
      tokens.push({ kind: "end", value: interval.right });
    }
  }

  tokens.sort((a, b) => {
    if (a.value !== b.value) {
      return (
        (a.kind === "start" ? a.value - 1 : a.value) -
        (b.kind === "start" ? b.value - 1 : b.value)
      );
    }
    if (a.kind === b.kind) {
      return 0;
    }
    return a.kind === "start" ? -1 : 1;
  });

  let currentLeft: number | null = null;
  let openIntervals = hasLeftInfinity ? 1 : 0;

  let result: Interval[] = [];
  for (const token of tokens) {
    if (token.kind === "start") {
      openIntervals++;
      if (openIntervals === 1) {
        currentLeft = token.value;
      }
    } else if (token.kind === "end") {
      openIntervals--;
      assert(openIntervals >= 0);
      if (openIntervals === 0) {
        result.push({ left: currentLeft, right: token.value });
        currentLeft = null;
      }
    }
  }

  if (hasRightInfinity) {
    result.push({ left: currentLeft, right: null });
  }

  return result;
}

function step(state: Interval[], instruction: Instruction) {
  let result: Interval[] = [];
  for (const interval of state) {
    let direct: Interval | null =
      instruction.kind === "add"
        ? {
            left:
              interval.left == null ? null : interval.left - instruction.value,
            right:
              interval.right == null
                ? null
                : interval.right - instruction.value,
          }
        : {
            left:
              interval.right != null
                ? instruction.value - interval.right
                : null,
            right:
              interval.left != null ? instruction.value - interval.left : null,
          };
    if (instruction.condition) {
      const inverse =
        instruction.condition.kind === "gt"
          ? { left: null, right: instruction.condition.value }
          : { left: instruction.condition.value, right: null };
      const nextInv = intersect(interval, inverse);
      if (nextInv != null) {
        result.push(nextInv);
      }

      direct = intersect(
        direct,
        instruction.condition.kind === "gt"
          ? { left: instruction.condition.value + 1, right: null }
          : { left: null, right: instruction.condition.value - 1 },
      );
    }
    if (direct != null) {
      result.push(direct);
    }
  }
  return normalize(result);
}

function part1(input: string) {
  const instructions = parse(input);
  const f = compile(instructions);
  return f(2026);
}

function part2(input: string) {
  const instructions = parse(input);
  let state: Interval[] = [{ left: 2026, right: 2026 }];
  for (let i = instructions.length - 1; i >= 0; i--) {
    state = step(state, instructions[i]);
  }
  assert(state.every(isCompleteInterval));
  return state.reduce(
    (acc, interval) => acc + interval.right - interval.left + 1,
    0,
  );
}

export const D11Solver = createSolver(part1, part2);
