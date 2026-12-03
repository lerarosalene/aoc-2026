import { UnreachableError } from "../unreachable";
import { RotationDirection } from "./rotationDirection";

export class Vector2D {
  private readonly _x: number;
  private readonly _y: number;

  constructor(x: number, y: number) {
    this._x = x;
    this._y = y;
  }

  static mult(vec: Vector2D, value: number) {
    return new this(vec._x * value, vec._y * value);
  }

  static div(vec: Vector2D, value: number) {
    return new this(vec._x / value, vec._y / value);
  }

  static add(a: Vector2D, b: Vector2D) {
    return new this(a._x + b._x, a._y + b._y);
  }

  static neg(vec: Vector2D) {
    return this.mult(vec, -1);
  }

  static sub(a: Vector2D, b: Vector2D) {
    return this.add(a, this.neg(b));
  }

  static rot(vec: Vector2D, direction: RotationDirection) {
    switch (direction) {
      case RotationDirection.Clockwise:
        return new this(vec._y, -vec._x);
      case RotationDirection.CounterClockwise:
        return new this(-vec._y, vec._x);
      default:
        throw new UnreachableError(direction);
    }
  }

  public get x() {
    return this._x;
  }

  public get y() {
    return this._y;
  }
}
