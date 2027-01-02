export const T = {
  stitches: 2.0,
  stitchGap: 0.05,
  seamGap: 0.07,
  accent: 2.5,
  wordmark: 2.75,
  letterGap: 0.08,
  descriptor: 3.35,
} as const;

export const HOLD_MS = 4200;
export const REDUCED_HOLD_MS = 1100;
export const READY_CAP_MS = 1400; // never wait longer than this for the home page
export const FONT_WAIT_MS = 250;
export const IRIS_SECONDS = 1.05; // how long the O takes to open onto the home page