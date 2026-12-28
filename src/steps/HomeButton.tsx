import { createContext, useContext } from 'react';

/** Goes to the first screen, from anywhere. Nothing the student typed is lost. */
export const HomeContext = createContext<() => void>(() => {});

export function HomeButton() {
  const home = useContext(HomeContext);
  return (
    <button type="button" className="go-back" onClick={home} aria-label="Home" title="Home">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 11.500 12 4.500l8 7V19a1.500 1.500 0 0 1-1.500 1.500H14.500v-5.500h-5v5.500H5.500A1.500 1.500 0 0 1 4 19z" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinejoin="round" /></svg>
    </button>
  );
}
