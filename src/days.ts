import { D1Solver } from "./days/day-1";
import { D2Solver } from "./days/day-2";
import type { Solver } from "./solver";

export const days = new Map<number, Solver>();

days.set(1, D1Solver);
days.set(2, D2Solver);
