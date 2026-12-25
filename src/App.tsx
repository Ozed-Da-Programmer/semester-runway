import { useEffect, useMemo, useState } from 'react';
import { moneyIn, MoneyContext, coinOf } from './format';
import { NO_MOVES } from './model/choices';
import { exampleFor } from './model/currency';
import { Results } from './results/Results';
import { blank, example, forget, load, save, type Saved } from './saved';
import { loadSailor, saveSailor, type Sailor } from './scene/sailor';
import { Scene } from './scene/Scene';
import { calmMotion } from './scene/water';
import { Questions } from './steps/Questions';
import { Welcome } from './steps/Welcome';
import { Voyage } from './Voyage';
import { useJob } from './worker/useJob';

interface Place {
  screen: 'welcome' | 'ask' | 'sail' | 'results';
  at: number;
}
const HOME: Place = { screen: 'welcome', at: 0 };

/** Where the student is. The browser's own Back button works too. */
function usePlace(): [Place, (screen: Place['screen'], at?: number) => void] {
  const [place, setPlace] = useState(HOME);
  useEffect(() => {
    history.replaceState(HOME, '');
    const back = (e: PopStateEvent) => setPlace((e.state as Place | null) ?? HOME);
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, []);
  return [place, (screen, at = 0) => {
    history.pushState({ screen, at }, '');
    setPlace({ screen, at });
    scrollTo(0, 0);
  }];
}

export function App() {
  const [saved, setSaved] = useState<Saved>(load);
  const [sailor, setSailor] = useState<Sailor>(loadSailor);
  const [{ screen, at }, go] = usePlace();
  const { details: d, code } = saved;
  const { output: base, fresh, failed } = useJob('simulate', useMemo(() => ({ d, m: NO_MOVES }), [d]));
  const money = useMemo(() => moneyIn(code), [code]);
  useEffect(() => save(saved), [saved]);
  useEffect(() => saveSailor(sailor), [sailor]);

  const setSail = () => go(calmMotion() ? 'results' : 'sail');
  const update = (next: Saved) => setSaved(next.code === code ? next
    // A new currency needs a new guess at hourly pay. The student's own numbers stay.
    : { ...next, details: { ...next.details, pay: exampleFor(next.code)?.pay ?? 0 } });

  return (
    <MoneyContext value={money}>
      <Scene symbol={coinOf(code)} world={screen === 'welcome'} sailor={sailor}>
        {failed && <p className="oops" role="alert">The simulation could not start. Please reload the page.</p>}
        {screen === 'welcome' && (
          <Welcome code={code} sailor={sailor} onSailor={setSailor} onCurrency={(next) => update({ ...saved, code: next })} mine={saved.mine && d.plan.weekly > 0} onContinue={() => go('ask', 0)}
            onStart={() => { forget(); setSaved(blank(code)); go('ask', 0); }}
            onExample={() => { setSaved(example(code)); setSail(); }} />
        )}
        {screen === 'ask' && <Questions saved={saved} at={at} setAt={(n) => go('ask', n)} setSaved={update} onLeave={() => go('welcome')} onDone={setSail} />}
        {screen === 'sail' && base && fresh && <Voyage result={base} onDone={() => go('results')} />}
        {screen === 'results' && base && (
          <Results saved={saved} base={base} at={at} setAt={(n) => go('results', n)}
            setDetails={(part) => setSaved({ ...saved, details: { ...d, ...part } })}
            onEdit={() => go('ask', 0)} onReplay={() => go('sail')} />
        )}
      </Scene>
    </MoneyContext>
  );
}
