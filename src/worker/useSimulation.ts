import { useEffect, useRef, useState } from 'react';
import type { Plan } from '../model/model';
import type { Result } from './sim.worker';

/** Runs the plan in the background, so the page never freezes. */
export function useSimulation(plan: Plan): { result: Result | null; failed: boolean } {
  const worker = useRef<Worker | null>(null);
  const latest = useRef(0);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const w = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ id: number; result: Result }>) => {
      // Ignore answers to questions that have since changed.
      if (e.data.id === latest.current) setResult(e.data.result);
    };
    w.onerror = () => setFailed(true);
    worker.current = w;
    return () => w.terminate();
  }, []);

  useEffect(() => {
    worker.current?.postMessage({ id: ++latest.current, plan });
  }, [plan]);

  return { result, failed };
}
