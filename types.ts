
export interface FoundWord {
  word: string;
  start: [number, number];
  end: [number, number];
}

export type Grid = string[][];

export interface PuzzleSolution {
  grid: Grid;
  foundWords: FoundWord[];
}
