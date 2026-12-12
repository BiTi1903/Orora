import {createContext, useContext} from 'react';

export function heroSecondaryColor(styles = {}) {
  const shared = styles.pinkActions ?? styles.classicActions;
  const color = styles.btnSecondary?.color || shared?.color;
  return !color || /^#ff80a6$/i.test(color) ? "#9c2854" : color;
}

export const StorefrontLayout = createContext('pink');
export const useClassicLayout = () => useContext(StorefrontLayout) === 'classic';
export const storefrontLayout = surfaces => surfaces?.layout === 'pink' ? 'pink' : 'classic';
