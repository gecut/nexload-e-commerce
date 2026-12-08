import { toSearchKey, toSearchQuery } from "@nexload-sdk/persian/text";

export type HighlightPart = { match: boolean; text: string };

type Segment = { indices: number[]; keys: string };

// Each original character is keyed on its own: ZWNJ and spaces key to nothing, so «نقاب‌دار» matches «نقابدار».
function segmentsOf(chars: string[]): Segment[] {
  const segments: Segment[] = [];
  let keys = "";
  let indices: number[] = [];

  const flush = () => {
    if (keys) segments.push({ indices, keys });
    keys = "";
    indices = [];
  };

  chars.forEach((char, index) => {
    if (/\s/u.test(char)) {
      flush();

      return;
    }

    for (const keyChar of toSearchKey(char).replace(/\s/gu, "")) {
      keys += keyChar;
      // `keys` is indexed in UTF-16 units, so `indices` gets one entry per unit.
      for (let unit = 0; unit < keyChar.length; unit += 1) indices.push(index);
    }
  });
  flush();

  return segments;
}

export function highlightParts(title: string, query: string): HighlightPart[] {
  const tokens = toSearchQuery(query, { escape: false }).split(" ")
    .filter(Boolean);

  if (tokens.length === 0) return [{ match: false, text: title }];

  const chars = [...title];
  const marked = chars.map(() => false);

  for (const segment of segmentsOf(chars)) {
    for (const token of tokens) {
      const compact = token.replace(/\s/gu, "");
      let from = segment.keys.indexOf(compact);

      while (compact && from !== -1) {
        const first = segment.indices[from] ?? 0;
        const last = segment.indices[from + compact.length - 1] ?? first;

        for (let index = first; index <= last; index += 1) marked[index] = true;
        from = segment.keys.indexOf(compact, from + compact.length);
      }
    }
  }

  const parts: HighlightPart[] = [];

  chars.forEach((char, index) => {
    const match = marked[index] ?? false;
    const lastPart = parts.at(-1);

    if (lastPart?.match === match) lastPart.text += char;
    else parts.push({ match, text: char });
  });

  return parts.length > 0 ? parts : [{ match: false, text: title }];
}
