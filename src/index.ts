import assert from "node:assert";
import fs from "node:fs";
import { days } from "./days";
import { isPart } from "./solver";

const fsp = fs.promises;

async function main() {
  const [day, part, input] = process.argv.slice(2);

  assert(input, "input file must be provided");

  const data = await fsp.readFile(input, "utf-8");
  const solver = days.get(Number(day));

  if (!solver) {
    throw new Error(`Solver for day ${day} not found`);
  }

  if (!isPart(part)) {
    throw new Error(`Part must be either 1 or 2, got ${part} instead`);
  }

  const result = await solver(part, data);
  console.log(`Answer: ${result}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
