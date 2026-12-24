import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseMessage, parseLine } from "../src/core/parse";
import { prettyType } from "../src/core/prettyType";
import { translateMessage, resolveLocale, LOCALES } from "../src/core/i18n";
import { ruleHint, ruleTitle } from "../src/core/rules";
import { toMarkdown, toAnsi, splitRule, wrapText, displayWidth } from "../src/core/format";
import { parseAny, parseMypy, parsePyrightJson, parsePyrightText } from "../src/core/inputs";
import { ruleDocsUrl } from "../src/core/rules";

const fixtures = join(__dirname, "..", "..", "test", "fixtures");
const read = (name: string) => readFileSync(join(fixtures, name), "utf8");

test("parseLine splits quoted code", () => {
  assert.deepEqual(parseLine('"a" is not assignable to "int"'), [
    { kind: "code", text: "a" },
    { kind: "text", text: " is not assignable to " },
    { kind: "code", text: "int" },
  ]);
});

test("parseLine keeps string literals with quotes inside Literal[...] together", () => {
  // Real Pyright and mypy output: the inner quotes are not escaped.
  const types = [
    `Literal['say "hi"', 'it\\'s']`,
    `Literal['say "hi"', "it's"]`,
    `Literal['both \\' and "']`,
    `Literal['end\\\\']`,
    `Literal['a "] b']`,
    `Literal[b"x\\"y", b"z'"]`,
    `dict[str, list[Literal["it's a long one", 'another "long" one']]] | None`,
  ];
  for (const type of types) {
    assert.deepEqual(parseLine(`Type "${type}" is not assignable to type "int"`), [
      { kind: "text", text: "Type " },
      { kind: "code", text: type },
      { kind: "text", text: " is not assignable to type " },
      { kind: "code", text: "int" },
    ]);
  }
});

test("parseLine falls back to plain quotes when a Literal is not closed", () => {
  const code = (line: string) => parseLine(line).filter((s) => s.kind === "code").map((s) => s.text);
  assert.deepEqual(code('"[" was not closed, expected "]"'), ["[", "]"]);
  assert.deepEqual(code('"Literal[" and "int"'), ["Literal[", "int"]);
  assert.deepEqual(code('Empty "" then "a"'), [" then "]);
  assert.deepEqual(code('No closing "quote'), []);
});

test("parseLine is linear on many unclosed literals", () => {
  const start = Date.now();
  parseLine('"' + "Literal[".repeat(200_000));
  parseLine('"Literal[" '.repeat(100_000));
  assert.ok(Date.now() - start < 1000);
});

test("messages with quotes inside a literal are translated and rendered whole", () => {
  const type = `Literal['say "hi"', "it's"]`;
  const message = `Type "${type}" is not assignable to declared type "int"`;
  assert.equal(translateMessage(message, "zh-TW"), `型別 "${type}" 無法指派給宣告的型別 "int"`);
  assert.equal(translateMessage(`Brand new "${type}"`, "zh-TW"), `Brand new "${type}"`);
  assert.ok(toMarkdown({ checker: "pyright", message }).includes(`Type \`${type}\` is not`));
});

test("parseMessage keeps pyright nesting depth", () => {
  const lines = parseMessage('Top "A"\n  Middle "B"\n    Deep "C"');
  assert.deepEqual(lines.map((l) => l.depth), [0, 1, 2]);
});

test("prettyType leaves short types alone", () => {
  assert.equal(prettyType("dict[str, int]"), "dict[str, int]");
});

test("prettyType breaks long nested types", () => {
  const out = prettyType("dict[str, list[tuple[Literal[1], Literal[2]]]] | dict[str, list[tuple[int, str]]] | None", 40);
  assert.ok(out.includes("\n"), out);
  for (const line of out.split("\n")) assert.ok(line.length <= 48, `too long: ${line}`);
  // Round-trips back to the same type once whitespace and trailing commas are removed.
  const squash = (s: string) => s.replace(/,\s*([\])])/g, "$1").replace(/\s+/g, "");
  assert.equal(squash(out), squash("dict[str, list[tuple[Literal[1], Literal[2]]]] | dict[str, list[tuple[int, str]]] | None"));
});

test("prettyType survives unbalanced input", () => {
  const weird = "list[" + "x".repeat(80);
  assert.equal(prettyType(weird), weird);
});

