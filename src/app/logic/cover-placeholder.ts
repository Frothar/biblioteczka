/** Up to two initials of the significant words of a title, e.g. "Pan Tadeusz" -> "PT". */
export function initialsOf(title: string): string {
  const words = title
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 || /\p{Lu}/u.test(word));
  const letters = (words.length ? words : [title]).slice(0, 2).map((word) => word.charAt(0));
  return letters.join('').toLocaleUpperCase('pl') || '?';
}

/** Stable hue (0-359) derived from text, so a book always gets the same colour. */
export function hueOf(text: string): number {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) % 360;
  return hash;
}
