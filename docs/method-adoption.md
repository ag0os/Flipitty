# Method adoption, 2026-11-25

Adopts [Impatient Programming v2.0](https://github.com/ag0os/method-imp/tree/v2.0). Local verification is `npm run check`. Hosted CI runs it on `ubuntu-latest`; it passed on 2026-11-25 for the first commit and for the change that moved both workflow actions to `@v7`. Initial creation on main is authorized; no standing merge grant exists.

- CN-1: Contract ids, statements, reasons, provenance and named live proofs are checked; counts are computed. Non-functional budgets and retirement are supported.
- CN-4: new behavior requires an observed red before implementation, then green; existing behavior is recorded as present. An independent read is required or named as missing.
- CN-8: AGENTS.md carries Contract format, evidence requirements, labels, bug order and toolchain commands.
- CK-1: types, all tests, lint and fallow analyses share one command with unconditional Linux CI wiring. The test gate fails when the test runner exits with a failure status or reports failed, cancelled, skipped or todo tests.
- CK-2: every presentation names required checks that could not run or remain absent.
- CK-3: mutation is advisory, outside the checks command; use the all-source side-effects-enabled command in AGENTS.md. Red regression tests remain the fallback for subprocess behavior. Exception, 2026-12-14: mutation stays advisory and outside the checks command, and survivors are not compared against the merge base; revisited after the first automated change on the repository.
- CK-4: first baseline is zero dead-code, complexity and duplicate findings. The current gate enforces absolute zero on what it reads, and one ignore comment keeps the complexity of `main` in src/cli.ts out of what it reads, by the owner's ruling "health gate: 2" of 2026-12-15, whose words docs/check-evidence.md quotes; later changes require a merge-base comparison and reasoned inherited debt. Exception, 2026-12-14: health is not compared against the merge base, and what the checks read is not guarded beyond what REPO-1 pins; revisited after the first automated change on the repository.
- BD-4: proposed integration limit is one day or the shorter agreement period, excluding time waiting for acceptance; update the base before resuming. Exception, 2026-12-14: the limit stays proposed, not settled, and no check measures branch age; revisited after the first automated change on the repository.
- MG-5: fix labels name a live production defect and obligation; other work uses refine.
- RC-2: each change record must include a short red excerpt. Exception, 2026-12-14: raw check output is not committed with the change record; revisited after the first automated change on the repository.

2026-12-14: the owner gave the four exceptions above for this first phase, with no end date beyond the stated revisit. Asked whether to give dated exceptions for CK-3, CK-4 and BD-4 as recommended, the owner answered: "ok. lets move forward with your recommendations then". On RC-2, choosing between committing raw logs and an exception, the owner answered: "Exception for now".

Known gaps:

- A fresh-session production-bug exercise has not run.
- Independent review of this final change remains outstanding.
- Mutation has no complete merge-base survivor comparison; subprocess CLI execution lacks attributed coverage.
- Automated merge-base health/debt comparison and guards on fallow configuration or health-policy changes are missing.
- Historical obligation deletions, retired-id reuse and status flips are not compared against a base.
- Type settings can be weakened with overrides, excludes or per-file suppressions despite the existing partial configuration checks.
- Lint's status, kind and budget enforcement is not itself fault-proved by TOOL-1.
- The shared fixture helper can suppress callbacks without an independent guard.
- Proof kinds other than tests are not supported by the lint.
- The package exports target is not validated for consumption; use remains checkout-only.
- JavaScript tooling unused locals, assertion quality and clones below fallow thresholds require review.
- Branch-age and commit-label enforcement remains manual.
- Fallow cannot see coverage of code run as a subprocess, so the CRAP score of `main` in src/cli.ts is ignored by a `fallow-ignore-next-line complexity` comment (owner, 2026-12-15). That comment also hides the function's cyclomatic and cognitive complexity, and no check limits such comments elsewhere.

TypeScript remains pinned to 5.9.3. Fallow 3.46.0 uses static estimated coverage, which does not prove runtime coverage; architecture boundaries and policy packs are not configured. The accepted exceptions to missing method obligations are the four dated 2026-12-14 above. Beside them stands an ignore comment on one function, `main` in src/cli.ts, which keeps that function out of the health check's complexity reading by the owner's ruling of 2026-12-15, whose words docs/check-evidence.md quotes and which Known gaps notes as (owner, 2026-12-15).

2026-11-25: `.fallowrc.json` declares `test/*.test.ts` as test entry points and nothing else. The test gate script now starts `node --test` itself, and fallow finds test files only in a package script that begins with `node --test`; without the declaration it reported every test file as unused and estimated no test coverage.
