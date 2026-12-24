import { useMemo, useState } from 'react';
import { EXAMPLE } from './model/example';
import { useSimulation } from './worker/useSimulation';

/* Stage 1 page: proves the model, worker and build work together.
   The look and the full set of questions come in stages 2 and 3. */
export function App() {
  const [firstAllow, setFirstAllow] = useState(4);
  const plan = useMemo(() => ({ ...EXAMPLE, firstAllow }), [firstAllow]);
  const { result, failed } = useSimulation(plan);

  return (
    <main>
      <h1>Semester Runway</h1>
      <p>Example student: ₦100,000 today, ₦15,000 a week, 16 weeks to go.</p>
      <label>
        When is the next allowance due?
        <select value={firstAllow} onChange={(e) => setFirstAllow(Number(e.target.value))}>
          {[1, 2, 3, 4].map((w) => (
            <option key={w} value={w}>In week {w}</option>
          ))}
        </select>
      </label>
      <p className="answer" role="status">
        {failed
          ? 'The simulation could not start. Please reload the page.'
          : result
            ? `The money runs out in about ${Math.round(result.risk * 100)} of 100 semesters.`
            : 'Working it out…'}
      </p>
      {result?.outWeek && <p>When it does, it is usually around week {result.outWeek}.</p>}
    </main>
  );
}
