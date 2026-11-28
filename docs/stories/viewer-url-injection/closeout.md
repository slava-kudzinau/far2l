# Close-out: viewer-url-injection

Result: a link that you open in the F3 viewer or in help now goes to `open.sh` as one quoted argument. Check: the check command in `plan.md` (with `GOPROXY=off`) exit 0, `check ok`.

Commits: `3d2b81488..c9700c3bd`. One task: `c9700c3bd` "fix(viewer): quote the URL before open.sh runs". Not pushed.

Binary with all plugins: `out/install/far2l.app/Contents/MacOS/far2l`.

## Waiting on the owner, before the merge

1. **Tracked test harness binary, `testing/far2l-smoke`.** The committed binary does not have `SetEnv`. In a new checkout, `make` can keep this old binary, and then test `0012-viewer-url-quote` fails (measured: 3 of 3 copies did not rebuild). The rebuilt file is modified and not committed in this worktree. Do not add it with `git add -A`.
   - Option A (recommended): run `git rm --cached testing/far2l-smoke` on this branch or on a `chore/` branch. `testing/.gitignore` already lists the file, and `upstream` does not track it. The committed copy holds personal `/Users/...` paths. `make` then builds the harness from the sources. Old copies stay in history.
   - Option B: commit the rebuilt binary. This adds one more 14 MB file with personal paths.
   - Option C: do nothing. After a new checkout, delete `testing/far2l-smoke` before the first smoke run.
2. **Help link (acceptance criterion 4).** No automatic test covers it. The final reviewer and the main session read the call at `far2l/src/help.cpp:1379`, as `spec.md` permits. Nobody ran it.
3. **Default check.** The default `TESTS` value in `AGENTS.md` does not include `0012-viewer-url-quote`. Recommendation: add it.

## Done at close-out

- `docs/architecture/invariants.md` has the new rule about text from a file and a shell (acceptance criterion 6).
- `docs/stories/index.md` has three new open items (14 to 16).
- The main session ran the check again (exit 0, `check ok`) and built far2l with all plugins (exit 0).
- Contract: no `*.spec.md` change. ADR: none.

## Decisions made in the build

1. The task got a critical security review, not only the final review. Rejected: "review final" in `plan.md`. Reason: the change puts file text into a shell command.
2. The final diff uses the base `origin/next/2.9.1-ovr.3`. Rejected: the script default `origin/main`, which this repo does not have.
3. Smoke runs use `GOPROXY=off`. Rejected: let the harness build use the network.
4. The harness binary stays out of the commit (see item 1 above). Rejected: a commit or a removal without the owner's word.
5. No fix round after the reviews. No finding needs a code change in this branch.

## Minor findings not fixed

- Test case 3 (`x$(...)`) also passes on the old code. It tests where a viewer link ends, not the quoting. Cases 1 and 2 catch the fault; only case 1 was seen to fail inside far2l, case 2 in a shell simulation.
- A help topic with no link body character after the prefix (for example `http:`) now opens nothing. A topic with a space is now one argument. No shipped help link that the final reviewer checked changes.
- No automatic test covers the help link path. If an upstream merge brings back the old call, no test fails.
- `000f-view-md-wrap` and `000f-fenceprobe` fail on the base code also. `AGENTS.md` does not list them. Their cause is not known. See open item 15 in `docs/stories/index.md`.
- Report only: `tmppanel` quotes list entries with `QuoteCmdArgIfNeed`. No command can run, but `*`, `?`, `~` and braces can change the argument. `ImageViewer` uses single quotes with no escape; this is safe with its present fixed URL templates.
- `upstream/master` has the same unquoted call in both files. The owner decides whether to report it upstream.

## Durable docs changed

See "Done at close-out".

## Lessons

- A tracked build output that `.gitignore` also lists goes stale. Check `git ls-files -ci --exclude-standard` when the harness changes.
- A smoke run can leave a socket in `testing/tests/` that the "All smoke tests" loop in `AGENTS.md` then runs as a test.

## Review yield

_The findings of each reviewer role: Critical, Important and Minor._

| Role | Model | Reviews | Critical | Important | Minor |
|---|---|---|---|---|---|
| task-reviewer-critical | opus | 1 | 0 | 1 | 3 |
| final-reviewer | opus | 1 | 0 | 0 | 4 |
