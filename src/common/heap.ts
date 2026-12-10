export type Comparator<T> = (a: T, b: T) => number;

export class Heap<T> {
  private readonly data: T[];

  constructor(
    private readonly compare: Comparator<T>,
    values: Iterable<T> = [],
  ) {
    this.data = Array.from(values);

    for (let i = Math.floor(this.data.length / 2) - 1; i >= 0; i--) {
      this.siftDown(i);
    }
  }

  get size(): number {
    return this.data.length;
  }

  get isEmpty(): boolean {
    return this.data.length === 0;
  }

  peek(): T | undefined {
    return this.data[0];
  }

  push(value: T): void {
    this.data.push(value);
    this.siftUp(this.data.length - 1);
  }

  pop(): T | undefined {
    if (this.isEmpty) return undefined;

    const root = this.data[0]!;
    const last = this.data.pop()!;

    if (!this.isEmpty) {
      this.data[0] = last;
      this.siftDown(0);
    }

    return root;
  }

  clear(): void {
    this.data.length = 0;
  }

  private siftUp(index: number): void {
    const { data, compare } = this;
    const value = data[index]!;

    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);

      if (compare(value, data[parent]!) >= 0) break;

      data[index] = data[parent]!;
      index = parent;
    }

    data[index] = value;
  }

  private siftDown(index: number): void {
    const { data, compare } = this;
    const size = data.length;
    const value = data[index]!;

    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;

      if (left >= size) break;

      let child = left;

      if (right < size && compare(data[right]!, data[left]!) < 0) {
        child = right;
      }

      if (compare(value, data[child]!) <= 0) break;

      data[index] = data[child]!;
      index = child;
    }

    data[index] = value;
  }
}
