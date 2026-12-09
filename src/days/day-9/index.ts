import assert from "node:assert";
import { createSolver } from "../../solver";
import { Vector2D } from "../../common/vec2d";
import { UnreachableError } from "../../unreachable";

interface Board {
  cells: string[][];
  width: number;
  height: number;
}

interface Edge {
  from: Vector2D;
  to: Vector2D;
  isForcing: boolean;
  key: string;
}

interface Node {
  position: Vector2D;
  symbol: Cell;
  key: string;
  edges: Set<string>;
  component: number | null;
}

interface Graph {
  edges: Map<string, Edge>;
  nodes: Map<string, Node>;
  components: Map<number, Set<string>>;
  lastComponentId: number;
}

type Trace = "F" | "J" | "7" | "L" | "-" | "|";
type Direction = "up" | "right" | "down" | "left";
type Cell = Trace | ".";

const ALL_TRACES: Trace[] = ["F", "J", "7", "L", "-", "|"];
const ALL_DIRECTIONS: Direction[] = ["up", "down", "left", "right"];

function boardToString(board: Board) {
  return board.cells.map((row) => row.join("")).join("\n");
}

function getTracePrice(trace: Trace): number {
  switch (trace) {
    case "-":
      return 3;
    case "7":
      return 7;
    case "L":
      return 11;
    case "F":
      return 5;
    case "J":
      return 13;
    case "|":
      return 2;
    default:
      throw new UnreachableError(trace);
  }
}

function evaluate(board: Board) {
  let value = 0;
  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      const cell = board.cells[y][x];
      if (!isTrace(cell)) {
        continue;
      }
      value += getTracePrice(cell) * (1 + y + 1000 * x);
    }
  }
  return value;
}

function isTrace(symbol: string): symbol is Trace {
  return ["F", "J", "7", "L", "-", "|"].includes(symbol);
}

function isAvailableCell(symbol: string): symbol is Cell {
  return ["F", "J", "7", "L", "-", "|", "."].includes(symbol);
}

function traceToDirections(trace: Trace): Direction[] {
  switch (trace) {
    case "F":
      return ["down", "right"];
    case "J":
      return ["left", "up"];
    case "7":
      return ["left", "down"];
    case "L":
      return ["right", "up"];
    case "-":
      return ["left", "right"];
    case "|":
      return ["down", "up"];
    default:
      throw new UnreachableError(trace);
  }
}

function cellToDirections(cell: Cell): Direction[] {
  if (cell === ".") {
    return ["up", "down", "left", "right"];
  }
  return traceToDirections(cell);
}

function directionsToTrace(directions: Direction[]): Trace {
  const directionsSet = new Set(directions);
  for (const trace of ALL_TRACES) {
    const traceDirections = traceToDirections(trace);
    if (
      traceDirections.length === directionsSet.size &&
      traceDirections.every((direction) => directionsSet.has(direction))
    ) {
      return trace;
    }
  }
  throw new Error(`Can't find trace for directions: ${directions.join(", ")}`);
}

function directionToVector(direction: Direction): Vector2D {
  switch (direction) {
    case "up":
      return new Vector2D(0, -1);
    case "down":
      return new Vector2D(0, 1);
    case "left":
      return new Vector2D(-1, 0);
    case "right":
      return new Vector2D(1, 0);
    default:
      throw new UnreachableError(direction);
  }
}

function reverse(direction: Direction): Direction {
  switch (direction) {
    case "up":
      return "down";
    case "down":
      return "up";
    case "left":
      return "right";
    case "right":
      return "left";
    default:
      throw new UnreachableError(direction);
  }
}

function pointKey(position: Vector2D) {
  return `${position.x}:${position.y}`;
}

function edgeKey(from: Vector2D, to: Vector2D): string {
  if (from.y < to.y) {
    return edgeKey(to, from);
  }
  if (from.y === to.y && from.x < to.x) {
    return edgeKey(to, from);
  }
  return `${from.x}:${from.y}:${to.x}:${to.y}`;
}

function createEdge(from: Vector2D, to: Vector2D, isForcing: boolean): Edge {
  const key = edgeKey(from, to);
  return { from, to, isForcing, key };
}

function getEdgeDirection(from: Node, to: Node): Direction {
  if (
    from.position.x === to.position.x &&
    to.position.y === from.position.y + 1
  ) {
    return "down";
  }
  if (
    from.position.x === to.position.x &&
    to.position.y === from.position.y - 1
  ) {
    return "up";
  }
  if (
    from.position.y === to.position.y &&
    to.position.x === from.position.x - 1
  ) {
    return "left";
  }
  if (
    from.position.y === to.position.y &&
    to.position.x === from.position.x + 1
  ) {
    return "right";
  }
  throw new Error(
    `Can't connect Nodes with positions (${from.position.x}, ${from.position.y}) and (${to.position.x}, ${to.position.y})`,
  );
}

