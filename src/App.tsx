import { useEffect, useMemo, useState } from 'react';
import { moneyIn, MoneyContext, coinOf } from './format';
import { feeTotal, NO_MOVES, type Moves } from './model/choices';
import { exampleFor } from './model/currency';
import { Results } from './results/Results';
import { blank, DONE, example, forget, load, save, type Saved } from './saved';
import { loadSailor, saveSailor, type Sailor } from './scene/sailor';
import { Scene } from './scene/Scene';
import { calmMotion } from './scene/water';
import { Questions } from './steps/Questions';
import { HomeContext } from './steps/HomeButton';
import { Welcome } from './steps/Welcome';
import { Following } from './Following';
import { loadTrip, saveTrip, startTrip, type Trip } from './trip';
import { Voyage } from './Voyage';
import { useJob } from './worker/useJob';

interface Place {
  screen: 'welcome' | 'ask' | 'sail' | 'again' | 'results' | 'follow';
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
    // A voyage plays once, so Back skips over it.
    const passing = place.screen === 'sail' || place.screen === 'again';
    history[passing ? 'replaceState' : 'pushState']({ screen, at }, '');
    setPlace({ screen, at });
    scrollTo(0, 0);
  }];
}

export function App() {
  const [saved, setSaved] = useState<Saved>(load);
  const [sailor, setSailor] = useState<Sailor>(loadSailor);
  const [moves, setMoves] = useState<Moves>(NO_MOVES);
  const [trip, setTrip] = useState<Trip | null>(loadTrip);
  const [place, go] = usePlace();
  // Back can lead to a plan that is no longer followed.
  const { screen, at } = place.screen === 'follow' && !trip ? HOME : place;
  const { details: d, code } = saved;
  const { output: base, fresh, failed } = useJob('simulate', useMemo(() => ({ d, m: NO_MOVES }), [d]));
  const again = useJob('replay', useMemo(() => (screen === 'again' ? { d, m: moves } : null), [screen, d, moves]));
  // A plan being followed keeps its own currency.
  const shown = trip && screen === 'follow' ? trip.code : code;
  const money = useMemo(() => moneyIn(shown), [shown]);
  useEffect(() => save(saved), [saved]);
  useEffect(() => saveTrip(trip), [trip]);
  useEffect(() => saveSailor(sailor), [sailor]);

  const setSail = () => { setMoves(NO_MOVES); go(calmMotion() ? 'results' : 'sail'); };
  const home = () => go('welcome');
  const ask = (n: number) => { setSaved((s) => ({ ...s, step: Math.max(s.step ?? 0, n) })); go('ask', n); };
  const mine = saved.mine && d.plan.weekly > 0;
  const update = (next: Saved) => setSaved(next.code === code ? next
    // A new currency needs a new guess at hourly pay. The student's own numbers stay.
    : { ...next, details: { ...next.details, pay: exampleFor(next.code)?.pay ?? 0 } });

  return (
    <MoneyContext value={money}>
    <HomeContext value={home}>
      <Scene symbol={coinOf(shown)} world={screen === 'welcome'} sailor={sailor}>
        {failed && <p className="oops" role="alert">The simulation could not start. Please reload the page.</p>}
        {screen === 'welcome' && (
          <Welcome code={code} sailor={sailor} onSailor={setSailor} onCurrency={(next) => update({ ...saved, code: next })} following={!!trip} onFollow={() => go('follow')} mine={mine} onContinue={() => go('ask', Math.min(saved.step ?? 0, DONE - 1))}
            finished={mine && saved.step === DONE} onResults={() => go('results')} onEdit={() => go('ask', 0)}
            onStart={() => { forget(); setSaved(blank(code)); go('ask', 0); }}
            onExample={() => { setSaved(example(code)); setSail(); }} />
        )}
        {screen === 'ask' && <Questions saved={saved} at={at} setAt={ask} setSaved={update} onLeave={home} onDone={() => { setSaved((s) => ({ ...s, step: DONE })); setSail(); }} />}
        {!failed && ((screen === 'sail' && !(base && fresh)) || (screen === 'again' && !(again.output && again.fresh)) || (screen === 'results' && !base)) && (
          <main className="waiting" role="status">Getting your boat ready…</main>
        )}
        {screen === 'sail' && base && fresh && <Voyage story={base.story} plan={base.plan} onDone={() => go('results')}
          which={base.story.runsOut ? '1 of 1,000 possible semesters. A hard one.' : '1 of 1,000 possible semesters. A typical one.'} />}
        {screen === 'again' && again.output && again.fresh && <Voyage story={again.output.story} plan={again.output.plan} onDone={() => go('results', d.fees.amount > 0 ? 3 : 2)}
          owed={moves.feeWay === 'loan' ? feeTotal(d, 'loan') : 0}
          which={again.output.hardBefore ? 'The same hard semester, now with your plan.' : 'The same semester, now with your plan.'} />}
        {screen === 'follow' && trip && <Following trip={trip} onChange={setTrip} onStop={() => { setTrip(null); go('welcome'); }} />}
        {screen === 'results' && base && (
          <Results saved={saved} base={base} moves={moves} setMoves={setMoves}
            onSailPlan={calmMotion() ? undefined : () => go('again')} onFollow={(plan, steps) => { setTrip(startTrip(code, plan, steps)); go('follow'); }} at={at} setAt={(n) => go('results', n)}
            setDetails={(part) => setSaved({ ...saved, details: { ...d, ...part } })}
            onBack={() => (saved.mine ? go('ask', DONE - 1) : home())} onEdit={() => go('ask', 0)} onReplay={() => go('sail')} />
        )}
      </Scene>
    </HomeContext>
    </MoneyContext>
  );
}