test("zh-TW translation of a nested pyright message", () => {
  const msg = 'Argument of type "Literal[\'x\']" cannot be assigned to parameter "m" of type "Mode" in function "op"\n  Type "Literal[\'x\']" is not assignable to type "Mode"';
  const out = translateMessage(msg, "zh-TW");
  assert.equal(
    out,
    '型別為 "Literal[\'x\']" 的引數，無法指派給函式 "op" 的參數 "m"（型別 "Mode"）\n  型別 "Literal[\'x\']" 無法指派給型別 "Mode"',
  );
});

test("unknown lines are left untouched", () => {
  assert.equal(translateMessage("Something brand new", "zh-TW"), "Something brand new");
});

test("resolveLocale", () => {
  assert.equal(resolveLocale("auto", "zh-tw"), "zh-TW");
  assert.equal(resolveLocale("auto", "zh-Hant-TW"), "zh-TW");
  assert.equal(resolveLocale("auto", "zh-HK"), "zh-TW");
  assert.equal(resolveLocale("auto", "zh-cn"), "zh-CN");
  assert.equal(resolveLocale("auto", "zh_CN"), "zh-CN");
  assert.equal(resolveLocale("auto", "zh-Hans"), "zh-CN");
  assert.equal(resolveLocale("auto", "ja"), "ja");
  assert.equal(resolveLocale("auto", "ja-JP"), "ja");
  assert.equal(resolveLocale("auto", "ko"), "ko");
  assert.equal(resolveLocale("auto", "ko_KR"), "ko");
  assert.equal(resolveLocale("auto", "en-US"), "en");
  assert.equal(resolveLocale("auto", "fr"), "en");
  assert.equal(resolveLocale("zh-TW", "en"), "zh-TW");
  assert.equal(resolveLocale("ko", "ja"), "ko");
});

test("zh-CN, ja and ko translations keep quoted code", () => {
  const msg = '"Literal[2]" is not assignable to "str"';
  assert.equal(translateMessage(msg, "zh-CN"), '"Literal[2]" 无法赋给 "str"');
  assert.equal(translateMessage(msg, "ja"), '"Literal[2]" を "str" に割り当てることはできません');
  assert.equal(translateMessage(msg, "ko"), '"Literal[2]"을(를) "str"에 할당할 수 없습니다');
});

test("every locale has its own rule titles", () => {
  const titles = LOCALES.map((l) => ruleTitle("reportArgumentType", l));
  assert.equal(new Set(titles).size, LOCALES.length);
  assert.equal(ruleTitle("not-a-rule", "ja"), "型エラー");
});

test("common Pyright and mypy rules have a title and a hint in every locale", () => {
  const rules = [
    "reportOperatorIssue", "reportInvalidTypeForm", "reportUnusedCoroutine", "reportNoOverloadImplementation", "reportUnhashable",
    "no-untyped-def", "call-overload", "valid-type", "type-arg", "unused-ignore", "no-any-return", "unreachable",
  ];
  for (const rule of rules) {
    for (const locale of LOCALES) {
      assert.notEqual(ruleTitle(rule, locale), ruleTitle("not-a-rule", locale), `${rule} (${locale}) has no title`);
      assert.ok(ruleHint(rule, locale), `${rule} (${locale}) has no hint`);
    }
  }
});

test("splitRule handles both checkers", () => {
  assert.deepEqual(splitRule('Name "x" is not defined  [name-defined]'), { message: 'Name "x" is not defined', rule: "name-defined" });
  assert.deepEqual(splitRule('"x" is not defined (reportUndefinedVariable)'), { message: '"x" is not defined', rule: "reportUndefinedVariable" });
});

test("docs links", () => {
  assert.equal(ruleDocsUrl("reportArgumentType", "pyright"), "https://microsoft.github.io/pyright/#/configuration?id=reportArgumentType");
  assert.equal(ruleDocsUrl("arg-type", "mypy"), "https://mypy.readthedocs.io/en/stable/error_code_list.html#code-arg-type");
});

