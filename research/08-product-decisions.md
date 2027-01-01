# 8. Product decisions

Updated 31 December 2026.

## Decided by the user
- Three results: valid, valid but unusual, not valid.
- One page only. No sign-in and no backend.
- Works well on both laptop and phone. On a phone, show cards and let people switch between the kinds of result.
- Clean the input: spaces, small letters and blank lines.
- Accept uploaded files such as Excel, as well as pasted text.
- Export to Excel, and a neat one-button PDF for printing.
- Must stay smooth on long lists (100 lines and more).
- Tell the visitor what is happening if anything takes time.

- Build in stages: paste first, then uploads, then exports, then extras. Do not cut scope.
- Explain each decision and its reason before acting. Do not assume silently.
- Use the lightest approach that stays smooth.

## Suggested in the 31 December plan
The user called that plan good enough for a first version.
- Spaces and small letters are fixed and counted as **valid**, with a small "cleaned" note. "Unusual" is only for odd content.
- No fake waiting time. Show progress only when a job really takes a moment, plus a "How we checked this" view on each result.
- One responsive page, not two separate versions.
- Stages and tools: see `09-build-plan.md`.

## Measured
A trial checker took about 0.1 ms for 100 lines, 10 ms for 10,000 and 95 ms for 100,000 on the user's Mac. This is checking only. Drawing results on screen is slower, so long lists should be shown in parts.

## Watch out
- The allowed year must come from the visitor's date, not be typed into the code. The deadline falls on the first day of 2027.
- In exports, text starting with `=`, `+`, `-` or `@` must be stored as plain text, so Excel does not run it as a formula.

## Design (31 December 2026)

What the user said after seeing three designs:
- Leaning towards "Familiar": cleaner and better.
- It was not visual enough. Rows should open when clicked and be easier to understand.
- Liked the clear visual separation in "Side by side", but found that design boring.
- Wants FileSure's own website style, and a page that adapts to every screen.

Design 4, "Familiar, improved" (`design/options/4-familiar-improved.html`), answers this. **Approved by the user on 31 December 2026: "I like the way it is presented... Build it."**

| Change | Reason |
|---|---|
| Large count boxes, which also filter the list | The separation they liked in "Side by side" |
| Thin green, orange and red bar | Shows the health of a list at a glance |
| Each row says what the number is in words | Understandable without opening it |
| A row opens into coloured parts with meanings | Taken from "Number explained" |
| The exact wrong character is marked | The brief asks what is wrong, not only that it is wrong |
| Suggested correction has "Fix it" and "Copy" buttons, and is never applied without a click | The user asked for an instant fix. It is still a guess, so the person decides and can undo |
| On a phone, the parts stack downwards | Six parts side by side would be too small to read |

## Stage 1 build (31 December 2026)

Asked for by the user:
- **Fix button.** One click corrects the number in the box and checks it again. "Undo" puts the old text back.
- **One indicator per row.** The tick and the word "Valid" said the same thing. Only the icon stays, and the count boxes show what each icon means. Screen readers still hear the word.
- **Shorter lists on a phone.** A closed row is the number and one short reason. An open row shows one coloured strip with meanings in two columns.

Choices made while building:
| Choice | Reason |
|---|---|
| A fix is offered only if the corrected number passes every check | Never swap one mistake for another |
| UK offers both UR and UT | Uttarakhand really uses both |
| No fix for a missing or extra digit | We cannot know which digit it is |
| A fixed row stays in view under "Not valid" until the filter changes | Otherwise it vanishes when clicked |
| 50 rows drawn at a time | Keeps thousands of lines smooth |
| No upload button yet | A button that does nothing would confuse people. It comes in stage 2 |
| Text beside a number is named under "Also on this line, not checked" | Nothing is dropped silently |
| Three code files: lists, rules, page | Rules can be tested alone, and each is easy to explain |
| Fonts load from Google | Simple. The pasted list is never sent. Can be self-hosted before going online |

Tests: 228 checks pass, and 12,458 real CINs are all judged valid. In the browser, on the user's Mac, 10,000 lines took about 0.17 seconds. Testing also found and fixed a freeze on huge junk text.

## Animation (31 December 2026)

