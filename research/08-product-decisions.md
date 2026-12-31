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
