/** Words a line must never break inside: the brand's hyphen ("i-" / "Box") is a legal break point */
const UNBREAKABLE = /i-Box/g;

/**
 * `text` as runs, with each unbreakable word as its own `nowrap` run, so the renderer can keep it on
 * one line without touching the text itself (search and copy still see "i-Box").
 */
export function keepTogether(text: string): { text: string; nowrap: boolean }[] {
  const runs: { text: string; nowrap: boolean }[] = [];
  let last = 0;
  for (const match of text.matchAll(UNBREAKABLE)) {
    if (match.index > last) runs.push({ text: text.slice(last, match.index), nowrap: false });
    runs.push({ text: match[0], nowrap: true });
    last = match.index + match[0].length;
  }
  if (last < text.length || runs.length === 0) runs.push({ text: text.slice(last), nowrap: false });
  return runs;
}