The user asked for results to unfold quickly instead of appearing at once, because seeing the work happen builds trust.
- Rows unfold one after another, the icon lands last, the four counts go up, and the coloured parts appear from left to right. A short list takes about one second.
- The results are real and ready before the movement starts. The page never says it is "researching" or "looking up" a company, because it only checks the format. A false claim would lose the trust this is meant to build.
- Full movement plays on Check, paste, example and upload. While typing, only new rows move. After a fix, only that icon and the counts move.
- People who switch movement off on their device see the results at once.

## Versions (31 December 2026)

The user asked for each step to be kept separately, so progress is visible and can be undone. Each stage is a working copy in `versions/` and a Git tag (`v1`, `v2`...). Use `node tools/save-version.js 3-file-uploads` to save the next one.

## Stage 2 build: file uploads (31 December 2026)

| Choice | Reason |
|---|---|
| Upload button, and drop a file anywhere on the page | Both are familiar |
| The file is opened inside the browser | Client lists are private, and no server is needed |
| The page finds the CIN and LLPIN columns by itself, says which it used, and lets people change it | Nobody should prepare a file first, and nothing is hidden |
| Client codes such as CUS1001 have the same shape as an LLPIN, so a column of them is used only if it is named LLPIN or nothing better exists | Otherwise ordinary codes would be checked by mistake |
| Numbers go into the same box as pasted text | One way of checking, so Fix and Undo work the same |
| Results say "row 7" or "cell D7" of the file | Easy to find the mistake in Excel |
| The kind of file is read from its contents, not its name | Many ".xls" downloads are really web pages |
| Changing the column after fixes asks first | Fixes would be lost |
| Limits: 30 MB and 2,00,000 numbers, and the page says so if they are passed | Keeps the browser from freezing |
| PDF, Word, locked, damaged and empty files each get their own message | The visitor learns what to do next |
| Progress text only for files over about 200 KB | Smaller ones are ready at once |

Tested with 20 sample files. A 10,000-row Excel file took about 0.6 seconds on the user's Mac.

## Order of the animation (31 December 2026)

The user pointed out that counts still climbing while the finished rows were already visible looked fake. Now the counts and the bar finish first, and only then does the list unfold. This takes about 1.3 seconds for a short list.

## Stage 3 build: exports (31 December 2026)

| Choice | Reason |
|---|---|
| Excel, PDF, CSV, Print and Copy sit in one row above the list | Everything for taking results away is in one place |
| The file holds what is on screen: with a filter on, only those results are saved, and the label says so | A person can send just the wrong numbers to a client |
| Every file is built from the same table | They cannot disagree |
| Excel has filters, a fixed heading row, coloured results, and a second sheet with the date and counts | Ready to sort and send |
| All Excel cells are stored as text. In CSV and copied text, anything starting with = + - or @ gets a ' in front | Pasted text cannot run as a formula in Excel |
| A corrected number is marked, with the number first entered beside it | Honest record |
| PDF and print leave out three less useful columns | Paper is narrow |
| PDF stops at 5,000 results and asks first. Excel holds all of them | A longer PDF is slow and nobody reads it |
| The Excel and PDF tools load only when clicked | The page stays light |
| Every file except CSV says that only the format was checked | Nobody should read "Valid" as "the company exists" |

Known limit then: Hindi showed as "?" in the PDF. Solved in version 7.

Measured on the user's Mac: 10,000 results to Excel in about 1 second, 5,000 to PDF in about 2 seconds.

## Version 6: help for every problem (31 December 2026)

The user asked for a list of everything that can go wrong, then to fix it, and for one page that shows each problem, its solution and how it looks. That page is `11-solutions.html`.

| Choice | Reason |
|---|---|
| "Fix all" uses only look-alike characters and known wrong codes with one answer | These are the safe ones. A list of 200 should not need 200 taps |
| A dropped zero, a doubled character or swapped parts are offered inside the row, one at a time | Likely, but not sure. Each needs a look at the document |
| "Undo all" and "Undo clear" | A slip should cost nothing |
| A wrong number can be typed again inside its row | No searching in a long list |
| Headings, "NA" and totals are listed apart, not counted as wrong | A good list should not look bad, and nothing is dropped silently |
| Company names appear in each row and in all downloads | People know clients by name, not by number |
| 123456 and AAA-0000 are "Unusual", not "Not valid" | They look made up, but could be real |
| The same company with two CINs is pointed out, not merged | It can be an old and a new number. The visitor decides |
| A link to the ministry's site under the results | Only its records can show if a company exists |
| Dots, slashes and underscores are cleaned if exactly a CIN remains | They change nothing in the number |

