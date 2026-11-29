import {createContext, useContext} from 'react';

export const StorefrontLayout = createContext('pink');
export const useClassicLayout = () => useContext(StorefrontLayout) === 'classic';
export const storefrontLayout = surfaces => surfaces?.layout === 'pink' ? 'pink' : 'classic';
