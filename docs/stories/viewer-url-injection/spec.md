# Spec: viewer-url-injection

## `LinkHighlighter::Launch` (`far2l/src/LinkHighlighter.cpp`)

| Call | Result |
|---|---|
| A URL with an `http:`, `https:` or `mailto:` prefix and one or more body characters | The command that far2l runs is `open.sh other` plus the URL as one double quoted argument. Returns true. |
| A URL with `;`, `&`, `\|`, `$`, a backslash or a backtick | `open.sh` receives one argument, byte for byte equal to the URL. No other command runs. |
| `http://127.0.0.1:9/p?a=1&b=2` | `open.sh` receives the complete URL. |
| Any other input | Nothing runs. Returns false. |

## Help link (`far2l/src/help.cpp`, `Help::JumpTopic`)

| Call | Result |
|---|---|
| A topic that starts with `http:`, `https:` or `mailto:` | `help.cpp` calls `LinkHighlighter::Launch` with the topic. `JumpTopic` returns FALSE, as before. |

## Done

The check command in `plan.md` exits 0. `testing/tests/0012-viewer-url-quote/test.js` covers the viewer rows. The owner or the main session reads the `help.cpp` call, which has no automatic test.

## Out of scope

The `EF_OPEN` contract for plugins. The Markdown link feature.
