import { cleanPlan } from '../model/clean';
import { allSemesters, summarise, type Plan } from '../model/model';

export interface Result extends ReturnType<typeof summarise> {
  /** All 1,000 balance paths, ready to draw. */
  paths: number[][];
  /** Anything the input check changed, in plain words. */
  notes: string[];
}

onmessage = (e: MessageEvent<{ id: number; plan: Plan }>) => {
  const { plan, notes } = cleanPlan(e.data.plan);
  const paths = allSemesters(plan);
  const result: Result = { ...summarise(paths), paths, notes };
  postMessage({ id: e.data.id, result });
};
