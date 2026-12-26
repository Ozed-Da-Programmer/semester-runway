import { buildPlan, compareFees, findPlans, NO_MOVES, type Details, type FeeOption, type Moves, type Search } from '../model/choices';
import { checkIn, type CheckIn } from '../model/checkin';
import { cleanPlan } from '../model/clean';
import { pickHundred } from '../model/hundred';
import { allSemesters, pickStory, storyIndex, summarise, tellStory, type Plan, type Story, type Summary } from '../model/model';

export interface Result extends Summary {
  /** The cleaned plan these answers belong to. */
  plan: Plan;
  /** One semester to play on screen. */
  story: Story;
  /** 100 semesters to draw, each starting with today's balance. */
  hundred: number[][];
  /** Anything the input check changed, in plain words. */
  notes: string[];
}

/** The questions the page can ask. All of them run here, off the main thread. */
export interface Jobs {
  simulate: { input: { d: Details; m: Moves }; output: Result };
  /** The semester shown first, sailed again with the student's plan. */
  replay: { input: { d: Details; m: Moves }; output: { plan: Plan; story: Story; hardBefore: boolean } };
  checkin: { input: { plan: Plan; done: number; balance: number }; output: CheckIn };
  fees: { input: { d: Details; m: Moves }; output: FeeOption[] };
  find: { input: { d: Details; onTime: boolean }; output: Search };
}

const jobs: { [K in keyof Jobs]: (input: Jobs[K]['input']) => Jobs[K]['output'] } = {
  simulate({ d, m }) {
    const { plan, notes } = cleanPlan(buildPlan(d, m));
    const paths = allSemesters(plan);
    const summary = summarise(paths);
    return {
      ...summary, plan, notes,
      story: pickStory(plan, paths, summary.outWeek),
      hundred: pickHundred(plan.start, paths, summary.risk),
    };
  },
  replay({ d, m }) {
    const before = allSemesters(cleanPlan(buildPlan(d, NO_MOVES)).plan), { outWeek } = summarise(before);
    const { plan } = cleanPlan(buildPlan(d, m));
    return { plan, story: tellStory(plan, storyIndex(before, outWeek)), hardBefore: outWeek !== null };
  },
  checkin: ({ plan, done, balance }) => checkIn(plan, done, balance),
  fees: ({ d, m }) => compareFees(d, m),
  find: ({ d, onTime }) => findPlans(d, onTime),
};

onmessage = (e: MessageEvent<{ id: number; job: keyof Jobs; input: never }>) => {
  postMessage({ id: e.data.id, output: jobs[e.data.job](e.data.input) });
};
