# 12. What FileSure asked for, and where it stands

Checked against the brief on 31 December 2026. **Send by Friday 1 January 2027, 11:59 pm India time**, from the "Send your work" tab at careers.filesure.in/project/send. Open it through the link in FileSure's email.

## The page
| Asked for | State | Where |
|---|---|---|
| Paste a list, one number per line | Done | Box at the top |
| Valid or not, and exactly what is wrong | Done | Reason in each row, wrong character marked |
| Company or LLP | Done | Open row |
| Listed or unlisted | Done | Open row. An LLPIN does not hold this, and the page says so |
| State | Done | The same |
| Year of incorporation | Done | "Year started" |
| Company type | Done | All 12 codes |
| Clear the first time, without instructions | Done, but nobody new has tried it | "Try an example" button |
| Good layout, type, spacing and colour | Done | FileSure's own style, `design/style-guide.md` |
| Works on phone and laptop | Done on a laptop at phone sizes | **To do: try a real phone** |
| Empty, wrong and very long input | Done | `10-problem-list.md` |

## What to send
| Asked for | State | Who |
|---|---|---|
| 1. Live link that opens for anyone | **To do:** switch on GitHub Pages | User, then test it |
| 2. Public GitHub repository with all code | Done | |
| 3. Full AI chats as Markdown in `ai-chats/` | This Claude Code chat is exported. **Export again at the very end** | AI |
| 3. Any chat in another app about this task | **To do, only if there is one:** share link and Markdown export | User |
| 4. Video, about 5 minutes, 10 at most | **To do:** screen shared, camera on, not read from a script | User |

A share link is only asked for Claude.ai and ChatGPT chats. For Claude Code the exported file is enough.

## The video should show
1. What was built, by using the page like a customer
2. How the parts connect: one example from input to result, what could go wrong, how to check it
3. Decisions, and what was decided against
4. How the AI was steered, and where its direction was changed
5. One real thing the AI got wrong
6. How it was noticed and fixed

Facts to look up while preparing: `README.md` (points 2 and 3), `08-product-decisions.md` (3), the chat in `ai-chats/` (4 to 6), `07-sources-and-confidence.md` (5). Do not write a script.

## Points
AI steering 35, system architecture 20, functionality 20, presentation 15, design 10. Without the chats and the video, nothing is reviewed.
