import assert from "node:assert";
import { Vector2D } from "../../common/vec2d";
import { createSolver } from "../../solver";
import { Identity } from "../../common/identity";
import { init, type Arith } from "z3-solver";

type ID = string;

interface InstructionAt {
  kind: "at";
  point: Vector2D;
}

interface InstructionFrom {
  kind: "from";
  from: ID;
  diff: Vector2D;
}

interface InstructionBetween {
  kind: "between";
  a: ID;
  b: ID;
}

type Instruction = InstructionAt | InstructionBetween | InstructionFrom;

const FROM_REXP = /^(\w+) is (.+) from (\w+)$/i;
const AT_REXP = /^(\w+) is at (.*)$/i;
const BETWEEN_REXP = /^(\w+) is between (\w+) and (\w+)$/i;

function parsePoint(expr: string): Vector2D {
  const [xRaw, yRaw] = expr.trim().split(",");
  const x = Number(xRaw);
  const y = Number(yRaw);
  return new Vector2D(x, y);
}

function parseLine(line: string): [ID, Instruction] {
  const fromMatch = line.match(FROM_REXP);
  if (fromMatch != null) {
    return [
      fromMatch[1],
      { kind: "from", from: fromMatch[3], diff: parsePoint(fromMatch[2]) },
    ];
  }
  const atMatch = line.match(AT_REXP);
  if (atMatch != null) {
    return [atMatch[1], { kind: "at", point: parsePoint(atMatch[2]) }];
  }
  const betweenMatch = line.match(BETWEEN_REXP);
  if (betweenMatch != null) {
    return [
      betweenMatch[1],
      { kind: "between", a: betweenMatch[2], b: betweenMatch[3] },
    ];
  }
  throw new Error(`Can't parse line ${JSON.stringify(line)}`);
}

function parse(input: string) {
  return input
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map(parseLine);
}

async function solve(expressions: Array<[ID, Instruction]>, id: ID) {
  const { Context } = await init();
  const context = Context<`problem_${number}`>(`problem_7`);
  const { Real, Eq, Sum, isRealVal, Not, Or } = context;
  const solver = new context.Solver();
  const xCoords = new Map<ID, Arith<`problem_${number}`>>();
  const yCoords = new Map<ID, Arith<`problem_${number}`>>();

  for (const [id, instruction] of expressions) {
    const lhsX = xCoords.get(id) ?? Real.const(`${id}_x`);
    const lhsY = yCoords.get(id) ?? Real.const(`${id}_y`);
    xCoords.set(id, lhsX);
    yCoords.set(id, lhsY);

    switch (instruction.kind) {
      case "at": {
        solver.add(Eq(lhsX, instruction.point.x));
        solver.add(Eq(lhsY, instruction.point.y));
        break;
      }
      case "from": {
        const fromX =
          xCoords.get(instruction.from) ?? Real.const(`${instruction.from}_x`);
        const fromY =
          yCoords.get(instruction.from) ?? Real.const(`${instruction.from}_y`);
        xCoords.set(instruction.from, fromX);
        yCoords.set(instruction.from, fromY);
        solver.add(Eq(lhsX, Sum(fromX, instruction.diff.x)));
        solver.add(Eq(lhsY, Sum(fromY, instruction.diff.y)));
        break;
      }
      case "between": {
        const aX =
          xCoords.get(instruction.a) ?? Real.const(`${instruction.a}_x`);
        const aY =
          yCoords.get(instruction.a) ?? Real.const(`${instruction.a}_y`);
        const bX =
          xCoords.get(instruction.b) ?? Real.const(`${instruction.b}_x`);
        const bY =
          yCoords.get(instruction.b) ?? Real.const(`${instruction.b}_y`);
        xCoords.set(instruction.a, aX);
        yCoords.set(instruction.a, aY);
        xCoords.set(instruction.b, bX);
        yCoords.set(instruction.b, bY);
        solver.add(Eq(lhsX.mul(2), Sum(aX, bX)));
        solver.add(Eq(lhsY.mul(2), Sum(aY, bY)));
        break;
      }
    }
  }

  const sat = await solver.check();
  if (sat !== "sat") {
    throw new Error(`Unsat`);
  }

  const xVar = xCoords.get(id);
  const yVar = yCoords.get(id);

  assert(xVar && yVar);

  const xEvaluated = solver.model().eval(xVar, true);
  const yEvaluated = solver.model().eval(yVar, true);

  assert(isRealVal(xEvaluated) && isRealVal(yEvaluated));

  const { denominator: xDen, numerator: xNum } = xEvaluated.value();
  const { denominator: yDen, numerator: yNum } = yEvaluated.value();

  solver.add(Or(Not(Eq(xVar, xEvaluated)), Not(Eq(yVar, yEvaluated))));

  const alternative = await solver.check();
  assert(alternative === "unsat");

  return new Vector2D(Number(xNum) / Number(xDen), Number(yNum) / Number(yDen));
}

async function part1(input: string) {
  return await Identity.of(input)
    .map(parse)
    .map(($) => solve($, "SHOVEL"))
    .map(($) => $.then((vec) => `${vec.x},${vec.y}`))
    .unwrap();
}

async function part2(input: string) {
  return await Identity.of(input)
    .map(parse)
    .map(($) => solve($, "X"))
    .map(($) => $.then((vec) => `${vec.x},${vec.y}`))
    .unwrap();
}

export const D7Solver = createSolver(part1, part2);
