import type { EngineResult } from './engine';

/** Runs the engine in a Web Worker so the UI never freezes while it thinks. */
let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, (r: EngineResult) => void>();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<EngineResult & { id: number }>) => {
      const resolve = pending.get(e.data.id);
      pending.delete(e.data.id);
      resolve?.({ move: e.data.move, score: e.data.score });
    };
  }
  return worker;
}

export function askEngine(fen: string, depth = 2, randomness = 0): Promise<EngineResult> {
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    getWorker().postMessage({ id, fen, depth, randomness });
  });
}
