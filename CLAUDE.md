# FileSure CIN checker: start here

Take-home project for FileSure. Build a web page where someone pastes CINs and LLPINs, one per line, and sees what each one means. Due **Friday 1 January 2027, 11:59 pm India time**.

**Stage (31 Dec 2026):** all four stages are built and tested: paste, uploads, exports, extras. Version 9 shows the list sooner and marks the industry code 00000 as unusual. Online at https://filesure-assignment-alpha.vercel.app/ (Vercel). Next: the user tries the page on a phone, exports the AI chats and records the video. Code goes to github.com/SiddheshNagawade/FileSure-Assignment.

## Read only what the task needs
| Need | File |
|---|---|
| What FileSure asked for, scoring, what to send | `research/01-assignment-brief.md` |
| CIN structure, LLPIN structure | `research/02-cin-format.md`, `research/05-llpin-format.md` |
| State codes, company types | `research/03-state-codes.md`, `research/04-company-types.md` |
| What to reject, warn about or accept | `research/06-edge-cases-and-rules.md` |
| Everything that can go wrong, and what the page misses today | `research/10-problem-list.md`, made by `node tests/try-problems.js` from `tests/problems.js` |
| The same list with solutions and real rows, to scroll through | `research/11-solutions.html`, also fed by `tests/problems.js` |
| Drawing one result row, shared by both pages | `js/rows.js` |
| Sources, and what is still uncertain | `research/07-sources-and-confidence.md` |
| What the user has decided, and what is still open | `research/08-product-decisions.md` |
| What is done and what is left to send | `research/12-submission-checklist.md` |
| Stages, users and tool choices | `research/09-build-plan.md` |
| Colours, font and look | `design/style-guide.md` |
| Front page for GitHub visitors, how the parts connect | `README.md` |
| The page | `index.html`, `css/style.css`, `js/page.js` |
| Upload card, save buttons, list kept after a refresh | `js/upload.js`, `js/save.js`, `js/memory.js` |
| Reading uploaded files | `js/files.js`, with outside tools in `lib/` |
| Saving as Excel, PDF, CSV, print, copy | `js/exports.js`, with outside tools in `lib/` |
| Sample files, made by `tests/make-files.js` | `tests/files/` |
| Movement on the page | `js/motion.js` |
| Earlier versions, and how to save one | `versions/README.md` |
| The checking rules in code | `js/checker.js` |
| Tests of the rules, run with `node tests/run-tests.js` | `tests/run-tests.js` |
| Tests of the page in a hidden Chrome, run with `node tests/browser-tests.js` | `tests/browser-tests.js` |
| Local preview settings | `.claude/launch.json` |
| Lists for the code to use | `research/data/*.json` |

## Rules
- Keep every project file in this folder, in the right subfolder. No loose or duplicate files, except the saved copies in `versions/`, which must not be edited. Update this map when a file is added.
- Code lists live in `research/data/*.json`. If a list changes, run `node tools/make-lists.js` to rebuild `js/lists.js` (never edit that file by hand), and change the matching document too.
- Explain things to the user in plain, simple words.
- FileSure wants the real exported AI chats in `ai-chats/`. Run `node tools/export-chat.js <history file>` as the last step before each upload. Without a file name it exports every chat of this project, so ask the user first. The build chat is `dffb5b8d-….jsonl`. Never write or tidy up a chat log by hand.
- Do not write a script for the video. FileSure rejects read-out scripts.
