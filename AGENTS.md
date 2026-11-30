# Gingaman BASIC agent instructions

- Keep the lexer, parser, AST, runtime and browser host independent. Do not use eval or Function to implement BASIC.
- Preserve existing semantics or document changes in the language reference. Add regression tests for every new command and bug fix.
- Do not introduce runtime dependencies without a clear justification. Keep a self-contained HTML5 distribution.
- Maintain bounded execution, responsive STOP and safe text output. Do not treat BASIC source as JavaScript or HTML.
- Rebuild `index.html` with `node build.cjs` and run `node --test tests/*.test.cjs` before committing.
- Test mobile and desktop browsers before publishing. Record failures and distinguish automated tests from manual QA.
- Add graphics through an explicit host interface, not DOM access from the parser or VM. Preserve the AST as compiler input; define a separate lower-level IR when compilation begins.
- Do not assume compatibility with another BASIC dialect or claim an unimplemented feature is working.
