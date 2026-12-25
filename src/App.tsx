import { useEffect, useMemo, useState } from 'react';
import { moneyIn, MoneyContext } from './format';
import { NO_MOVES } from './model/choices';
import { load, save, type Saved } from './saved';
import { Numbers } from './screens/Numbers';
import { Results } from './screens/Results';
import { Semester } from './screens/Semester';
import { calmMotion } from './water';
import { useJob } from './worker/useJob';

type Screen = 'numbers' | 'semester' | 'results';

export function App() {
  const [saved, setSaved] = useState<Saved>(load);
  const [screen, setScreen] = useState<Screen>('numbers');
  const { details: d, code } = saved;
  const ask = useMemo(() => ({ d, m: NO_MOVES }), [d]);
  const { output: base, fresh, failed } = useJob('simulate', ask);
  const money = useMemo(() => moneyIn(code), [code]);

  useEffect(() => save(saved), [saved]);

  const go = (next: Screen) => {
    setScreen(next);
    scrollTo(0, 0);
  };

  if (failed) return <p className="oops" role="alert">The simulation could not start. Please reload the page.</p>;
  return (
    <MoneyContext value={money}>
      {screen === 'numbers' && (
        <Numbers saved={saved} setSaved={setSaved} onGo={() => go(calmMotion() ? 'results' : 'semester')} />
      )}
      {screen === 'semester' && base && fresh && <Semester result={base} onDone={() => go('results')} />}
      {screen === 'results' && base && fresh && (
        <Results d={d} base={base} onEdit={() => go('numbers')} onReplay={() => go('semester')} />
      )}
    </MoneyContext>
  );
}
