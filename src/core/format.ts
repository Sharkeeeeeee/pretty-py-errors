import { looksLikeType, parseMessage, type MessageLine, type Segment } from "./parse";
import { prettyType } from "./prettyType";
import { translateMessage, type Locale } from "./i18n";
import { ruleDocsUrl, ruleHint, ruleTitle, type Checker } from "./rules";

export interface DiagnosticInput {
  message: string;
  checker: Checker;
  rule?: string;
  severity?: "error" | "warning" | "information" | "hint";
}

export interface FormatOptions {
  locale?: Locale;
  /** Types longer than this are put on their own lines. */
  inlineLimit?: number;
  /** Target width for multi-line types. */
  width?: number;
  showHint?: boolean;
  showOriginal?: boolean;
}

export interface FormattedDiagnostic {
  title: string;
  rule?: string;
  docsUrl?: string;
  hint?: string;
  lines: MessageLine[];
  original: string;
}

/** Strips a trailing mypy `  [code]` or Pyright ` (rule)` that may still be in the text. */
export function splitRule(message: string): { message: string; rule?: string } {
  // Implemented without a backtracking regex over the whole message, which was
  // quadratic on long runs of whitespace (ReDoS).
  const text = message.trimEnd();
  const close = text.at(-1);
  const open = close === "]" ? "[" : close === ")" ? "(" : undefined;
  if (!open) return { message };
  const start = text.lastIndexOf(open);
  if (start <= 0 || !/\s/.test(text[start - 1])) return { message };
  const rule = text.slice(start + 1, -1);
  const valid = open === "[" ? /^[a-z][a-z-]*$/.test(rule) : /^report[A-Za-z]+$/.test(rule);
  if (!valid) return { message };
  return { message: text.slice(0, start).trimEnd(), rule };
}

/**
 * Removes terminal control characters (ESC, BEL, C1 controls, ...) so that
 * checker output cannot inject escape sequences into the user's terminal.
 * Newlines and tabs are kept.
 */
export function stripControlChars(text: string): string {
  return text.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, "");
}

export function analyze(input: DiagnosticInput, options: FormatOptions = {}): FormattedDiagnostic {
  const locale = options.locale ?? "en";
  const split = splitRule(stripControlChars(input.message).trimEnd());
  const rule = input.rule !== undefined ? stripControlChars(input.rule) : split.rule;
  const translated = translateMessage(split.message, locale);
  return {
    title: ruleTitle(rule, locale),
    rule,
    docsUrl: ruleDocsUrl(rule, input.checker),
    hint: options.showHint === false ? undefined : ruleHint(rule, locale, split.message),
    lines: parseMessage(translated),
    original: split.message,
  };
}

/**
 * Types longer than `inlineLimit` go on their own lines. When a whole line is
 * very long, medium-sized types are moved out too so the sentence stays readable.
 */
export function blockLimit(line: MessageLine, inlineLimit: number): number {
  const length = line.segments.reduce((n, s) => n + s.text.length + (s.kind === "code" ? 2 : 0), 0);
  return length > 110 ? Math.min(inlineLimit, 24) : inlineLimit;
}

// ---------------------------------------------------------------- markdown

function longestBacktickRun(text: string): number {
  return Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
}

/** Wraps text in a code span that its own backticks cannot close. */
function inlineCode(text: string): string {
  const ticks = "`".repeat(longestBacktickRun(text) + 1);
  const pad = text.startsWith("`") || text.endsWith("`") ? " " : "";
  return `${ticks}${pad}${text}${pad}${ticks}`;
}

/** Fenced code block whose fence is longer than any backtick run inside it. */
function codeBlock(text: string, lang: string): string {
  const fence = "`".repeat(Math.max(3, longestBacktickRun(text) + 1));
  return `${fence}${lang}\n${text}\n${fence}`;
}

