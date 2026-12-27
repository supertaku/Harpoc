import { createContext } from 'react';

// Playground toys with somebody on them. The others stand still.
export const Taken = createContext<ReadonlySet<string>>(new Set());

// The seesaw's eight pictures, and how high its left end is in each, in picture pixels.
export const seesawFrameMs = 125;
export const seesawLift = [0, -3, -5, -3, 0, 3, 5, 3] as const;
export const seesawFrame = (now = Date.now()) => Math.floor(now / seesawFrameMs) % seesawLift.length;
