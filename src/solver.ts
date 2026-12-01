import { UnreachableError } from "./unreachable";

export type Part = "1" | "2";

type ResultPrimitive = string | number | bigint;
type Result = ResultPrimitive | Promise<ResultPrimitive>;

export interface Solver {
  (part: Part, input: string): Result;
}

export function isPart(s: string): s is Part {
  return s === "1" || s === "2";
}

export function createSolver(
  p1?: (input: string) => Result,
  p2?: (input: string) => Result,
): Solver {
  return (part: Part, input: string) => {
    switch (part) {
      case "1": {
        if (p1) {
          return p1(input);
        }
        return "TODO";
      }
      case "2": {
        if (p2) {
          return p2(input);
        }
        return "TODO";
      }
      default:
        throw new UnreachableError(part);
    }
  };
}
