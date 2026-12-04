import { createSolver } from "../../solver";

function parse(input: string) {
  return input
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

function verifySolution(barcode: string, length: number) {
  let forced: Array<string | null> = Array(length).fill(null);
  let index = 0;
  for (const char of barcode) {
    if (char !== "?") {
      if (forced[index] !== null && forced[index] !== char) {
        return false;
      }
      forced[index] = char;
    }
    index++;
    if (index === forced.length) {
      index = 0;
    }
  }
  return true;
}

function solveBarcode(barcode: string): number {
  for (let i = 0; i < barcode.length; i++) {
    if (verifySolution(barcode, i + 1)) {
      return i + 1;
    }
  }
  return barcode.length;
}

function part1(input: string) {
  const barcodes = parse(input);
  return barcodes.map(solveBarcode).reduce((a, b) => a + b, 0);
}

function part2(input: string) {
  const barcode = parse(input).join("");
  return solveBarcode(barcode);
}

export const D4Solver = createSolver(part1, part2);