function canConnectNodes(from: Node, to: Node) {
  const direction = getEdgeDirection(from, to);
  return (
    cellToDirections(from.symbol).includes(direction) &&
    cellToDirections(to.symbol).includes(reverse(direction))
  );
}

function createNode(pos: Vector2D, symbol: string): Node {
  assert(isAvailableCell(symbol));
  return {
    position: pos,
    symbol,
    key: pointKey(pos),
    edges: new Set(),
    component: null,
  };
}

function createGraph(): Graph {
  return {
    edges: new Map(),
    nodes: new Map(),
    components: new Map(),
    lastComponentId: 0,
  };
}

function addEdge(graph: Graph, edge: Edge) {
  const existing = graph.edges.get(edge.key);
  if (existing) {
    existing.isForcing = existing.isForcing || edge.isForcing;
    return;
  }
  graph.edges.set(edge.key, edge);
  const fromNode = graph.nodes.get(pointKey(edge.from));
  const toNode = graph.nodes.get(pointKey(edge.to));
  assert(fromNode && toNode);
  fromNode.edges.add(edge.key);
  toNode.edges.add(edge.key);
}

function removeEdge(graph: Graph, edge: Edge) {
  assert(graph.edges.has(edge.key));
  const fromNode = graph.nodes.get(pointKey(edge.from));
  const toNode = graph.nodes.get(pointKey(edge.to));
  assert(fromNode && toNode);
  fromNode.edges.delete(edge.key);
  toNode.edges.delete(edge.key);
  graph.edges.delete(edge.key);
}

function addNode(graph: Graph, node: Node) {
  assert(!graph.nodes.has(node.key));
  graph.nodes.set(node.key, node);
}

function fillComponent(graph: Graph, node: Node) {
  assert(node.component === null);
  graph.lastComponentId++;
  const component = new Set<string>();
  graph.components.set(graph.lastComponentId, component);
  const visited = new Set<string>([node.key]);
  let queue: string[] = [node.key];
  while (queue.length) {
    const nextQueue: string[] = [];
    for (const nodeId of queue) {
      const node = graph.nodes.get(nodeId);
      assert(node);
      node.component = graph.lastComponentId;
      component.add(node.key);
      for (const edgeId of node.edges) {
        const edge = graph.edges.get(edgeId);
        assert(edge);
        if (!edge.isForcing) {
          continue;
        }
        const from = pointKey(edge.from);
        const to = pointKey(edge.to);
        if (!visited.has(from)) {
          visited.add(from);
          nextQueue.push(from);
        }
        if (!visited.has(to)) {
          visited.add(to);
          nextQueue.push(to);
        }
      }
    }
    queue = nextQueue;
  }
}

function fillComponents(graph: Graph) {
  graph.components = new Map();
  graph.lastComponentId = 0;
  graph.nodes.forEach((node) => {
    node.component = null;
  });

  for (const node of graph.nodes.values()) {
    if (isTrace(node.symbol) && node.component === null) {
      fillComponent(graph, node);
    }
  }
}

function mergeComponents(graph: Graph, a: number, b: number) {
  if (a === b) {
    return;
  }
  graph.lastComponentId++;
  const component = new Set<string>();
  const componentId = graph.lastComponentId;
  graph.components.set(componentId, component);

  const prevComponentA = graph.components.get(a);
  const prevComponentB = graph.components.get(b);

  assert(prevComponentA && prevComponentB);

  for (const nodeId of [...prevComponentA, ...prevComponentB]) {
    const node = graph.nodes.get(nodeId);
    assert(node);
    node.component = componentId;
    component.add(node.key);
  }

  graph.components.delete(a);
  graph.components.delete(b);
}

function parse(input: string): Board {
  const cells = input
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length)
    .map((line) => line.split(""));
  const width = cells[0].length;
  assert(cells.every((entry) => entry.length === width));
  return { cells, width, height: cells.length };
}

