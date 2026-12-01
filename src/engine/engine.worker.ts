import { findBestMove } from './engine';

export interface EngineRequest {
  id: number;
  fen: string;
  depth: number;
  randomness: number;
}

self.onmessage = (e: MessageEvent<EngineRequest>) => {
  const { id, fen, depth, randomness } = e.data;
  const result = findBestMove(fen, depth, randomness);
  self.postMessage({ id, ...result });
};
