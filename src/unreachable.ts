export class UnreachableError extends Error {
  constructor(_value: never) {
    super("Unreachable code");
  }
}
