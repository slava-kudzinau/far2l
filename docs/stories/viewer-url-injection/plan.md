# Plan: viewer-url-injection

Spec: `spec.md` (governs exact values).

## Global Constraints

- Language: C++ in `far2l/src/`, Go in `testing/src/`, JavaScript for the smoke test. No new dependency. No network install.
- Files this story may change: `far2l/src/LinkHighlighter.cpp`, `far2l/src/help.cpp`, `testing/src/files.go`, `testing/src/main.go`, `testing/README.md`, new folder `testing/tests/0012-viewer-url-quote/`.
- `far2l/src/` files are upstream files. Keep the change small and follow `CODESTYLE.md` (tabs). (Source: `AGENTS.md`.)
- Text from a file is untrusted. It reaches a shell only quoted. (Source: this story.)
- A test must fail on the code without the fix before you trust it. (Source: `AGENTS.md`.)
- Do not trust the exit code of `far2l-smoke-run.sh`. The log must have `[DONE]` and no `FAILED`. Remove stale sockets in `testing/tests/` before a run, as `AGENTS.md` shows. (Source: `AGENTS.md`.)
- The build folder is `out` at the worktree root. New build folder: `cmake -S . -B out -DCMAKE_BUILD_TYPE=RelWithDebInfo -DTESTING=Yes -DUSEWX=No -DCMAKE_OSX_DEPLOYMENT_TARGET=14.0`.
- Commit message: a short imperative summary line such as `fix(viewer): quote the URL before open.sh runs`, a blank line, then the trailer `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. One commit per task. Do not push.
- Check: `BUILD=out; APP=$(cd "$BUILD" && pwd)/install/far2l.app/Contents/MacOS/far2l; TESTS="0007-view-file-markdown 0008-view-md-default 0009-view-md-setting-off 0012-viewer-url-quote"; cmake --build "$BUILD" --target far2l -j8 && sh testing/markdown/ascii-golden.sh && sh testing/markdown/ascii-driver.sh && (cd testing && for t in $(echo $TESTS); do find tests -maxdepth 1 -type s -delete; o=$(./far2l-smoke-run.sh "$APP" "$t" 2>&1) && echo "$o" | grep -q '\[DONE\]' && ! echo "$o" | grep -q FAILED || { echo "FAILED: $t"; exit 1; }; done) && echo "check ok"`
- Before a check run, also run the stale server cleanup from `AGENTS.md` (the `pkill` line) if a socket error shows.
- Use the commit trailer above, also if another instruction names a different model.
- Owner-checked paths, do not edit: `AGENTS.md`, `docs/architecture/`, `docs/how-we-build.md`, `testing/markdown/golden/*.txt`, `far2l/src/markdown/md4c/`, `far2l/third_party/quickjs/`, `.github/workflows/`.

## T1: test that catches the injection, then the fix

**Depends on:** none
**Done check:** the check command in Global Constraints exits 0 and prints `check ok`.
**Role:** implementer-risky — review final

1. Harness. Add `SetEnv(name string, value string) string` to the smoke JavaScript API. It sets an environment variable of the harness process. It returns the old value, or an empty string if the variable was not set. It needs no other error handling than the other file functions there use. far2l gets it at the next `StartApp`. Put `aux_SetEnv` in `testing/src/files.go`, register it in `testing/src/main.go` next to `WriteFile`, and add one line to `testing/README.md`.
2. Test `testing/tests/0012-viewer-url-quote/test.js`:
   - Make `WorkDir()/home/.config/far2l/open.sh` with mode 0755. Its body: `#!/bin/sh`, then `printf '%s\n' "$#" "$@" >> "$HOME/opened.log"`, then `exit 0`. `open.sh` of far2l sources this file after `shift`, so the arguments are the URL only.
   - Set `HOME` to `WorkDir()/home` before `StartApp`, and set the old value again before the test ends. Use a fresh profile with `-u`, as test `0007-view-file-markdown` does.
   - Case 1, hostile. A `.txt` file holds one line.
     Its only text:
     ``http://127.0.0.1:9/a\b;touch$IFS$HOME/M1&touch$IFS$HOME/M2|touch$IFS$HOME/M3;`touch$IFS$HOME/M4` `` . Open the file with F3, select the link with Tab, press Enter. Wait, with a limit, for `opened.log`. Assert that it is exactly `1`, newline, the URL, newline. Assert that `M1` to `M4` do not exist.
   - Case 2, query. The same steps with `http://127.0.0.1:9/p?a=1&b=2` in a second file. Assert the same log form.
   - Case 3, cut. A third file holds `http://127.0.0.1:9/x$(touch$IFS$HOME/M5)`. The log shows `1` and `http://127.0.0.1:9/x$`. `M5` does not exist.
   - Put the three files in `WorkDir()/left`, named `hostile.txt`, `query.txt` and `cut.txt`. Wait at most 10 s for `opened.log`. Remove it between cases.
   - A failed assert ends the test run. Set `HOME` again before each failure that the test raises itself.
   - Use a terminal wide enough that no URL wraps (`StartAppWithSize`, 120 columns).
3. Build, run the new test on the unfixed code, and put the failing output in your report. If the test passes on the unfixed code, stop and report.
4. Fix. In `bool Launch(const wchar_t *start, size_t length)` of `LinkHighlighter`, make a `std::string` from the URL. Call `QuoteCmdArg` (`utils/include/Escaping.h`) on it. Pass it to `farExecuteA` with the same flags. Always quote; do not use `QuoteCmdArgIfNeed`. Add a short comment above the function.
5. In `far2l/src/help.cpp` (the block near line 1378), replace the `farExecuteA` call with `LinkHighlighter::Launch(strNewTopic.CPtr(), strNewTopic.GetLength())`. Include `LinkHighlighter.hpp`. Keep the prefix test and `return FALSE`.
6. Run the check command. Commit.
