import assert from "node:assert";
import { createSolver } from "../../solver";
import { Vector2D } from "../../common/vec2d";
import { UnreachableError } from "../../unreachable";

type Graph = Map<number, Set<number>>;
type Direction = "right" | "down" | "left" | "up";

function getDirectionVector(direction: Direction) {
  switch (direction) {
    case "right":
      return new Vector2D(1, 0);
    case "down":
      return new Vector2D(0, -1);
    case "left":
      return new Vector2D(-1, 0);
    case "up":
      return new Vector2D(0, 1);
    default:
      throw new UnreachableError(direction);
  }
}

function getNextDirection(direction: Direction): Direction {
  switch (direction) {
    case "right":
      return "down";
    case "down":
      return "left";
    case "left":
      return "up";
    case "up":
      return "right";
    default:
      throw new UnreachableError(direction);
  }
}

function addEdge(edges: Graph, from: number, to: number) {
  let fromBucket = edges.get(from);
  if (!fromBucket) {
    fromBucket = new Set();
    edges.set(from, fromBucket);
  }
  fromBucket.add(to);

  let toBucket = edges.get(to);
  if (!toBucket) {
    toBucket = new Set();
    edges.set(to, toBucket);
  }
  toBucket.add(from);
}

function parse(input: string) {
  const lines = input
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let edges: Graph = new Map();
  for (const line of lines) {
    let [lhs, rhs] = line.split("-");
    let from = Number(lhs);
    let to = rhs.split(",").map((id) => Number(id));
    for (const toId of to) {
      addEdge(edges, from, toId);
    }
  }

  return edges;
}

function removeNode(edges: Graph, node: number) {
  edges.delete(node);
  for (const toBucket of edges.values()) {
    toBucket.delete(node);
  }
}

function peel(edges: Graph, collectLayer?: (layer: Set<number>) => void) {
  let outerLayer = new Set<number>();
  while (edges.size > 1) {
    for (const [from, toBucket] of edges) {
      if (toBucket.size < 4) {
        outerLayer.add(from);
      }
    }
    collectLayer?.(outerLayer);
    for (const node of outerLayer) {
      removeNode(edges, node);
    }
    outerLayer = new Set();
  }
  const final = edges.keys().next().value;
  assert(final != undefined);
  collectLayer?.(new Set([final]));
}

function clone(graph: Graph) {
  return new Map(
    [...graph].map(([from, toBucket]) => [from, new Set([...toBucket])]),
  );
}

function part1(input: string) {
  const edges = parse(input);
  peel(edges);
  assert(edges.size === 1);
  return edges.keys().next().value ?? -1;
}

function restoreLayer(graph: Graph, layer: Set<number>): number[] {
  let result: number[] = [];
  let visited = new Set<number>();
  let head = layer.keys().next().value;
  assert(head != undefined);
  result.push(head);
  visited.add(head);
  while (visited.size !== layer.size) {
    let bucket: Set<number> = graph.get(head) ?? new Set();
    let possibleNext = [...bucket].filter(
      (node) => layer.has(node) && !visited.has(node),
    );
    let next = possibleNext[0];
    assert(next != undefined);
    result.push(next);
    visited.add(next);
    head = next;
  }
  return result;
}

function orientLayer(layer: number[], newFirst: number) {
  let newFirstIndex = layer.indexOf(newFirst);
  assert(newFirstIndex > -1);
  return layer.slice(newFirstIndex).concat(layer.slice(0, newFirstIndex));
}

function getRightCenter(layer: number[]) {
  if (layer.length === 1) {
    return layer[0];
  }
  let sideSize = (layer.length - 4) / 4 + 2;
  let topRightCornerIndex = (sideSize - 1) / 2;
  return layer[topRightCornerIndex * 2];
}

function doesFit(graph: Graph, layer: number[], prev: number[]) {
  const innerRight = getRightCenter(prev);
  const thisRight = getRightCenter(layer);
  return graph.get(innerRight)?.has(thisRight) ?? false;
}

