---
description: Stop a URL from file content or help text from running shell commands when the user opens it.
status: in-review
size: S
risk: security
---

# Story: viewer-url-injection

## Goal

A user who opens a link in an untrusted file must not run a command from that file.

## Context

- `LinkHighlighter::Launch` (`far2l/src/LinkHighlighter.cpp:166`) passes the raw URL to `farExecuteA` with `EF_OPEN`.
- `farExecuteASynched` (`far2l/src/execute.cpp:321`) appends that text to the `open.sh other` command with no quotes. `CallExec` runs `sh -c`.
- `IsLinkBodyChar` (`far2l/src/LinkHighlighter.cpp:28`) accepts `;`, `&`, `|`, `$` and the backtick. `ClickableURLs` is on by default.
- The help viewer has the same call (`far2l/src/help.cpp:1378`).
- Research on 2026-11-28 read the code. A stub script outside far2l created a file from such a URL. Nobody ran it inside far2l.

## Scope

**In:**

| Part | Rule |
|---|---|
| Viewer link open | The URL reaches `open.sh` as exactly one argument. No shell expands any part of it. Use `QuoteCmdArg` (`utils/include/Escaping.h`). |
| Help link open | The same rule. |
| Other callers | Search for each other path that passes a URL from file content to a shell. Fix it, or report it. |

**Out:** the `EF_OPEN` contract for plugins, which still receives a command line. The Markdown link feature (stories markdown-link-targets and markdown-link-files).

## Size

S. Two call sites, one test, no contract change.

## Unknowns

None. The answers from 2026-11-28:

- Test: the smoke harness gets a `SetEnv` function. The test points `HOME` at a temporary folder, and a user `open.sh` there records the arguments.
- Callers: `far2l/src` has two callers with file text, both in scope. The editor has none. The two plugin callers are safe: `tmppanel` quotes its text, and `ImageViewer` builds the URL from fixed templates and numbers.
- A viewer link ends before `(` or `{`, so `$()` and `${IFS}` cannot be part of a viewer URL.

## Acceptance criteria

- A URL with `;`, `&`, `|`, `$IFS`, a backslash and a backtick creates no marker file when the user opens it in the viewer.
- The opener receives that URL byte for byte as one argument.
- A URL such as `https://host/path?a=1&b=2` arrives complete.
- The help viewer link passes the same check, by test or by a named manual check.
- The new test fails on the code before the fix.
- The architecture invariants get one rule: text from a file reaches a shell only quoted.

## Notes

- Owner approval, 2026-11-28: this fix is the first of three stories and ships before the link feature.
- Both changed files are upstream files. Keep the change small.
- Branch: `fix/viewer-url-injection`, based on the newest `next/` branch (`origin/next/2.9.1-ovr.3` on 2026-11-28), worktree `.worktrees/viewer-url-injection`.
- Check: the check command in `AGENTS.md`, with `BUILD` set to the worktree build folder, and the new smoke test.
- budget: 8, hard stop: 10 (size S)
- started: 2026-11-28T09:28:32Z
- flow tier=full docs=spec,plan design=no orchestrator=yes final=final-reviewer gate=stop scan=yes verifier=none
- G2-design approved by owner, 2026-11-28: "go"