function escapeMarkdown(text: string): string {
  return text.replace(/([\\`*_{}\[\]<>#|~])/g, "\\$1");
}

function renderSegmentsMarkdown(segments: Segment[], inlineLimit: number, width: number): string[] {
  // Returns paragraphs: plain markdown text, or fenced code blocks for long types.
  const out: string[] = [];
  let current = "";
  for (const seg of segments) {
    if (seg.kind === "text") {
      current += escapeMarkdown(seg.text);
    } else if (seg.text.length > inlineLimit && looksLikeType(seg.text)) {
      if (current.trim()) out.push(current.trim());
      current = "";
      out.push(codeBlock(prettyType(seg.text, width), "python"));
    } else {
      current += inlineCode(seg.text);
    }
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

const NBSP = " ";

export function toMarkdown(input: DiagnosticInput, options: FormatOptions = {}): string {
  const inlineLimit = options.inlineLimit ?? 40;
  const width = options.width ?? 60;
  const d = analyze(input, options);
  const icon = input.severity === "warning" ? "🟡" : input.severity === "information" || input.severity === "hint" ? "🔵" : "🔴";

  let header = `${icon} **${escapeMarkdown(d.title)}**`;
  if (d.rule) header += d.docsUrl ? ` · [${inlineCode(d.rule)}](${d.docsUrl})` : ` · ${inlineCode(d.rule)}`;
  const parts: string[] = [header];

  d.lines.forEach((line) => {
    const paragraphs = renderSegmentsMarkdown(line.segments, blockLimit(line, inlineLimit), width);
    const prefix = line.depth === 0 ? "" : NBSP.repeat((line.depth - 1) * 4) + "└─" + NBSP;
    paragraphs.forEach((p, idx) => {
      parts.push(idx === 0 && !p.startsWith("```") ? prefix + p : p);
    });
  });

  if (d.hint) parts.push(`💡 ${d.hint}`);
  if (options.showOriginal) parts.push(codeBlock(d.original, "text"));
  return parts.join("\n\n");
}

// -------------------------------------------------------------------- ANSI

const ESC = "\u001b[";
const c = {
  reset: ESC + "0m",
  bold: ESC + "1m",
  dim: ESC + "2m",
  red: ESC + "31m",
  green: ESC + "32m",
  yellow: ESC + "33m",
  blue: ESC + "34m",
  magenta: ESC + "35m",
  cyan: ESC + "36m",
  gray: ESC + "90m",
};

const KEYWORDS = new Set(["None", "True", "False", "Literal", "Callable", "TypedDict", "Protocol", "type", "Never", "Any"]);

/** Very small Python type highlighter for the terminal. */
export function highlightType(text: string, color = true): string {
  if (!color) return text;
  return text.replace(
    /('(?:\\.|[^'\\])*'?|"(?:\\.|[^"\\])*"?)|(\b\d+\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|([\[\](){}|,]|->)/g,
    (m, str, num, ident, punct) => {
      if (str) return c.green + str + c.reset;
      if (num) return c.yellow + num + c.reset;
      if (ident) {
        if (KEYWORDS.has(ident)) return c.magenta + ident + c.reset;
        if (/^[A-Z]/.test(ident)) return c.cyan + ident + c.reset;
        return c.blue + ident + c.reset;
      }
      if (punct) return c.gray + punct + c.reset;
      return m;
    },
  );
}

const isWide = (cp: number) =>
  (cp >= 0x1100 && cp <= 0x115f) || (cp >= 0x2e80 && cp <= 0xa4cf) || (cp >= 0xac00 && cp <= 0xd7a3) ||
  (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xfe30 && cp <= 0xfe4f) || (cp >= 0xff00 && cp <= 0xff60) ||
  (cp >= 0xffe0 && cp <= 0xffe6) || (cp >= 0x1f300 && cp <= 0x1f64f) || (cp >= 0x1f900 && cp <= 0x1f9ff) ||
  (cp >= 0x20000 && cp <= 0x3fffd);

/** Display width in terminal columns (CJK characters and emoji count as two). */
export function displayWidth(text: string): number {
  let n = 0;
  for (const ch of text) n += isWide(ch.codePointAt(0)!) ? 2 : 1;
  return n;
}

/** Stands in for a space inside a `code span` so that wrapping cannot split the span. */
const SPAN_SPACE = "\ue000";