function fillCoordinates(
  coords: Map<number, Vector2D>,
  layer: number[],
  layerIndex: number,
) {
  let head = new Vector2D(0, layerIndex);
  let direction: Direction = "right";
  for (const node of layer) {
    coords.set(node, head);
    head = Vector2D.add(head, getDirectionVector(direction));
    if (Math.abs(head.x) === Math.abs(head.y)) {
      direction = getNextDirection(direction);
    }
  }
}

function gauss(system: number[][]) {
  system.sort(
    (a, b) => a.findIndex((x) => x !== 0) - b.findIndex((x) => x !== 0),
  );
  for (let i = 0; i < system.length - 1; i++) {
    let src = system[i];
    for (let j = i + 1; j < system.length; j++) {
      let dst = system[j];
      let srcTerm = src[i];
      let dstTerm = dst[i];
      let srcCoeff = -dstTerm;
      let dstCoeff = srcTerm;
      for (let n = 0; n < dst.length; n++) {
        dst[n] = src[n] * srcCoeff + dst[n] * dstCoeff;
      }
    }
  }
  let terms: number[] = Array(system.length).fill(0);
  for (let i = system.length - 1; i >= 0; i--) {
    let total = system[i][system[i].length - 1];
    for (let j = i + 1; j < system[i].length - 1; j++) {
      total -= system[i][j] * terms[j];
    }
    terms[i] = total / system[i][i];
  }
  return terms;
}

interface AnchorEntry {
  id: number;
  coords: Vector2D;
}

interface Task {
  anchors: AnchorEntry[];
  unknown: number;
}

function getTask(): Task {
  const useTest =
    process.env.IS_TEST && process.env.IS_TEST.toLowerCase() !== "false";

  if (useTest) {
    return {
      anchors: [
        { id: 1, coords: new Vector2D(11, 20) },
        { id: 2, coords: new Vector2D(10, 22) },
        { id: 3, coords: new Vector2D(12, 20) },
      ],
      unknown: 7,
    };
  }

  return {
    anchors: [
      { id: 1, coords: new Vector2D(47, 30) },
      { id: 2, coords: new Vector2D(29, 59) },
      { id: 3, coords: new Vector2D(56, 35) },
    ],
    unknown: 2026,
  };
}

function part2(input: string) {
  const edges = parse(input);
  let layers: Array<Set<number>> = [];
  peel(clone(edges), (layer) => layers.push(layer));
  let restoredLayers = [...layers].map((layer) => restoreLayer(edges, layer));
  let orientedLayers: number[][] = [];
  for (let i = restoredLayers.length - 1; i >= 0; i--) {
    let currentLayer = restoredLayers[i];
    if (currentLayer.length === 1) {
      orientedLayers.push(currentLayer);
      continue;
    }
    const previous = orientedLayers[orientedLayers.length - 1];
    const previousTopNeighbours = edges.get(previous[0]) ?? new Set();
    const newTop = currentLayer.find((node) => previousTopNeighbours.has(node));
    assert(newTop != undefined);
    let orientA = orientLayer(currentLayer, newTop);
    let orientB = orientLayer([...currentLayer].reverse(), newTop);
    const canFitA = doesFit(edges, orientA, previous);
    const canFitB = doesFit(edges, orientB, previous);
    assert(canFitA || canFitB);
    assert(previous.length === 1 || !canFitA || !canFitB);
    if (canFitA) {
      orientedLayers.push(orientA);
    } else {
      orientedLayers.push(orientB);
    }
  }
  let coordinates = new Map<number, Vector2D>();
  for (let i = 0; i < orientedLayers.length; i++) {
    fillCoordinates(coordinates, orientedLayers[i], i);
  }

  const task = getTask();
  const target = coordinates.get(task.unknown);
  assert(target);

  let systemABX: number[][] = [];
  let systemCDY: number[][] = [];
  for (const anchor of task.anchors) {
    const node = coordinates.get(anchor.id);
    assert(node);
    systemABX.push([node.x, node.y, 1, anchor.coords.x]);
    systemCDY.push([node.x, node.y, 1, anchor.coords.y]);
  }

  const [a, b, x] = gauss(systemABX);
  const [c, d, y] = gauss(systemCDY);

  return `${a * target.x + b * target.y + x},${c * target.x + d * target.y + y}`;
}

export const D6Solver = createSolver(part1, part2);
