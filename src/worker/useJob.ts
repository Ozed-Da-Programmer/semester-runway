import { useEffect, useState } from 'react';
import type { Jobs } from './sim.worker';

const waiting = new Map<number, { done: (output: never) => void; failed: () => void }>();
let worker: Worker | null = null;
let lastId = 0;

function start(): Worker {
  const w = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = (e: MessageEvent<{ id: number; output: never }>) => {
    waiting.get(e.data.id)?.done(e.data.output);
    waiting.delete(e.data.id);
  };
  w.onerror = () => {
    waiting.forEach((x) => x.failed());
    waiting.clear();
  };
  return w;
}

/**
 * Asks the background worker a question and keeps the latest answer.
 * While a new answer is on its way, the old one stays on screen and fresh is false.
 */
export function useJob<K extends keyof Jobs>(job: K, input: Jobs[K]['input'] | null) {
  type Input = Jobs[K]['input'];
  type Output = Jobs[K]['output'];
  const [answer, setAnswer] = useState<{ input: Input; output: Output } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!input) return;
    let current = true;
    const id = ++lastId;
    waiting.set(id, {
      done: (output) => current && setAnswer({ input, output }),
      failed: () => current && setFailed(true),
    });
    worker ??= start();
    worker.postMessage({ id, job, input });
    return () => { current = false; };
  }, [job, input]);

  return { output: answer?.output ?? null, fresh: !!input && answer?.input === input, failed };
}