test("markdown puts long types in python code blocks", () => {
  const md = toMarkdown({
    checker: "pyright",
    rule: "reportArgumentType",
    message: 'Argument of type "dict[str, list[tuple[Literal[1], Literal[2]]]]" cannot be assigned to parameter "x" of type "dict[str, list[tuple[int, str]]]" in function "f"\n  "Literal[2]" is not assignable to "str"',
  });
  assert.match(md, /\*\*Argument type mismatch\*\*/);
  assert.match(md, /```python\n/);
  assert.match(md, /└─ `Literal\[2\]` is not assignable to `str`/);
  assert.match(md, /configuration\?id=reportArgumentType/);
});

test("markdown escapes text but not code", () => {
  const md = toMarkdown({ checker: "pyright", message: 'Operator "*" not supported for "None"' });
  assert.match(md, /Operator `\*` not supported for `None`/);
});

test("pyright JSON fixture parses", () => {
  const diags = parsePyrightJson(read("pyright.json"))!;
  assert.equal(diags.length, 10);
  assert.equal(diags[0].rule, "reportArgumentType");
  assert.equal(diags[0].line, 11);
});

test("pyright text fixture parses with nested lines", () => {
  const diags = parsePyrightText(read("pyright.txt"));
  assert.equal(diags.length, 10);
  const proto = diags.find((d) => d.message.includes("protocol"))!;
  assert.equal(parseMessage(splitRule(proto.message).message).length, 6);
  assert.match(proto.message, /\(reportAssignmentType\)$/);
});

test("mypy fixture parses and attaches notes", () => {
  const diags = parseMypy(read("mypy.txt"));
  assert.equal(diags.length, 11);
  const proto = diags.find((d) => d.message.includes("Bad"))!;
  assert.equal(proto.rule, "assignment");
  assert.match(proto.message, /Following member/);
});

test("parseAny detects formats", () => {
  assert.equal(parseAny(read("pyright.json"))![0].checker, "pyright");
  assert.equal(parseAny(read("pyright.txt"))![0].checker, "pyright");
  assert.equal(parseAny(read("mypy.txt"))![0].checker, "mypy");
});

test("every fixture renders without throwing, in both languages", () => {
  const all = [...parseAny(read("pyright.json"))!, ...parseAny(read("mypy.txt"))!];
  for (const d of all) {
    for (const locale of LOCALES) {
      assert.ok(toMarkdown(d, { locale }).length > 0);
      const plain = toAnsi(d, { locale, color: false });
      assert.ok(!plain.includes("\u001b["), "no ANSI codes when color is off");
    }
  }
});

test("every non-English locale translates every fixture line", () => {
  const all = [...parseAny(read("pyright.json"))!, ...parseAny(read("demo.json"))!, ...parseAny(read("mypy.txt"))!];
  for (const locale of LOCALES.filter((l) => l !== "en")) {
    for (const d of all) {
      for (const line of splitRule(d.message).message.split("\n")) {
        const text = line.trim();
        if (!text || text.startsWith("See http") || text.startsWith("def ")) continue;
        assert.notEqual(translateMessage(text, locale), text, `[${locale}] untranslated: ${text}`);
      }
    }
  }
});

// ------------------------------------------------------------------ security

test("splitRule is linear on long whitespace (no ReDoS)", () => {
  const start = Date.now();
  splitRule("a" + " ".repeat(200_000) + "x");
  splitRule(" ".repeat(200_000) + "[x");
  assert.ok(Date.now() - start < 200, "splitRule took too long");
});

test("deeply nested types do not overflow the stack", () => {
  const deep = "list[".repeat(50_000) + "int" + "]".repeat(50_000);
  assert.equal(prettyType(deep), deep);
  assert.doesNotThrow(() => toMarkdown({ checker: "pyright", message: `"${deep}" is not defined` }));
});

test("backticks in types cannot break out of Markdown code", () => {
  const md = toMarkdown({
    checker: "pyright",
    message: 'Type "Literal[\'```\'] | AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" is not assignable to type "a``b"',
  });
  assert.match(md, /^````python$/m, "fence must be longer than the backtick run inside");
  assert.match(md, /```a``b```/, "inline code must use more backticks than it contains");
});

test("terminal escape sequences are stripped", () => {
  const out = toAnsi(
    { checker: "mypy", message: 'Name "\u001b]0;pwned\u0007\u001b[2Jx" is not defined', rule: "name-\u001b[31mdefined" },
    { color: false },
  );
  assert.ok(!/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/.test(out), JSON.stringify(out));
});

