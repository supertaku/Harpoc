import { createContext } from 'react';
import type { Seats } from './activities';

// Who sits where in the place on screen. The characters fill it in; the seesaw and other toys watch it.
export const Taken = createContext<Seats>(new Map());
