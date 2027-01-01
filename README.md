# CIN checker

Paste a list of CINs and LLPINs, one per line, or upload a file. For each number the page says whether the format is valid, what each part means, and exactly what is wrong.

**Try it:** https://filesure-assignment-alpha.vercel.app/
No sign-in. The list never leaves your browser.

![The page on a laptop and on a phone](design/page.png)

A take-home project for FileSure, built with Claude Code. The chat in which the page was built is in [`ai-chats/`](ai-chats/claude-code-chat-1.md).

## What it does
- **Three results:** Valid, Unusual (right format, but worth a look) and Not valid, always with the reason.
- **Explains each number:** company or LLP, listed or unlisted, state, year and company type.
- **Points at the exact mistake** and offers a fix. It never changes a number without a click, and every fix can be undone.
- **Reads files:** Excel, CSV, Word and text. It finds the right column by itself.
- **Saves the results** as Excel, PDF or CSV, or by print, copy or link.

It checks the **format only**. It cannot tell whether a company exists or is active. Only the ministry's records can.

## How the parts connect

```mermaid
flowchart LR
  P[Pasted text] --> page
  F[Uploaded file] --> files[files.js<br>reads the file] --> upload[upload.js<br>finds the column] --> page
  page[page.js<br>runs the page] --> checker[checker.js<br>the rules]
  lists[lists.js<br>state and type codes] --> checker
  checker --> page
  page --> rows[rows.js<br>draws each row]
  page --> save[save.js<br>save buttons] --> exports[exports.js<br>makes the files]
```

There is no server and nothing to build. The rules know nothing about the page, so they can be tested alone.

### One number, from start to end
`U72200TG2O14PTC093412`, where the year has the letter O in place of a zero:

1. **`page.js`** takes the text from the box and passes it to the rules.
2. **`checker.js`** finds the number and cuts it into six parts: `U`, `72200`, `TG`, `2O14`, `PTC`, `093412`.
3. It looks up `TG` (Telangana) and `PTC` (private company) in **`lists.js`**.
4. The year must be four digits. Character 10 is a letter, so the result is Not valid: "Character 10 is the letter O. Did you mean zero?"
5. It swaps the O for a 0 and checks the whole number again. That passes, so it is offered as a fix.
6. **`rows.js`** draws the row and marks the wrong character. "Yes, fix it" changes the box, and everything is checked again.

## Where things are

| Folder or file | What is inside |
|---|---|
| `index.html`, `css/` | The page and its look |
| `js/` | The code, one job per file (below) |
| `lib/` | Free outside tools for Excel, CSV and PDF. Each loads only when needed |
| `tests/` | Tests, and sample files to try |
| `research/` | What we learned about CINs and LLPINs, and every decision with its reason |
| `design/` | Style guide and the four designs drawn first |
| `versions/` | A working copy of the page after each step. Not needed to run it |
| `tools/` | Small helpers: build the code lists, save a version, export the chat |
| `ai-chats/` | The conversation with the AI |
| `CLAUDE.md` | Notes that tell the AI where to look |

| Code file | Its one job |
|---|---|
| `js/lists.js` | State and company type codes. Made from `research/data/` |
| `js/checker.js` | The rules: finds numbers, checks them, suggests fixes |
| `js/files.js` | Opens an uploaded file and finds the CIN column |
| `js/exports.js` | Makes the Excel, PDF, CSV and printed page |
| `js/rows.js` | Draws one result |
| `js/motion.js` | Movement on the page |
| `js/upload.js` | The upload card |
| `js/save.js` | The save buttons |
| `js/memory.js` | Keeps the list after a refresh |
| `js/page.js` | Connects all of these |

## Main decisions

| Decision | Why |
|---|---|
| Three results, not two | Some real companies look odd. Calling them wrong would be a mistake |
| Suggest a fix, never apply it silently | A CIN is a legal number. The person decides |
| No server and no sign-in | Client lists are private, and there is less to break |
| Plain HTML, CSS and JavaScript | One page does not need a framework. Anyone can open and change it |
| No lookup of real companies | That needs a server or a paid service, and the list would leave the computer |

All decisions: [`research/08-product-decisions.md`](research/08-product-decisions.md).
425 things that can go wrong, and what the page does: [see them live](https://filesure-assignment-alpha.vercel.app/research/11-solutions.html), or as a list in [`research/10-problem-list.md`](research/10-problem-list.md).

## Run and test
Open `index.html` in a browser. That is all. For the tests you need Node 22, and Chrome for the second one.

```bash
node tests/run-tests.js       # 631 checks of the rules
node tests/browser-tests.js   # 101 checks in a real browser: files, downloads, keyboard, small screens
```
