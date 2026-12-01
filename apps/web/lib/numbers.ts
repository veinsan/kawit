// Splits text into plain parts and numbers, so the review workspace can mark every number
// in an AI summary and link it to the measured values it was checked against.
// Same pattern as apps/api/app/ai/numbers.py.
const NUMBER = /\d+(?:[.,]\d+)*/g;

export type Segment = { text: string; number: boolean };

export function splitNumbers(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(NUMBER)) {
    if (match.index > last) out.push({ text: text.slice(last, match.index), number: false });
    out.push({ text: match[0], number: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), number: false });
  return out;
}
