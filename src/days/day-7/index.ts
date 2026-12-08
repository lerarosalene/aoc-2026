import assert from "node:assert";
import { Vector2D } from "../../common/vec2d";
import { createSolver } from "../../solver";
import { Identity } from "../../common/identity";
import { gauss } from "../../common/gauss";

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

interface VariableRegistry {
  mapping: Map<string, number>;
  next: number;
}

function createRegistry(): VariableRegistry {
  return { mapping: new Map(), next: 0 };
}

function getOrRegisterVariable(registry: VariableRegistry, variable: string) {
  const saved = registry.mapping.get(variable);
  if (saved != undefined) {
    return saved;
  }
  registry.mapping.set(variable, registry.next);
  return registry.next++;
}

function addAtInstruction(
  matrix: number[][],
  width: number,
  x: number,
  y: number,
  lhsX: number,
  lhsY: number,
) {
  const xRow = Array<number>(width).fill(0);
  const yRow = Array<number>(width).fill(0);

  xRow[lhsX] = 1;
  xRow[width - 1] = x;
  yRow[lhsY] = 1;
  yRow[width - 1] = y;

  matrix.push(xRow, yRow);
}

function addFromInstruction(
  matrix: number[][],
  width: number,
  x: number,
  y: number,
  lhsX: number,
  lhsY: number,
  fromX: number,
  fromY: number,
) {
  const xRow = Array<number>(width).fill(0);
  const yRow = Array<number>(width).fill(0);

  xRow[lhsX] += 1;
  xRow[fromX] -= 1;
  xRow[width - 1] = x;
  yRow[lhsY] += 1;
  yRow[fromY] -= 1;
  yRow[width - 1] = y;

  matrix.push(xRow, yRow);
}

function addBetweenInstruction(
  matrix: number[][],
  width: number,
  lhsX: number,
  lhsY: number,
  aX: number,
  aY: number,
  bX: number,
  bY: number,
) {
  const xRow = Array<number>(width).fill(0);
  const yRow = Array<number>(width).fill(0);

  xRow[lhsX] += 2;
  xRow[aX] -= 1;
  xRow[bX] -= 1;
  yRow[lhsY] += 2;
  yRow[aY] -= 1;
  yRow[bY] -= 1;

  matrix.push(xRow, yRow);
}

function solve(expressions: Array<[ID, Instruction]>, id: ID) {
  const xCoords = new Map<ID, number>();
  const yCoords = new Map<ID, number>();
  const registry = createRegistry();

  for (const [id, instruction] of expressions) {
    const lhsX = xCoords.get(id) ?? getOrRegisterVariable(registry, `${id}_x`);
    const lhsY = yCoords.get(id) ?? getOrRegisterVariable(registry, `${id}_y`);
    xCoords.set(id, lhsX);
    yCoords.set(id, lhsY);

    switch (instruction.kind) {
      case "at":
        break;
      case "from": {
        const fromX =
          xCoords.get(instruction.from) ??
          getOrRegisterVariable(registry, `${instruction.from}_x`);
        const fromY =
          yCoords.get(instruction.from) ??
          getOrRegisterVariable(registry, `${instruction.from}_y`);
        xCoords.set(instruction.from, fromX);
        yCoords.set(instruction.from, fromY);
        break;
      }
      case "between": {
        const aX =
          xCoords.get(instruction.a) ??
          getOrRegisterVariable(registry, `${instruction.a}_x`);
        const aY =
          yCoords.get(instruction.a) ??
          getOrRegisterVariable(registry, `${instruction.a}_y`);
        const bX =
          xCoords.get(instruction.b) ??
          getOrRegisterVariable(registry, `${instruction.b}_x`);
        const bY =
          yCoords.get(instruction.b) ??
          getOrRegisterVariable(registry, `${instruction.b}_y`);
        xCoords.set(instruction.a, aX);
        yCoords.set(instruction.a, aY);
        xCoords.set(instruction.b, bX);
        yCoords.set(instruction.b, bY);
        break;
      }
    }
  }

  const matrixWidth = registry.next + 1;
  const matrix = Array<number[]>();
  for (const [id, instruction] of expressions) {
    const lhsX = xCoords.get(id);
    const lhsY = yCoords.get(id);
    assert(lhsX != undefined && lhsY != undefined);

    switch (instruction.kind) {
      case "at": {
        const { x, y } = instruction.point;
        addAtInstruction(matrix, matrixWidth, x, y, lhsX, lhsY);
        break;
      }
      case "from": {
        const fromX = xCoords.get(instruction.from);
        const fromY = yCoords.get(instruction.from);
        assert(fromX != undefined && fromY != undefined);
        const { x, y } = instruction.diff;
        addFromInstruction(matrix, matrixWidth, x, y, lhsX, lhsY, fromX, fromY);
        break;
      }
      case "between": {
        const aX = xCoords.get(instruction.a);
        const aY = yCoords.get(instruction.a);
        const bX = xCoords.get(instruction.b);
        const bY = yCoords.get(instruction.b);
        assert(
          aX != undefined &&
            aY != undefined &&
            bX != undefined &&
            bY != undefined,
        );
        addBetweenInstruction(matrix, matrixWidth, lhsX, lhsY, aX, aY, bX, bY);
        break;
      }
    }
  }

  const solved = gauss(matrix);

  const resultX = xCoords.get(id);
  const resultY = yCoords.get(id);

  assert(resultX != undefined && resultY != undefined);

  const xRatNum = solved.find((row) => row[resultX].num != 0n)?.[
    matrixWidth - 1
  ];
  const yRatNum = solved.find((row) => row[resultY].num != 0n)?.[
    matrixWidth - 1
  ];

  assert(xRatNum != undefined && yRatNum != undefined);

  return new Vector2D(
    Number(xRatNum.num) / Number(xRatNum.den),
    Number(yRatNum.num) / Number(yRatNum.den),
  );
}

async function part1(input: string) {
  return await Identity.of(input)
    .map(parse)
    .map(($) => solve($, "SHOVEL"))
    .map(($) => `${$.x},${$.y}`)
    .unwrap();
}

async function part2(input: string) {
  return await Identity.of(input)
    .map(parse)
    .map(($) => solve($, "X"))
    .map(($) => `${$.x},${$.y}`)
    .unwrap();
}

export const D7Solver = createSolver(part1, part2);
