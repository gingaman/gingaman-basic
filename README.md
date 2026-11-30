# Gingaman BASIC v0.2.0.1

A small, line-numbered BASIC dialect for HTML5 browsers, with a retro GNG OS editor. The first milestone is an interpreter; a compiler and sprite system are future extensions, not current features.

## Run

Open `index.html` in a modern browser, or serve the directory with any static web server. No dependencies or network services are required. The editor supports RUN, STOP, examples, loading and saving `.bas` files, and local autosave where browser storage is available.

## Language

```basic
10 REM HELLO WORLD
20 LET NAME$ = "GINGAMAN"
30 PRINT "HELLO "; NAME$
40 FOR I = 1 TO 5
50 PRINT I; " SQUARED = "; I * I
60 NEXT I
70 END
```

- `LET X = expression` assigns a numeric variable; `LET NAME$ = expression` assigns a string.
- `PRINT` outputs expressions. A comma inserts a tab; a semicolon concatenates. A trailing separator suppresses the newline.
- `GOTO expression` jumps to a numbered line.
- `IF expression THEN line-number` or `IF expression THEN statement` conditionally executes (zero is false; nonzero is true).
- `FOR I = start TO end [STEP increment]` and `NEXT [I]` support nesting and descending loops. Bounds and step are evaluated once. Loops with no matching iterations are skipped.
- `REM` comments; `END` and `STOP` terminate execution.
- INPUT accepts a single numeric or string variable and optional quoted prompt; execution suspends until valid input. CLS clears the display. GOSUB/RETURN support nested subroutines. See LANGUAGE.md for the host contract.
- Arithmetic: `+ - * / ^`; comparison: `= <> < > <= >=`. Comparisons return -1 or 0. Parentheses and string concatenation are supported.

Line numbers must be unique positive integers. One statement per line; source is sorted by line number. Names and keywords are case-insensitive. Uninitialised numeric/string variables default to zero/empty. This is a new BASIC dialect, not a claim of compatibility with BBC BASIC, Commodore BASIC or Microsoft BASIC.

See [LANGUAGE.md](LANGUAGE.md) for normative v0.2.0.1 semantics, including right-associative exponentiation and PRINT-only rounding. The browser examples include the edge-case suite and a repeatable benchmark; elapsed browser time includes parsing and cooperative scheduling.

## Architecture

`src/basic.js` tokenises and parses source into a versioned, browser-independent abstract syntax tree (AST). The VM consumes that representation, with explicit program counter, variable store, loop stack and output callback. It executes in bounded slices, allowing the browser to stay responsive. The browser editor is a separate host in `src/index.template.html`. The current AST is an initial compiler input, not a bytecode format or stable public ABI.

```text
BASIC source -> lexer -> parser -> AST -> interpreter VM -> host output
                                    |
                                    +-> future lowering -> bytecode / JS
```

### Roadmap

1. Interpreter and browser editor (v0.1).
2. v0.2.0.1: INPUT, CLS, GOSUB/RETURN and an initial host interface. Next: arrays, RND, functions, logical operators and a statement separator.
3. Define a bytecode IR and compiler, with parity tests against interpreter execution. Consider JavaScript or WebAssembly only after measuring performance.
4. Add an HTML5 Canvas host, coordinate system, frame timing, keyboard/touch input and sprite atlas support. Design commands such as SPRITE, MOVE, COLLIDE and SOUND; settle syntax before implementation.
5. Add programme export, debugger and example games.

## Development

Requires Node.js 18+ for the development commands only.

```sh
node build.cjs
node --test tests/*.test.cjs
```

`index.html` is a generated, self-contained distributable. Rebuild it after changing the source. No npm dependencies.

Limits: a run executes at most one million statements and the browser caps output at 200,000 characters. These are deliberate safeguards. No JavaScript `eval` or `Function` is used. This is an initial prototype; browser/device testing and hostile-input hardening are still required before a public production release.

Repository: https://github.com/gingaman/gingaman-basic. Planned Gingaman route: `/tools/basic/`.

## Benchmark

Run `node benchmark.cjs` for five timed VM runs after one warm-up, excluding parsing, with checksum and instruction-count verification. The browser benchmark uses the same source but reports end-to-end elapsed time, including scheduling; do not compare those timings directly. No compiler exists yet.

## Licence

Copyright (c) 2026 Gingaman. From v0.1.1, the project is licensed under the GNU Affero General Public License, version 3 only (AGPL-3.0-only); see [LICENSE](LICENSE).

The initial v0.1 commit (`16b23e721d75ac45c6892fde2e4b3f8dd6f22de6`) was published under MIT. Rights already granted for that version remain unchanged; its notice is preserved in [LICENSES/MIT-v0.1.txt](LICENSES/MIT-v0.1.txt).

Forks and commercial use are welcome. When conveying covered modifications, comply with AGPLv3; when operating a modified version that supports remote network interaction, section 13 requires offering its corresponding source to remote users. We encourage upstream pull requests, but the licence does not require them. See [CONTRIBUTING.md](CONTRIBUTING.md).

Independent BASIC programmes are not licensed under AGPL merely because they run on this interpreter. A future compiler/runtime that embeds covered implementation code may need an explicit runtime exception or separately licensed runtime. That exception is a design objective, not a permission granted today. Any separate commercial licensing of project code would require the necessary copyright permissions.
