import { compose } from './music';

/** Works out the tune away from the screen, so nothing stutters. */
onmessage = () => {
  const tune = compose();
  postMessage(tune, { transfer: [tune.buffer] });
};
