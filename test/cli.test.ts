import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decodeReport } from "../src/core/inputs";

const root = join(__dirname, "..", "..");
const cli = join(root, "out", "src", "cli", "index.js");
const fixture = (name: string) => readFileSync(join(root, "test", "fixtures", name), "utf8");

interface Result {
  code: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the CLI, feeding stdin slowly in chunks the way a real `pyright | pretty-py-errors` pipe does. */
function run(args: string[], input?: string | Buffer, env: Record<string, string> = {}): Promise<Result> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cli, ...args], {
      env: { ...process.env, LANG: "en_US.UTF-8", LC_ALL: "", ...env },
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (code) => resolve({ code, stdout, stderr }));
    if (input === undefined) {
      child.stdin.end();
      return;
    }
    const bytes = Buffer.from(input as string);
    const chunks: Buffer[] = [];
    for (let at = 0; at < bytes.length; at += 201) chunks.push(bytes.subarray(at, at + 201));
    let i = 0;
    const next = () => {
      if (i < chunks.length) {
        child.stdin.write(chunks[i++]);
        setTimeout(next, 5);
      } else child.stdin.end();
    };
    next();
  });
}

test("reads a slow stdin pipe (pyright JSON) and exits 1 on errors", async () => {
  const r = await run(["--no-color"], fixture("pyright.json"));
  assert.equal(r.stderr, "");
  assert.equal(r.code, 1);
  assert.match(r.stdout, /Argument type mismatch/);
  assert.match(r.stdout, /10 error\(s\)/);
});

test("reads pyright text, mypy text and mypy JSON lines", async () => {
  for (const name of ["pyright.txt", "mypy.txt", "mypy.jsonl"]) {
    const r = await run(["--no-color"], fixture(name));
    assert.equal(r.code, 1, name);
    assert.match(r.stdout, /error\(s\)/, name);
  }
});

test("clean reports print a success line and exit 0", async () => {
  const clean = JSON.stringify({ version: "1", generalDiagnostics: [], summary: { errorCount: 0 } });
  const inputs = [
    clean,
    "0 errors, 0 warnings, 0 informations \n",
    "0 errors, 0 warnings, 0 notes\n", // basedpyright
    "Success: no issues found in 1 source file\n",
    "\n", // mypy -O json
    "\r\n",
  ];
  for (const input of inputs) {
    const r = await run(["--no-color"], input);
    assert.equal(r.code, 0, JSON.stringify(input));
    assert.equal(r.stdout, "✔ No problems found\n");
    assert.equal(r.stderr, "");
  }
});

test("unrecognised input is passed through and exits 2", async () => {
  const r = await run(["--no-color"], "hello world\n");
  assert.equal(r.code, 2);
  assert.equal(r.stdout, "hello world\n");
  assert.match(r.stderr, /stdin is not Pyright or mypy output/);
});

test("a checker that failed to run is not reported as success", async () => {
  // `pyright --outputjson missing.py` writes only to stderr.
  const empty = await run(["--no-color"], "");
  assert.equal(empty.code, 2);
  assert.equal(empty.stdout, "");
  assert.match(empty.stderr, /stdin is empty/);

  // `mypy missing.py` prints the reason to stderr and only this line to stdout.
  const summary = "Found 1 error in 1 file (errors prevented further checking)\n";
  const mypy = await run(["--no-color"], summary);
  assert.equal(mypy.code, 2);
  assert.equal(mypy.stdout, summary);
});

/** The same text as PowerShell and other Windows tools may save it, with a byte order mark. */
function withByteOrderMark(text: string): Record<string, Buffer> {
  const utf16le = Buffer.from("\ufeff" + text, "utf16le");
  return {
    "utf-8": Buffer.from("\ufeff" + text, "utf8"),
    "utf-16le": utf16le,
    "utf-16be": Buffer.from(utf16le).swap16(),
  };
}

test("decodeReport reads every encoding with a byte order mark, and plain UTF-8", () => {
  for (const name of ["pyright.json", "pyright.txt", "mypy.txt", "mypy.jsonl"]) {
    const text = fixture(name).replaceAll("sample.py", "範例.py");
    assert.match(text, /範例\.py/, name);
    assert.equal(decodeReport(Buffer.from(text, "utf8")), text, name);
    for (const [encoding, bytes] of Object.entries(withByteOrderMark(text))) {
      assert.equal(decodeReport(bytes), text, `${encoding}: ${name}`);
    }
  }
  assert.equal(decodeReport(Buffer.alloc(0)), "");
});