test("rule names that exist on Object.prototype do not crash", () => {
  for (const rule of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
    assert.equal(ruleTitle(rule, "en"), "Type error");
    assert.doesNotThrow(() => toMarkdown({ checker: "mypy", message: "x", rule }));
  }
  const [d] = parseMypy('a.py:1: error: Something  [constructor]');
  assert.doesNotThrow(() => toAnsi(d));
});

test("malformed Pyright JSON entries are skipped", () => {
  const json = JSON.stringify({
    generalDiagnostics: [null, "str", { message: 5 }, { message: "ok", rule: {}, range: { start: { line: "x" } } }],
  });
  const diags = parsePyrightJson(json)!;
  assert.equal(diags.length, 1);
  assert.equal(diags[0].rule, undefined);
  assert.equal(diags[0].line, undefined);
});

test("mypy --pretty output is re-joined and matches plain output", () => {
  const plain = parseMypy(read("mypy.txt"));
  const pretty = parseMypy(read("mypy-pretty.txt"));
  assert.equal(pretty.length, plain.length);
  pretty.forEach((d, i) => {
    assert.equal(d.rule, plain[i].rule);
    assert.equal(d.message.split("\n")[0], plain[i].message.split("\n")[0]);
  });
});

test("mypy --show-column-numbers --show-error-end keeps the file name", () => {
  const [d] = parseMypy(read("mypy-columns.txt"));
  assert.equal(d.file, "examples/sample.py");
  assert.equal(d.line, 11);
  assert.equal(d.column, 14);
  assert.equal(d.rule, "typeddict-item");
});

test("pyright text and JSON produce the same messages", () => {
  const json = parsePyrightJson(read("pyright.json"))!;
  const text = parsePyrightText(read("pyright.txt"));
  assert.equal(text.length, json.length);
  text.forEach((d, i) => assert.equal(splitRule(d.message).message, json[i]!.message.trimEnd()));
});

test("prettyType does not split unions inside string literals", () => {
  const out = prettyType("dict[str, Literal['aaaa | bbbb', 'cccccccccccccccccccc | dddddddddddddddddddd']]", 30);
  assert.ok(out.includes("'cccccccccccccccccccc | dddddddddddddddddddd'"), out);
});

test("prettyType wraps types with escaped quotes and never splits their strings", () => {
  const type = String.raw`dict[str, Literal['it\'s | a, long one', 'plain long value', 'end\\']]`;
  assert.equal(
    prettyType(type, 20),
    String.raw`dict[
    str,
    Literal[
        'it\'s | a, long one',
        'plain long value',
        'end\\',
    ],
]`,
  );
});

