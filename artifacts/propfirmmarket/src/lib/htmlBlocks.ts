const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr',
]);

/** Character offsets just after each top-level element of a well-formed HTML fragment. */
function topLevelBlockEnds(html: string): number[] {
  const ends: number[] = [];
  const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tag.exec(html)) !== null) {
    const [, closing, rawName, selfClosing] = match;
    const name = rawName.toLowerCase();
    const end = match.index + match[0].length;
    if (closing) {
      depth = Math.max(0, depth - 1);
      if (depth === 0) ends.push(end);
    } else if (VOID_ELEMENTS.has(name) || selfClosing) {
      if (depth === 0) ends.push(end);
    } else {
      depth += 1;
    }
  }
  return ends;
}

/**
 * Splits sanitized HTML after the given numbers of top-level blocks (e.g. [2, 5] → after the
 * 2nd and the 5th). A cut is skipped when nothing would follow it, so the result has between
 * 1 and cuts.length + 1 segments; `cutAt[i]` tells which cut ended segment i.
 */
export function splitHtmlAfterBlocks(html: string, cuts: number[]): { segments: string[]; cutAt: number[] } {
  const ends = topLevelBlockEnds(html);
  const segments: string[] = [];
  const cutAt: number[] = [];
  let start = 0;
  for (const cut of cuts) {
    const end = ends[cut - 1];
    if (end === undefined || end <= start || html.slice(end).trim() === '') break;
    segments.push(html.slice(start, end));
    cutAt.push(cut);
    start = end;
  }
  segments.push(html.slice(start));
  return { segments, cutAt };
}