function trivialDeduceStep(graph: Graph) {
  let progress = false;
  for (const node of graph.nodes.values()) {
    if (node.edges.size <= 2) {
      for (const edgeKey of node.edges) {
        const edge = graph.edges.get(edgeKey);
        assert(edge);
        if (!edge.isForcing) {
          edge.isForcing = true;
          progress = true;

          const fromNode = graph.nodes.get(pointKey(edge.from));
          const toNode = graph.nodes.get(pointKey(edge.to));

          assert(fromNode && toNode);
          if (fromNode.component !== null && toNode.component !== null) {
            mergeComponents(graph, fromNode.component, toNode.component);
          } else if (fromNode.component !== null && toNode.component === null) {
            const component = graph.components.get(fromNode.component);
            assert(component);
            toNode.component = fromNode.component;
            component.add(toNode.key);
          } else if (fromNode.component === null && toNode.component !== null) {
            const component = graph.components.get(toNode.component);
            assert(component);
            fromNode.component = toNode.component;
            component.add(fromNode.key);
          } else {
            graph.lastComponentId++;
            const component = new Set<string>();
            const componentId = graph.lastComponentId;
            graph.components.set(componentId, component);
            component.add(fromNode.key);
            component.add(toNode.key);
            fromNode.component = componentId;
            toNode.component = componentId;
          }
        }
      }
      continue;
    }
    const edges = [...node.edges].map((key) => graph.edges.get(key));
    assert(edges.every((edge) => edge != null));
    const forcing = edges.filter((edge) => edge.isForcing);
    const nonForcing = edges.filter((edge) => !edge.isForcing);

    assert(forcing.length < 3);
    if (forcing.length === 2 && nonForcing.length > 0) {
      progress = true;
      for (const edge of nonForcing) {
        removeEdge(graph, edge);
      }
    }
  }
  return progress;
}

function componentDeduceStep(graph: Graph) {
  let progress = false;
  for (const edge of [...graph.edges.values()]) {
    if (edge.isForcing) {
      continue;
    }
    const fromNode = graph.nodes.get(pointKey(edge.from));
    const toNode = graph.nodes.get(pointKey(edge.to));
    assert(fromNode && toNode);
    if (
      fromNode.component !== null &&
      fromNode.component === toNode.component &&
      graph.components.size > 1
    ) {
      removeEdge(graph, edge);
      progress = true;
    }
  }

  return progress;
}

function createGraphFromBoard(board: Board) {
  const graph = createGraph();

  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      const cell = board.cells[y][x];
      if (cell === "#") {
        continue;
      }
      const node = createNode(new Vector2D(x, y), cell);
      addNode(graph, node);
    }
  }

  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      const cell = board.cells[y][x];
      if (cell === "#") {
        continue;
      }
      assert(isAvailableCell(cell));
      const directions = cellToDirections(cell);
      const vectors = directions.map(directionToVector);
      const self = graph.nodes.get(pointKey(new Vector2D(x, y)));
      assert(self);
      const points = vectors.map((vector) =>
        Vector2D.add(self.position, vector),
      );
      const nodes = points
        .map((point) => graph.nodes.get(pointKey(point)))
        .filter((node) => node !== undefined)
        .filter((node) => canConnectNodes(self, node));
      const edges = nodes.map((node) =>
        createEdge(self.position, node.position, isTrace(cell)),
      );
      if (isTrace(cell)) {
        assert(edges.length === 2);
      }
      for (const edge of edges) {
        addEdge(graph, edge);
      }
    }
  }

  fillComponents(graph);
  return graph;
}

function fillBoardFromGraph(board: Board, graph: Graph) {
  for (const node of graph.nodes.values()) {
    const edges = [...node.edges].map((key) => graph.edges.get(key));
    assert(edges.every((edge) => edge != null));
    const forcing = edges.filter((edge) => edge.isForcing);
    assert(forcing.length < 3);
    if (forcing.length === 2) {
      const directions = forcing.map((edge) => {
        const isCurrentFrom = node.key === pointKey(edge.from);
        const isCurrentTo = node.key === pointKey(edge.to);
        assert(isCurrentFrom != isCurrentTo);
        const edgeFromNode = graph.nodes.get(pointKey(edge.from));
        const edgeToNode = graph.nodes.get(pointKey(edge.to));
        assert(edgeFromNode && edgeToNode);
        return getEdgeDirection(
          node,
          isCurrentFrom ? edgeToNode : edgeFromNode,
        );
      });
      const trace = directionsToTrace(directions);
      node.symbol = trace;
      board.cells[node.position.y][node.position.x] = trace;
    }
  }
}

function isBoardFull(board: Board) {
  for (let x = 0; x < board.width; x++) {
    for (let y = 0; y < board.height; y++) {
      const cell = board.cells[y][x];
      if (cell !== "#" && !isTrace(cell)) {
        return false;
      }
    }
  }
  return true;
}

function part1(input: string) {
  const board = parse(input);
  const graph = createGraphFromBoard(board);
  while (trivialDeduceStep(graph));
  fillBoardFromGraph(board, graph);
  return evaluate(board);
}

function part2(input: string) {
  const board = parse(input);
  const graph = createGraphFromBoard(board);
  while (trivialDeduceStep(graph) || componentDeduceStep(graph));
  fillBoardFromGraph(board, graph);
  assert(isBoardFull(board));
  return evaluate(board);
}

export const D9Solver = createSolver(part1, part2);