The solutions page draws its rows with the same code as the real page (`js/rows.js`), so the two cannot differ.

## Version 7: nothing left open, and stage 4 (31 December 2026)

The user asked why some problems were still marked "not built" or "not tested". All 12 missing things were built, and 42 of the 43 untested ones were tried. Only a real phone is left, because the page must be online first.

| Choice | Reason |
|---|---|
| All sheets with a clear CIN or LLPIN column are read together, and each row names its sheet | Asking first would add a step. One sheet can still be chosen |
| Hidden rows are read, with one tap to leave them out. Hidden sheets are left out, with a note | A filter hides rows people still care about. A hidden sheet is usually old |
| The Excel download also holds the visitor's own sheets with four columns added | They asked for "the same file back". Colours and formulas are not copied, because the light tools cannot do that |
| Search appears only above 20 numbers | A short list needs no search |
| The list comes back after a refresh, from this tab only | The browser drops it when the tab is closed or Clear is pressed, so nothing stays on a shared computer |
| The Link button puts the numbers in the part of the address after `#` | Browsers do not send that part to a server. Names are left out. About 80 numbers fit |
| Hindi and other scripts are drawn as pictures in the PDF | A font for every Indian script would make the page many times heavier |
| Long PDFs are split into parts of 5,000, after asking | One huge PDF freezes the browser |
| For a company from a year after our lists, an unknown code is "Unusual" | The ministry may have added it. In 2026 our list is complete, so it stays "Not valid" |
| The button that opens the ministry's site also copies the number | We found no direct link to one company's record. The site may ask for a sign-in |
| Word files (.docx) are read, and paragraphs without a number are left out | Lawyers work in Word. A contract has hundreds of lines without a number |
| PDF files are still not read | A PDF reader is far larger than the whole page. Copy and paste works |
| A help list under the results explains the three results, state, industry code and old numbers | People may read "Not valid" as "fake", or "Unusual" as "fraud" |

**Tested** with `tests/browser-tests.js` in real Chrome: files, saving, keyboard, screen reader names, zoom to 400%, widths from 320 to 1,024, no internet, a slowed computer and 2,00,000 numbers. The Excel download was opened in Microsoft Excel and Apple Numbers, and the page was opened in Safari.

**Not tested:** a real phone, the browser inside WhatsApp, Google Sheets, and a blind person using the page.

## Version 8: easier to understand for a newcomer (31 December 2026)

The user asked that someone opening the project for the first time should understand it.

| Choice | Reason |
|---|---|
| `page.js` (800 lines) became `page.js`, `upload.js`, `save.js` and `memory.js` | One job per file. The helpers get a short list of functions from the page and nothing else |
| Folders stay as they were | Each already has one purpose. Moving them would break links for no gain |
| `README.md` has a picture, a diagram, and one number followed from start to end | It answers the first questions without opening the code |
| The chat is exported by a small program | It copies every message word for word. The raw history also holds printed command results and private details, so those are left out, and the top of the file says so |

All 628 rule checks and 96 browser checks passed after the split.

## Online, and the solutions page (31 December 2026)

The user put the page online with Vercel, and asked how a visitor with only that one link would find the solutions page.

| Choice | Reason |
|---|---|
| A link at the bottom of the main page, and a link back | The page already existed online, but nothing led to it |
| It stays a separate page | It is long. Most visitors only want to check a list |

## Version 9: two problems the user found (1 January 2027)

| Problem | What was wrong | Now |
|---|---|---|
| The list was blank for a moment on a phone | The list waited 0.65 seconds for the counts to finish | Same order, counts first. The list starts after 0.2 seconds and a short list is complete in about 0.7 |
| 00000 was accepted as an industry code | The AI had written "00000 is fine" without any proof | Unusual, not "Not valid", because no official rule forbids it. 99999 stays valid, because real companies have it |
