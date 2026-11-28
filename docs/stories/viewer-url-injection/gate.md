# Gate: viewer-url-injection

_For the owner, who reads this instead of the code. One page per section. The model writes "Before build" before any task starts, and "At merge" at close-out; both go at the top of the PR._

## Before build

### What it builds
A link that you open in the F3 viewer or in help goes to the opener as one piece of text. A hostile link in a file can no longer run a command on your machine.

### Parts it touches
```mermaid
flowchart LR
  V[F3 viewer link] --> L[LinkHighlighter::Launch: quotes the URL]
  H[Help link] --> L
  L --> S[shell runs open.sh in its file mode, with the URL]
  S --> O[default app]
  T[new smoke test] -. fake HOME with a recording open.sh .-> S
```

### Contracts, data and runtime
Names on this page:
- `open.sh`: the far2l script that starts the default app. A user copy in `~/.config/far2l/` runs first.
- `LinkHighlighter::Launch`: the viewer function that opens a URL.
- `QuoteCmdArg`: the existing far2l function that makes text one shell argument.
- `EF_OPEN`: the flag that asks far2l to open a command with the default app.
- Smoke test: a script that drives a real far2l in a terminal.

- The plugin call `EF_OPEN` does not change. A plugin still passes a command line.
- The smoke test harness gets one function, `SetEnv`.
- No new dependency, file format or setting.

### Decisions the model made
| Decision | Alternative rejected | Why |
|---|---|---|
| Quote the URL with the existing `QuoteCmdArg` | Start `open.sh` without a shell | Smaller change to upstream files; the same path as today |
| Always quote | `QuoteCmdArgIfNeed` | One rule with no list of special characters to keep complete |
| Help calls the same `Launch` function as the viewer | Quote at both places | One place opens URLs, so one place can be wrong |
| Test with a temporary `HOME` and a recording `open.sh` | Write into your real `~/.config` | The test must not touch your files or open a browser |
| No automatic test for the help link | Build a custom help file fixture | It uses the tested function; the call is one line |
| The test leaves `$()` and `${IFS}` as one cut case | Test them inside a URL | The viewer ends a link before `(` and `{` |

### How you'll see it working
Run the check command in `plan.md`. Test `0012-viewer-url-quote` fails without the fix and passes with it.

### A fresh reader's paraphrase
**What this builds.** Links that you open from the F3 viewer or from Help go to the opener as one quoted argument. Today, a bad link in a file can run a shell command on your machine. After this change, it cannot.

**How the parts fit.** The viewer link and the Help link both call one function, `LinkHighlighter::Launch`. That function quotes the URL and runs a shell with `open.sh` and the URL. `open.sh` starts the default app. A new smoke test sets `HOME` to a fake folder that holds a recording `open.sh`, so it can check what the opener receives. The plugin call `EF_OPEN` does not change. The test harness gets one new function.

## At merge

### What was built
The same as "What it builds". A viewer link and a help link now reach `open.sh` as one quoted argument. The invariants file has the new rule.

### Decisions changed during the build
| Decision | Alternative rejected | Why |
|---|---|---|
| The task got a security review and then the final review | The final review only | The change puts text from a file into a shell command |
| Smoke runs do not use the network (`GOPROXY=off`) | Let the test harness download modules | No network install without your word |
| The rebuilt test harness binary stays out of the commit | Commit it, or remove it from git | This is your decision. See "Run it" |

### What the reviews caught
- Nothing that changed code. The two reviews found no Critical issue.
- Open for you: git tracks the old test harness binary `testing/far2l-smoke`. In a new checkout, the new test can fail until the binary is built again. Recommended: remove the file from git (`git rm --cached`).
- No automatic test covers the help link. The reviewer and the main session read the one changed call. Nobody ran it.

### Run it
Start `out/install/far2l.app/Contents/MacOS/far2l` in the story worktree. Open a text file that holds `http://example.com/p?a=1&b=2` with F3, press Tab, then press Enter. The browser opens the complete address.

In a new checkout, delete `testing/far2l-smoke` before the check. The check command is in `plan.md`. Its last lines at close-out:

```
ascii-driver: ok
check ok
```