test("the None hint is shown only when narrowing would help", () => {
  const none = ruleHint("reportOptionalMemberAccess", "en", 'Object of type "None" is not subscriptable')!;
  assert.match(none, /can be `None`/);

  // Every message below is real Pyright or mypy output.
  const helps: Array<[string, string]> = [
    ["reportOptionalMemberAccess", '"upper" is not a known attribute of "None"'],
    ["reportOptionalIterable", 'Object of type "None" cannot be used as iterable value'],
    ["reportOptionalOperand", 'Operator "+" not supported for "None"'],
    ["reportOperatorIssue", 'Operator "+" not supported for types "Literal[1]" and "int | None"\n  Operator "+" not supported for types "Literal[1]" and "None"'],
    ["reportReturnType", 'Type "str | None" is not assignable to return type "str"\n  Type "str | None" is not assignable to type "str"\n    "None" is not assignable to "str"'],
    ["reportArgumentType", 'Argument of type "list[int] | None" cannot be assigned to parameter "obj" of type "Sized" in function "len"\n  Type "list[int] | None" is not assignable to type "Sized"\n    "None" is incompatible with protocol "Sized"\n      "__len__" is not present'],
    ["union-attr", 'Item "None" of "str | None" has no attribute "upper"'],
    ["operator", 'Unsupported operand types for + ("int" and "None")\n  Right operand is of type "int | None"'],
    ["misc", '"None" not callable'],
  ];
  // Pyright indents nested lines with no-break spaces, or with plain ones in older reports.
  const withNbsp = (message: string) => message.replace(/^ +/gm, (indent) => "\u00a0".repeat(indent.length));
  for (const [rule, message] of helps) {
    assert.equal(ruleHint(rule, "en", message), none, message);
    assert.equal(ruleHint(rule, "en", withNbsp(message)), none, `no-break spaces: ${message}`);
  }

  const misleads: Array<[string, string]> = [
    ["reportReturnType", 'Type "Literal[1]" is not assignable to return type "None"\n  "Literal[1]" is not assignable to "None"'],
    ["reportReturnType", 'Type "None" is not assignable to return type "int"\n  "None" is not assignable to "int"'],
    ["reportAssignmentType", 'Type "None" is not assignable to declared type "int"\n  "None" is not assignable to "int"'],
    ["reportArgumentType", 'Argument of type "Literal[3]" cannot be assigned to parameter "x" of type "None" in function "takes_none"\n  "Literal[3]" is not assignable to "None"'],
    ["reportArgumentType", 'Argument of type "() -> None" cannot be assigned to parameter "x" of type "() -> int" in function "takes_cb"\n  Type "() -> None" is not assignable to type "() -> int"\n    Function return type "None" is incompatible with type "int"\n      "None" is not assignable to "int"'],
    ["reportIncompatibleMethodOverride", 'Method "m" overrides class "A" in an incompatible manner\n  Return type mismatch: base method returns type "int", override returns type "None"\n    "None" is not assignable to "int"'],
    ["return-value", 'Incompatible return value type (got "None", expected "int")'],
    ["arg-type", 'Argument 1 to "takes_none" has incompatible type "int"; expected "None"'],
    ["assignment", 'Incompatible types in assignment (expression has type "int", variable has type "None")'],
  ];
  for (const [rule, message] of misleads) {
    assert.equal(ruleHint(rule, "en", message), ruleHint(rule, "en"), message);
    assert.equal(ruleHint(rule, "en", withNbsp(message)), ruleHint(rule, "en"), `no-break spaces: ${message}`);
  }
});

test("wrapText never splits a backtick code span", () => {
  const hint = "Guard it first: `if x is not None:` (or `assert x is not None`), then use `x.value` safely.";
  for (const max of [20, 24, 30, 40]) {
    const lines = wrapText(hint, max);
    assert.ok(lines.length > 1);
    for (const line of lines) assert.equal((line.match(/`/g) ?? []).length % 2, 0, `split span at width ${max}: ${line}`);
    assert.equal(lines.join(" "), hint);
  }
});

test("wrapText keeps CJK punctuation off the start of a line", () => {
  for (const line of wrapText("先排除 None：`if x is not None:`（或 `assert x is not None`）。", 20)) {
    assert.ok(!/^[，。：；、）！？」]/.test(line), line);
  }
});

test("displayWidth counts emoji and CJK extension characters as two columns", () => {
  assert.equal(displayWidth("a💡"), 3);
  assert.equal(displayWidth("𠀀"), 2);
  assert.equal(displayWidth("型別"), 4);
});

test("src/core and src/cli never import the vscode module", () => {
  // The core and the CLI must run in plain Node (npm bin), where `vscode` does not exist.
  const src = join(__dirname, "..", "..", "src");
  for (const dir of ["core", "cli"]) {
    for (const file of readdirSync(join(src, dir)).filter((f) => f.endsWith(".ts"))) {
      const text = readFileSync(join(src, dir, file), "utf8");
      assert.doesNotMatch(text, /from\s+["']vscode["']|require\(\s*["']vscode["']\s*\)/, `${dir}/${file} imports vscode`);
    }
  }
});

test("every %key% in package.json is translated in all package.nls files", () => {
  const root = join(__dirname, "..", "..");
  const pkg = readFileSync(join(root, "package.json"), "utf8");
  const used = [...pkg.matchAll(/"%([^%"]+)%"/g)].map((m) => m[1]);
  assert.ok(used.length > 0);
  const files = ["package.nls.json", "package.nls.zh-tw.json", "package.nls.zh-cn.json", "package.nls.ja.json", "package.nls.ko.json"];
  for (const file of files) {
    const strings = JSON.parse(readFileSync(join(root, file), "utf8")) as Record<string, string>;
    assert.deepEqual(Object.keys(strings).sort(), [...new Set(used)].sort(), `${file} does not match the keys used by package.json`);
    for (const [key, value] of Object.entries(strings)) assert.ok(value.trim(), `${file}: ${key} is empty`);
  }
});
