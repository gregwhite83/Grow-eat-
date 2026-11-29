/** Months from `from` to `to` inclusive, wrapping past December. */
export const range = (from: number, to: number): number[] => {
  const out: number[] = [];
  let m = from;
  for (;;) {
    out.push(m);
    if (m === to) return out;
    m = m === 12 ? 1 : m + 1;
  }
};
