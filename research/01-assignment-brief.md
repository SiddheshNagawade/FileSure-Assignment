# 1. The assignment

Source: the brief on careers.filesure.in/project, pasted by the user on 29 Dec 2026.

## The task
Build a web page where someone pastes a list of CINs and LLPINs, one per line. For each one, show:

1. Valid or not, and if not, exactly what is wrong
2. Company or LLP
3. Listed or unlisted
4. State
5. Year of incorporation
6. Company type (public, private, one-person, government and so on)

Put it online on a free host. Design it as if it were going live on filesure.in tomorrow. The users are CAs, lawyers and business owners.

## Deadline and effort
Friday 1 January 2027, 11:59 pm India time. They expect about 3 hours of work.

## Scoring (100 points)
| Area | Points | What it means for us |
|---|---|---|
| AI steering | 35 | Clear asks, good context, catching the AI's mistakes |
| System architecture | 20 | Simple parts that connect cleanly |
| Functionality | 20 | They will paste in tricky numbers |
| Presentation | 15 | The video |
| Design | 10 | Clear the first time, good on phone and laptop |

They also look at what the page shows when the input is **empty, wrong or very long**.

## What to send
1. **Live link.** Opens for anyone, no sign-in.
2. **Public GitHub repository** with all the code.
3. **Full AI chats**, unedited, as Markdown files in a folder named `ai-chats`. Every chat counts, including this research one. Use an export, never a rewrite by the AI. Claude.ai and ChatGPT chats also need a share link. Claude Code only needs the export. Check that your own messages show in full.
4. **Video**, about 5 minutes, 10 at most. Screen shared, camera on, not read from a script.

Without the chats and the video, the project is not reviewed.

## What the video should cover
- What you built, by using the page
- One example traced from input to result, what could go wrong, and how you would check it
- Decisions made, and what you decided against
- How you steered the AI, one real thing it got wrong, and how you fixed it

`07-sources-and-confidence.md` lists real AI and web mistakes found during this research.

## Next round
A 30 minute video call. They ask you to change something on your own page, live. So the code must stay simple enough for you to explain.

## Left open by the brief
- It does not ask for the industry code to be explained. Showing it is a small extra.
- It does not say how to treat numbers with the right shape but odd content. See document 6.
- It says "valid". Our page can check only the **format**. It cannot tell whether the company exists.
