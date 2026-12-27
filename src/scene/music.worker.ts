import { compose, type Tune } from './music';

/** Works out the tune away from the screen, so nothing stutters. */
onmessage = (e: MessageEvent<Tune>) => {
  const tune = compose(e.data);
  postMessage(tune, { transfer: [tune.buffer] });
};
