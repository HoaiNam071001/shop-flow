const ID_DIGITS = 12;
let sequence = 0;

/** Ids that look like the real thing (uuid v7 shape) and sort in creation order. */
export function nextTestId(): string {
  sequence += 1;
  return `01912345-6789-7000-8000-${String(sequence).padStart(ID_DIGITS, '0')}`;
}
