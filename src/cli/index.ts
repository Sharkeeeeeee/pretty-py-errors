#!/usr/bin/env node
/**
 * pretty-py-errors CLI
 *
 *   pyright --outputjson | pretty-py-errors
 *   mypy . | pretty-py-errors --lang ja
 *   mypy -O json . | pretty-py-errors
 *   pretty-py-errors report.json
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { stripControlChars, toAnsi } from "../core/format";
import { resolveLocale } from "../core/i18n";
import { decodeReport, parseAny, type LocatedDiagnostic } from "../core/inputs";

const HELP = `pretty-py-errors — make Python type errors human-readable

Usage:
  pyright --outputjson | pretty-py-errors [options]
  pyright | pretty-py-errors [options]
  mypy . | pretty-py-errors [options]
  mypy -O json . | pretty-py-errors [options]
  pretty-py-errors <file>... [options]
  pretty-py-errors - [options]            (read standard input)

Options:
  --lang <code>       Language: en, zh-TW, zh-CN, ja, ko (default: from $LANG)
  --no-color          Disable colors (also honours NO_COLOR)
  --no-hint           Hide fix hints
  --fail-on-warning   Exit with code 1 when there are warnings, too
  --show-original     Also print the original, untranslated message
  --width <n>         Wrap long types at this width (default: 60)
  --inline-limit <n>  Show types longer than this on their own lines (default: 40)
  -v, --version       Show the version
  -h, --help          Show this help

Exit codes:
  0  No errors
  1  Errors found (or warnings, with --fail-on-warning)
  2  Invalid arguments, or input that is empty, unreadable or not checker output
`;

const SUPPORTED_LANGS = ["en", "zh-TW", "zh-CN", "ja", "ko"];

/** Matches `--name value` and `--name=value`; returns undefined when `arg` is some other option. */
function optionValue(arg: string, name: string, rest: string[]): { value: string | undefined } | undefined {
  if (arg === name) return { value: rest.shift() };
  if (arg.startsWith(name + "=")) return { value: arg.slice(name.length + 1) };
  return undefined;
}

function version(): string {
  // out/src/cli/index.js -> package.json at the package root.
  return (JSON.parse(readFileSync(join(__dirname, "..", "..", "..", "package.json"), "utf8")) as { version: string }).version;
}

function fail(message: string): number {
  process.stderr.write(`pretty-py-errors: ${message}\n`);
  return 2;
}

/**
 * Reads all of stdin. `readFileSync(0)` fails with EAGAIN when stdin is a
 * non-blocking pipe (e.g. `pyright | pretty-py-errors`), so read it as a stream.
 */
async function readStdin(): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
}

async function main(argv: string[]): Promise<number> {
  const args = [...argv];
  let lang: string | undefined;
  let color = !process.env.NO_COLOR && process.stdout.isTTY === true;
  let hint = true;
  let showOriginal = false;
  let failOnWarning = false;
  let width = 60;
  let inlineLimit = 40;
  const files: string[] = [];
  let opt: { value: string | undefined } | undefined;

  while (args.length) {
    const a = args.shift()!;
    if (a === "-h" || a === "--help") {
      process.stdout.write(HELP);
      return 0;
    } else if (a === "-v" || a === "--version") {
      process.stdout.write(`${version()}\n`);
      return 0;
    } else if ((opt = optionValue(a, "--lang", args))) {
      lang = opt.value;
      if (!lang || !SUPPORTED_LANGS.some((l) => l.toLowerCase() === lang!.toLowerCase())) {
        return fail(`--lang must be one of: ${SUPPORTED_LANGS.join(", ")}`);
      }
    } else if (a === "--no-color") color = false;
    else if (a === "--color") color = true;
    else if (a === "--no-hint") hint = false;
    else if (a === "--show-original") showOriginal = true;
    else if (a === "--fail-on-warning") failOnWarning = true;
    else if ((opt = optionValue(a, "--width", args))) {
      width = Number(opt.value);
      if (!opt.value || !Number.isInteger(width) || width < 20) return fail("--width must be an integer of at least 20");
    } else if ((opt = optionValue(a, "--inline-limit", args))) {
      inlineLimit = Number(opt.value);
      if (!opt.value || !Number.isInteger(inlineLimit) || inlineLimit < 1) return fail("--inline-limit must be a positive integer");
    } else if (a === "-" || !a.startsWith("-")) files.push(a);
    else {
      process.stderr.write(`Unknown option: ${a}\n\n${HELP}`);
      return 2;
    }
  }

  if (files.length === 0 && process.stdin.isTTY) {
    process.stdout.write(HELP);
    return 0;
  }

  const envLang = (process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG || "en").split(".")[0];
  const locale = resolveLocale(lang, envLang);

  // No file arguments means stdin; a lone `-` also means stdin.
  const diagnostics: LocatedDiagnostic[] = [];
  const unrecognized: string[] = [];
  for (const source of files.length ? files : ["-"]) {
    let text: string;
    try {
      text = decodeReport(source === "-" ? await readStdin() : readFileSync(source));
    } catch (err) {
      return fail(`cannot read ${source === "-" ? "stdin" : source}: ${(err as Error).message}`);
    }
    const parsed = parseAny(text);
    if (parsed === undefined) {
      // Not checker output we understand: pass it through, but do not report success
      // below, because the checker may have crashed before it checked anything.
      process.stdout.write(stripControlChars(text));
      const name = source === "-" ? "stdin" : source;
      unrecognized.push(text.trim() ? `${name} is not Pyright or mypy output` : `${name} is empty`);
    } else {
      diagnostics.push(...parsed);
    }
  }
  const incomplete = unrecognized.length > 0;
  if (incomplete) fail(`${unrecognized.join("; ")} (did the type checker fail to run?)`);
  if (diagnostics.length === 0) {
    if (incomplete) return 2;
    process.stdout.write((color ? "\u001b[32m✔\u001b[0m" : "✔") + " No problems found\n");
    return 0;
  }

  const blocks = diagnostics.map((d) =>
    toAnsi(d, {
      locale,
      color,
      width,
      inlineLimit,
      showHint: hint,
      showOriginal,
      location: d.file ? stripControlChars(`${d.file}${d.line ? ":" + d.line : ""}${d.column ? ":" + d.column : ""}`) : undefined,
    }),
  );
  process.stdout.write(blocks.join("\n\n") + "\n");
  const errors = diagnostics.filter((d) => d.severity === "error").length;
  process.stdout.write(`\n${errors} error(s), ${diagnostics.length - errors} other\n`);
  if (incomplete) return 2;
  return errors > 0 || (failOnWarning && diagnostics.some((d) => d.severity === "warning")) ? 1 : 0;
}

// Exit quietly when piped into `head` and the like.
process.stdout.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EPIPE") process.exit(process.exitCode ?? 0);
  throw err;
});

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    process.stderr.write(`pretty-py-errors: ${(err as Error).stack ?? err}\n`);
    process.exitCode = 2;
  },
);