test("the CLI reads files and stdin with a byte order mark (PowerShell redirection)", async () => {
  const text = JSON.stringify({
    generalDiagnostics: [{ file: "範例.py", severity: "error", message: 'Import "os" is not accessed' }],
  });
  const dir = mkdtempSync(join(tmpdir(), "pretty-py-errors-"));
  try {
    const expected = await run(["--no-color"], text);
    assert.equal(expected.code, 1);
    assert.match(expected.stdout, /範例\.py/);
    await Promise.all(
      Object.entries(withByteOrderMark(text)).map(async ([encoding, bytes]) => {
        const file = join(dir, `${encoding}.json`);
        writeFileSync(file, bytes);
        assert.deepEqual(await run(["--no-color", file]), expected, `${encoding} file`);
        assert.deepEqual(await run(["--no-color"], bytes), expected, `${encoding} stdin`);
      }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("language comes from --lang or $LANG", async () => {
  const fromFlag = await run(["--no-color", "--lang", "ko"], fixture("pyright.json"));
  assert.match(fromFlag.stdout, /인수 형식 불일치/);
  const fromEnv = await run(["--no-color"], fixture("pyright.json"), { LANG: "ja_JP.UTF-8" });
  assert.match(fromEnv.stdout, /引数の型が一致しません/);
});

test("bad arguments fail with exit code 2 and a clear message", async () => {
  assert.equal((await run(["--lang"])).code, 2);
  assert.equal((await run(["--lang", "fr"])).code, 2);
  assert.equal((await run(["--width", "abc"])).code, 2);
  const missing = await run(["does-not-exist.json"]);
  assert.equal(missing.code, 2);
  assert.match(missing.stderr, /cannot read does-not-exist\.json/);
  assert.doesNotMatch(missing.stderr, /at readFileSync/);
});

test("reads a report from a file argument", async () => {
  const r = await run(["--no-color", join(root, "test", "fixtures", "demo.json")]);
  assert.equal(r.code, 1);
  assert.match(r.stdout, /is invariant/);
});

test("--show-original prints the untranslated message below the translation", async () => {
  const plain = await run(["--no-color", "--lang", "ja"], fixture("pyright.json"));
  assert.doesNotMatch(plain.stdout, /original:/);
  const r = await run(["--no-color", "--lang", "ja", "--show-original"], fixture("pyright.json"));
  assert.equal(r.code, 1);
  assert.match(r.stdout, /original:\n\s+Argument of type /);
  assert.match(r.stdout, /引数の型が一致しません/);
});

test("--version prints the package version", async () => {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string };
  for (const flag of ["--version", "-v"]) {
    const r = await run([flag]);
    assert.equal(r.code, 0);
    assert.equal(r.stdout, `${version}\n`);
  }
});

test("--lang and --width also accept the --name=value form", async () => {
  const r = await run(["--no-color", "--lang=ko", "--width=30"], fixture("pyright.json"));
  assert.equal(r.code, 1);
  assert.match(r.stdout, /인수 형식 불일치/);
  assert.equal((await run(["--width="])).code, 2);
  assert.equal((await run(["--width=5"])).code, 2);
});

test("several files are merged into one report and `-` reads stdin", async () => {
  const one = join(root, "test", "fixtures", "pyright.json");
  const two = await run(["--no-color", one, one]);
  assert.equal(two.code, 1);
  assert.match(two.stdout, /20 error\(s\)/);

  const fromStdin = await run(["--no-color", "-"], fixture("pyright.json"));
  assert.equal(fromStdin.code, 1);
  assert.match(fromStdin.stdout, /10 error\(s\)/);

  const mixed = await run(["--no-color", join(root, "test", "fixtures", "mypy.txt"), one]);
  assert.equal(mixed.code, 1);
  assert.match(mixed.stdout, /Argument type mismatch/);
});

test("a file that is not checker output is passed through next to a real report", async () => {
  const report = join(root, "test", "fixtures", "pyright.json");
  for (const files of [["-", report], [report, "-"]]) {
    const r = await run(["--no-color", ...files], "hello world\n");
    assert.equal(r.code, 2);
    assert.match(r.stdout, /^hello world\n/);
    assert.match(r.stdout, /10 error\(s\)/);
    assert.match(r.stderr, /stdin is not Pyright or mypy output/);
  }

  // A clean report does not hide the unreadable one either.
  const clean = await run(["--no-color", "-", join(root, "package.json")], "Success: no issues found in 1 source file\n");
  assert.equal(clean.code, 2);
  assert.doesNotMatch(clean.stdout, /No problems found/);
});

test("--inline-limit controls when long types move to their own lines", async () => {
  const input = JSON.stringify({
    generalDiagnostics: [
      { file: "a.py", severity: "error", rule: "reportAssignmentType", range: { start: { line: 0, character: 0 } }, message: 'Type "dict[str, int]" is not assignable to declared type "list[str]"' },
    ],
  });
  const inline = await run(["--no-color"], input);
  assert.match(inline.stdout, /"dict\[str, int\]"/);
  const split = await run(["--no-color", "--inline-limit", "5"], input);
  assert.doesNotMatch(split.stdout, /"dict\[str, int\]"/);
  assert.match(split.stdout, /│ dict\[str, int\]/);
  assert.equal((await run(["--inline-limit=0"])).code, 2);
  assert.equal((await run(["--inline-limit", "x"])).code, 2);
});

test("--fail-on-warning turns warnings into exit code 1", async () => {
  const input = JSON.stringify({
    generalDiagnostics: [
      { file: "a.py", severity: "warning", rule: "reportUnusedImport", range: { start: { line: 0, character: 0 } }, message: 'Import "os" is not accessed' },
    ],
  });
  assert.equal((await run(["--no-color"], input)).code, 0);
  assert.equal((await run(["--no-color", "--fail-on-warning"], input)).code, 1);
  assert.equal((await run(["--no-color", "--fail-on-warning"], "Success: no issues found in 1 source file\n")).code, 0);
});
