import { D1Solver } from "./days/day-1";
import type {Solver} from "./solver";

export const days = new Map<number, Solver>();

days.set(1, D1Solver);
