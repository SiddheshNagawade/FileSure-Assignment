# 6. Edge cases and rules

The three results below were agreed by the user on 31 Dec 2026. The detailed rules are still suggestions. Ready test numbers are in `data/test-cases.json`.

## Main idea: three results, not two
| Result | When | Example |
|---|---|---|
| **Valid format** | Every part follows the rules | L17110MH1973PLC019786 |
| **Valid, but unusual** | Right format, odd content that can still be real | A one person company dated 1995 |
| **Not valid** | Breaks a rule. Say which part, and why | A 20-character CIN |

Always add one honest line on the page: **"We check the format. This does not confirm the company exists or is active."**

## Step 1: Clean the input (accept it, do not complain)
| What people paste | What to do |
|---|---|
| Small letters | Change to capitals |
| Spaces, tabs or hyphens inside a number | Remove |
| Invisible characters from PDF or Excel | Remove |
| `CIN:` or `LLPIN -` in front, or `1.` numbering | Remove the label |
| Commas or semicolons at the end, or several numbers on a line | Split |
| Empty lines | Skip, do not show as errors |
| Headings, "NA", totals, page numbers, Excel errors | Skip, but list them apart with the reason |
| A number inside a web address, file name, stars or slashes | Find it |
| A number broken over lines | Join it |
| LLPIN without a hyphen | Accept, show it with the hyphen |
| The same number twice | Show both, mark the repeat |

Always show what the person typed next to the cleaned number.

## Step 2: Decide what it is
1. Matches 3 letters and 4 digits: LLPIN.
2. Shaped like a PAN, GSTIN, DIN or FCRN: name it and explain.
3. Starts with L or U and is roughly 18 to 24 characters: treat as a CIN and find the mistake.
4. Anything else: "Not recognised as a CIN or LLPIN".

## Step 3: Check each part of a CIN
| Part | Not valid | Unusual, only warn |
|---|---|---|
| Length | Not 21 characters. Say how many there are | |
| Listing | Not L or U | L with a private type (PTC, OPC, FTC, ULT, GAT), NPL or GAP |
| Industry | Anything but 5 digits | 00000. 99999 is fine, real companies have it |
| State | Not one of the 47 codes | An unknown code in a year after our list (2027 or later). A 2026 code (DC, UW, MR, ME, WR) with a year before 2026 |
| Year | Not 4 digits, in the future, or before 1850 | |
| Type | Not one of the 12 codes | An unknown code in a year after our list. OPC with a year before 2014. Another private type before 1913 |
| Registration | Anything but 6 digits | 000000, 123456, 654321, or one digit six times |

**Report every problem in a number, not just the first.** If the length is wrong, say that first, because the other parts have shifted.

## Look-alike letters
Scans often swap O and 0, I or L and 1, S and 5, B and 8. We know which places must be letters and which must be digits, so we can say: "Character 6 is the letter O. Did you mean zero?" **Suggest, never fix silently.** This is a legal ID.

Every problem we could think of, with its solution, is in `10-problem-list.md` and `11-solutions.html`.

## Mistakes a strict checker would make
These are all real or possible, so do not reject them:

1. State codes DC, UW, MR, ME, WR, TS, OD, UT and LH.
2. A Telangana company with a year before 2014.
3. A registration number that does not fit the year.
4. An industry code that is not in NIC 2008, or does not match the business.
5. Company years in the 1800s.
6. A public company that is unlisted.
7. A listed letter on a government company. ONGC is `L74899DL1993GOI054155`.
8. An OPC with an old year. A company may have converted later. No real example was found, so warn only.

## Is "listed" reliable?
Mostly. L and U follow the ministry's record when the CIN was issued. Since April 2021, companies that list only their debt (loans taken from investors) are generally not counted as "listed" in law. So an L on a private company is odd, but older records may have it.

## Page states to design
| Situation | Suggested behaviour |
|---|---|
| Empty | Short explanation and a "Try an example" button |
| All wrong | Calm message, each line explained, no wall of red |
| Mixed | Summary first: "12 valid, 2 unusual, 3 not valid" |
| Very long | Stay fast with thousands of lines, allow filtering and download |
| One very long line of junk | Shorten it on screen, never break the layout |
| Phone | Cards, not a wide table |

## Privacy
Everything can run in the visitor's browser with no server. Then the pasted list never leaves their computer, which CAs and lawyers will care about.