/**
 * Wraps prose to a column width, breaking at spaces or between CJK characters.
 * Text inside backticks is never split, so the highlighting of `code spans`
 * keeps working on every wrapped line.
 */
export function wrapText(text: string, max: number): string[] {
  const protectedText = text.replace(/`[^`\n]*`/g, (span) => span.replace(/\s/g, SPAN_SPACE));
  const tokens =
    protectedText.match(
      /[\u2e80-\ua4cf\uff00-\uff60\u{20000}-\u{3fffd}]|[^\s\u2e80-\ua4cf\uff00-\uff60\u{20000}-\u{3fffd}]+|\s+/gu,
    ) ?? [];
  const lines: string[] = [];
  let line = "";
  for (const tok of tokens) {
    if (/^\s+$/.test(tok)) {
      if (line) line += " ";
      continue;
    }
    if (line && displayWidth(line + tok) > max && !/^[，。：；、）！？」]/.test(tok)) {
      lines.push(line.trimEnd());
      line = "";
    }
    line += tok;
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines.map((l) => l.replaceAll(SPAN_SPACE, " "));
}

export interface AnsiOptions extends FormatOptions {
  color?: boolean;
  location?: string;
}

export function toAnsi(input: DiagnosticInput, options: AnsiOptions = {}): string {
  const color = options.color ?? true;
  const paint = (code: string, text: string) => (color ? code + text + c.reset : text);
  const inlineLimit = options.inlineLimit ?? 40;
  const width = options.width ?? 60;
  const d = analyze(input, options);

  const sevColor = input.severity === "warning" ? c.yellow : input.severity === "error" || !input.severity ? c.red : c.blue;
  const sevLabel = input.severity ?? "error";
  const out: string[] = [];
  let header = paint(c.bold + sevColor, `● ${sevLabel}`) + " " + paint(c.bold, d.title);
  if (d.rule) header += " " + paint(c.dim, `[${d.rule}]`);
  if (options.location) header += "  " + paint(c.dim + c.gray, options.location);
  out.push(header);

  for (const line of d.lines) {
    const gutter = "  " + (line.depth === 0 ? "" : "    ".repeat(line.depth - 1) + paint(c.gray, "└─ "));
    const textCol = line.depth === 0 ? 2 : 2 + (line.depth - 1) * 4 + 3;
    const contIndent = " ".repeat(textCol);
    const blockIndent = " ".repeat(textCol + 2);
    let current = "";
    const flush = (first: boolean) => {
      if (current.trim()) out.push((first ? gutter : contIndent) + current.trim());
      current = "";
    };
    let first = true;
    const limit = blockLimit(line, inlineLimit);
    for (const seg of line.segments) {
      if (seg.kind === "text") {
        current += seg.text;
      } else if (seg.text.length > limit && looksLikeType(seg.text)) {
        if (current.trim()) {
          flush(first);
          first = false;
        }
        const block = prettyType(seg.text, width)
          .split("\n")
          .map((l) => blockIndent + paint(c.gray, "│ ") + highlightType(l, color));
        if (first) {
          if (gutter.trim()) out.push(gutter.trimEnd());
          first = false;
        }
        out.push(...block);
      } else {
        current += color ? highlightType(seg.text) : `"${seg.text}"`;
      }
    }
    flush(first);
  }

  if (d.hint) {
    const code = (l: string) => (color ? l.replace(/`([^`]+)`/g, (_, t) => c.reset + c.cyan + t + c.reset + c.dim) : l);
    wrapText(d.hint, 76).forEach((l, i) =>
      out.push((i === 0 ? "  " + paint(c.yellow, "💡 ") : "     ") + paint(c.dim, code(l))),
    );
  }
  if (d.docsUrl) out.push("  " + paint(c.dim, "📖 " + d.docsUrl));
  if (options.showOriginal) {
    out.push("  " + paint(c.dim, "original:"));
    for (const l of d.original.split("\n")) out.push("    " + paint(c.dim + c.gray, l));
  }
  return out.join("\n");
}
