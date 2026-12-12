export type Entrance = "left" | "right" | "bottom" | "top";
export type DistanceMap = Map<string, number>;

export interface Grid {
  width: number;
  height: number;

  cells: string[];
}

export interface Room {
  name: string;

  width: number;
  height: number;

  recursiveLayout: Grid;
  mundaneLayout: Grid;

  distancesByLevel: Map<number, DistanceMap>;
  entrancesByLevel: Map<number, Set<Entrance>>;
}

export type RoomMap = Map<string, Room>;

export type Edges = Map<number, Map<number, number>>;

export interface Graph {
  edges: Edges;
  entrances: Partial<Record<Entrance, number>>;
}

export interface NodeRegistry {
  lastId: number;
  nodes: Map<string, number>;
}
