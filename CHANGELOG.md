# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.3.0] - 2026-12-24

### Changed

- The CLI now exits with code `2` and prints a message to stderr when its input is empty or is not Pyright or mypy output. It used to exit with `0`, so a CI run could pass although the type checker had crashed. The input is still passed through. `mypy --no-error-summary` prints nothing for clean code, so leave that flag out when piping into the CLI.

### Fixed

- Reports with a byte order mark (UTF-8, UTF-16 LE and UTF-16 BE) are now read correctly, such as `pyright --outputjson > report.json` in Windows PowerShell 5.1.
- Clean basedpyright (`0 notes`) and `mypy -O json` (a blank line) output is now recognised as a clean report.
- The "can be `None`" hint is no longer shown when `None` is the expected type or the only value, such as `return 1` in a `-> None` function or `x: int = None`. The hint of the rule is shown instead.
- Types with quotes inside a string literal, such as `Literal['say "hi"']` and `Literal["it's"]`, are no longer cut in half, and messages that contain them are translated.
- Long types with an escaped quote, such as `Literal['it\'s']`, are now wrapped and highlighted correctly.

## [0.2.0] - 2026-12-06

### Added

- Simplified Chinese (`zh-CN`), Japanese (`ja`) and Korean (`ko`) translations for all message patterns, rule titles and fix hints.
- Automatic locale detection for `zh-CN`, `ja` and `ko` from the VS Code display language and `$LANG`.
- The settings page is localized (`package.nls.*.json`) in Traditional and Simplified Chinese, Japanese and Korean.
- Localized READMEs in Simplified Chinese, Japanese and Korean.
- CLI support for `mypy -O json`, `mypy --pretty` and `--show-error-end` output.
- The CLI prints `✔ No problems found` for clean Pyright and mypy reports.
- `prettyPyErrors.showOriginal` setting that also shows the original, untranslated message in the hover.
- `--fail-on-warning` CLI flag to make warnings fail a CI run.
- `--inline-limit <n>` CLI option, matching the `prettyPyErrors.inlineTypeLimit` setting.
- The CLI accepts several report files at once and `-` for standard input.
- `--version` / `-v` CLI flag, and the `--lang=<code>` / `--width=<n>` forms for both value options.
- `--show-original` CLI flag that also prints the original, untranslated message.
- VS Code integration test that runs the extension in a real VS Code instance in CI.
- Localized titles and fix hints for 14 more Pyright rules (such as `reportOperatorIssue` and `reportInvalidTypeForm`) and 22 more mypy error codes (such as `no-untyped-def`, `call-overload` and `unused-ignore`).

### Fixed

- The CLI no longer prints an empty line when a message starts with a long type.
- The CLI crashed with `EAGAIN` when reading from a pipe such as `pyright | pretty-py-errors`; stdin is now read as a stream.
- Invalid `--lang` / `--width` values and unreadable files now fail with a clear message and exit code `2` instead of a stack trace.
- Colors are only enabled automatically when stdout is a terminal.
- Added titles and hints for Pyright's `reportPossiblyUnboundVariable` rule name.
- Plain-text Pyright output lost one level of nesting, so explanation trees were drawn one level too shallow.
- Long unions were split inside string literals such as `Literal['a | b']`.
- In the CLI, a fix hint wrapped in the middle of a `code span` printed stray backticks and lost its highlighting.
- Emoji and CJK extension characters are now counted as two columns when wrapping terminal output.

### Changed

- The VSIX shrank from about 760 KB to 51 KB: README screenshots, the translated READMEs and the lockfile are no longer bundled (the Marketplace links them on GitHub).
- The CLI now requires Node.js 20 or newer (Node 18 reached end of life), and CI tests Node 20, 22 and 24 on Linux plus Node 22 on Windows.
- `@vscode/vsce` is a pinned dev dependency, and CI packages the extension with `npm run package` instead of downloading `vsce` on every run.

### Security

- Fixed quadratic regular-expression backtracking (ReDoS) when stripping rule codes from messages with long whitespace runs.
- Deeply nested or very long types are no longer parsed recursively, preventing a stack overflow.
- Backticks inside types can no longer break out of Markdown code spans or code blocks in the hover.
- Raw HTML is disabled in hover Markdown.
- Terminal control characters (ANSI escape sequences) from checker output are stripped before printing.
- CI runs with read-only `contents` permission and does not persist checkout credentials.
- Rule names that exist on `Object.prototype` (for example `[constructor]` in mypy output) no longer crash the formatter.
- Malformed entries in Pyright JSON reports are skipped instead of crashing the CLI.
- The VS Code hover skips messages over 20,000 characters and formats at most 10 diagnostics at a time.
- GitHub Actions are pinned to commit SHAs, `vsce` is pinned to a major version, and Dependabot keeps both up to date.

## [0.1.0] - 2026-11-26

### Added

- VS Code extension that shows prettified Pyright, Pylance, basedpyright and mypy diagnostics on hover, including in Jupyter notebooks.
- `pretty-py-errors` CLI that reads Pyright JSON, Pyright text and mypy text output.
- Long-type extraction and wrapping at brackets and `|` unions.
- Tree rendering of nested Pyright explanations and mypy notes.
- Rule titles, fix hints and links to the Pyright and mypy rule documentation.
- Traditional Chinese (`zh-TW`) translations for more than 70 message patterns.

[Unreleased]: https://github.com/Sharkeeeeeee/pretty-py-errors/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/Sharkeeeeeee/pretty-py-errors/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Sharkeeeeeee/pretty-py-errors/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Sharkeeeeeee/pretty-py-errors/releases/tag/v0.1.0
