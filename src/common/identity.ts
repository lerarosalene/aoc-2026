export class Identity<T> {
  private _value: T;

  private constructor(value: T) {
    this._value = value;
  }

  public static of<T>(value: T): Identity<T> {
    return new this(value);
  }

  public flatMap<V>(f: (input: T) => Identity<V>): Identity<V> {
    return f(this._value);
  }

  public map<V>(f: (input: T) => V): Identity<V> {
    return this.flatMap((input: T) => Identity.of(f(input)));
  }

  public unwrap(): T {
    return this.fold(($) => $);
  }

  public fold<V>(onIdentity: (input: T) => V): V {
    return onIdentity(this._value);
  }
}
