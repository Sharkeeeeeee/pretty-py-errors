/**
 * Splits a raw Pyright / mypy diagnostic message into indented lines made of
 * plain text and quoted code segments.
 *
 * Pyright nests its explanation with two spaces per level:
 *
 *   Argument of type "A" cannot be assigned to parameter "x" of type "B"
 *     "Literal['1']" is not assignable to "int"
 */

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string };

export interface MessageLine {
  depth: number;
  segments: Segment[];
}

const LITERAL = "Literal[";

/** Index just after the `]` that closes a `Literal[`, or -1. Brackets and quotes inside its strings are skipped. */
function endOfLiteral(line: string, from: number): number {
  let quote: string | undefined;
  for (let i = from; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = undefined;
    } else if (ch === "'" || ch === '"') quote = ch;
    else if (ch === "]") return i + 1;
  }
  return -1;
}

/**
 * Splits a line at its double-quoted parts. Checkers do not escape the quotes of
 * string literals inside them, as in `"Literal['say "hi"']"` or `"Literal["it's"]"`,
 * so a quote inside `Literal[...]` does not end the part.
 */
export function parseLine(line: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  // After one unclosed `Literal[` the rest is split at plain quotes, which keeps this linear.
  let literals = true;

  const closingQuote = (from: number): number => {
    for (let i = from; i < line.length; i++) {
      if (line[i] === '"') return i;
      if (literals && line.startsWith(LITERAL, i)) {
        const end = endOfLiteral(line, i + LITERAL.length);
        if (end === -1) literals = false;
        else i = end - 1;
      }
    }
    return -1;
  };

  let start = line.indexOf('"');
  while (start !== -1) {
    const end = closingQuote(start + 1);
    if (end === -1) break;
    if (end === start + 1) {
      // `""` quotes nothing; the second quote may open the next part.
      start = end;
      continue;
    }
    if (start > last) segments.push({ kind: "text", text: line.slice(last, start) });
    segments.push({ kind: "code", text: line.slice(start + 1, end) });
    last = end + 1;
    start = line.indexOf('"', last);
  }
  if (last < line.length) segments.push({ kind: "text", text: line.slice(last) });
  return segments;
}

export function parseMessage(message: string): MessageLine[] {
  return message
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const indent = line.length - line.trimStart().length;
      return { depth: Math.floor(indent / 2), segments: parseLine(line.trim()) };
    });
}

/** True when a quoted segment looks like a type or expression rather than a bare name. */
export function looksLikeType(code: string): boolean {
  return /[\[\]()|,:\->'.]/.test(code) || /^[A-Z]/.test(code) || isBuiltinType(code);
}

const BUILTIN_TYPES = new Set([
  "int", "str", "float", "bool", "bytes", "complex", "None", "object",
  "list", "dict", "set", "tuple", "frozenset", "type", "Any", "Never",
]);

function isBuiltinType(code: string): boolean {
  return BUILTIN_TYPES.has(code);
}
