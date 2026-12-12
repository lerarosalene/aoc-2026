import type { Solver } from "./solver";
import { D1Solver } from "./days/day-1";
import { D2Solver } from "./days/day-2";
import { D3Solver } from "./days/day-3";
import { D4Solver } from "./days/day-4";
import { D5Solver } from "./days/day-5";
import { D6Solver } from "./days/day-6";
import { D7Solver } from "./days/day-7";
import { D8Solver } from "./days/day-8";
import { D9Solver } from "./days/day-9";
import { D10Solver } from "./days/day-10";
import { D11Solver } from "./days/day-11";
import { D12Solver } from "./days/day-12";

export const days = new Map<number, Solver>();

days.set(1, D1Solver);
days.set(2, D2Solver);
days.set(3, D3Solver);
days.set(4, D4Solver);
days.set(5, D5Solver);
days.set(6, D6Solver);
days.set(7, D7Solver);
days.set(8, D8Solver);
days.set(9, D9Solver);
days.set(10, D10Solver);
days.set(11, D11Solver);
days.set(12, D12Solver);
