# Gingaman BASIC agent instructions

- Keep the lexer, parser, AST, runtime and browser host independent. Do not use eval or Function to implement BASIC.
- Preserve existing semantics or document changes in the language reference. Add regression tests for every new command and bug fix.
- Do not introduce runtime dependencies without a clear justification. Keep a self-contained HTML5 distribution.
- Maintain bounded execution, responsive STOP and safe text output. Do not treat BASIC source as JavaScript or HTML.
- Rebuild `index.html` with `node build.cjs` and run `node --test tests/*.test.cjs` before committing.
- Test mobile and desktop browsers before publishing. Record failures and distinguish automated tests from manual QA.
- Add graphics through an explicit host interface, not DOM access from the parser or VM. Preserve the AST as compiler input; define a separate lower-level IR when compilation begins.
- Do not assume compatibility with another BASIC dialect or claim an unimplemented feature is working.

- Maintain AGPL-3.0-only notices and the upstream contribution policy. Preserve the historical MIT notice; do not imply that earlier MIT rights are revoked.
- Every distributed browser build must link to the corresponding source for that exact release. Update the version and source links before tagging or deploying; forks should point to their own corresponding source where applicable.
- Keep independent user BASIC programmes separate from covered implementation code. Do not promise a compiler/runtime exception until it has been expressly approved and documented.

- Treat LANGUAGE.md as normative. Interpreter and future compiler must pass the same conformance fixtures. Record new edge cases as regression tests. Preserve full numeric precision internally; formatting belongs to PRINT only. Benchmark equivalent workloads with checksum verification and report environment and timing scope.
