import { createSolver } from "../../solver";

function parse(input: string) {
  return [
    ...input
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length)
      .map((l) => Number(l))
      .reduce((frequencies, value) => {
        frequencies.set(value, (frequencies.get(value) ?? 0) + 1);
        return frequencies;
      }, new Map<number, number>()),
  ]
    .sort((a, b) => b[1] - a[1])
    .map((a) => a[0]);
}

function part1(input: string) {
  const freqs = parse(input);
  return freqs[0] * freqs[1] * freqs[2];
}

function part2(input: string) {
  const freqs = parse(input);
  return (
    freqs[freqs.length - 1] * freqs[freqs.length - 2] * freqs[freqs.length - 3]
  );
}

export const D1Solver = createSolver(part1, part2);
