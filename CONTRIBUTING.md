# Contributing to Gingaman BASIC

We welcome forks, experiments, bug fixes and new features. Please feed generally useful improvements back into the upstream project so the wider community benefits.

## Workflow

1. Open an issue for significant language or architecture changes.
2. Fork the repository, create a feature branch and make focused changes.
3. Add regression tests, rebuild the standalone HTML and run the test suite.
4. Submit a pull request explaining the change, compatibility implications and test evidence.

```sh
node build.cjs
node --test tests/*.test.cjs
```

Preserve the parser/runtime separation, bounded execution and browser safety. See AGENTS.md.

## Contribution terms

By intentionally submitting a contribution for inclusion, you offer that contribution under AGPL-3.0-only, the project's current licence. Submit only work you have the right to contribute and identify any third-party material and its licence. Preserve applicable copyright and attribution notices. Contributors retain their own copyright; no copyright assignment or separate commercial relicensing permission is implied.

AGPL obligations apply according to the licence itself. Upstream pull requests are encouraged, not a legal requirement. Commercial use is permitted under AGPL; compliant forks do not require prior approval.

A future runtime exception or alternative commercial licence will require a separate decision and the necessary rights from copyright holders. No such exception is currently granted.
