import { useView } from '../scene/Scene';

interface Props {
  mine: boolean;
  onStart: () => void;
  onContinue: () => void;
  onExample: () => void;
}

export function Welcome({ mine, onStart, onContinue, onExample }: Props) {
  useView({ sky: '#ffcb45', level: 0.24, sun: 0.04, mood: 'happy' });
  return (
    <main className="step welcome">
      <header className="bar"><p className="brand">Semester Runway</p></header>
      <div className="step-body">
        <h1>Will your money last the semester?</h1>
        <p className="say">You are the one in the boat. The sea is your money. Let's see if you stay afloat.</p>
        <div className="actions">
          {mine
            ? <><button className="primary" onClick={onContinue}>Continue with my numbers</button><button className="light" onClick={onStart}>Start over</button></>
            : <><button className="primary" onClick={onStart}>Start my semester</button><button className="light" onClick={onExample}>Watch an example</button></>}
        </div>
      </div>
      <p className="promise">No sign-up. Your numbers never leave this device.</p>
    </main>
  );
}
