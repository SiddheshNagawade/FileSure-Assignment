# 5. LLPIN format

LLPIN stands for Limited Liability Partnership Identification Number. An LLP is a partnership where partners are not personally liable for all the debts. LLPs are registered under the LLP Act, 2008, not the Companies Act, so they get an LLPIN and not a CIN.

## Structure: `AAA-1234`
| Part | Kind | Example | Meaning |
|---|---|---|---|
| Series | 3 letters | AAA | Which batch of numbers |
| Hyphen | - | - | Only a separator |
| Serial | 4 digits | 1234 | Position in the batch |

**7 characters** without the hyphen, 8 with it. Pattern for code, after removing spaces and hyphens: `^[A-Z]{3}\d{4}$`.

## What it tells you: almost nothing
| Question from the brief | Answer for an LLPIN |
|---|---|
| Company or LLP | LLP |
| Listed or unlisted | Not applicable. LLPs have no shares to list |
| State | Not in the number |
| Year | Not in the number |
| Company type | Limited Liability Partnership |

The page should say **"Not part of an LLPIN"**, not leave a blank. A blank looks like a bug.

## How the series works
Rule 14(2) of the LLP Rules, 2009 says LLPINs are given in "one consecutive series". The letters move forward over time:

| LLPIN | Registered |
|---|---|
| ACR-4560 | 18 September 2025 |
| ACT-6033 | 17 December 2025 |
| ACV-9273 | 2 March 2026 |
| ADB-9553 | 5 September 2026 |
| ADC-9845 | 6 October 2026 |
| ADE-0199 | 12 November 2026 |

- Letters far beyond this, such as ZZZ-9999, have the right shape but have not been reached. Warn, do not reject. The page warns above ADZ. From 2028 the limit moves up by 14 letters a year, a little faster than the pace above.
- You could roughly guess the year from the letters. **Do not show a guess as fact.**

## False claims found online
- One site says LLPINs contain a state code (DL or HR). They do not.
- One site gives the format as `AA-NNNNNN`. Real numbers do not look like that.
- One guide says 10 characters. It is 7.

## Similar numbers people may paste
| Number | Belongs to | Shape |
|---|---|---|
| FCRN | Foreign company with a branch in India | F and five digits, such as F01234 (from one guide, not official) |
| FLLPIN | Foreign LLP in India | Exact shape not confirmed. The page checks it like an LLPIN |
| DIN | A director (a person) | 8 digits |
| PAN | Any taxpayer | 10 characters: 5 letters, 4 digits, 1 letter |
| GSTIN | GST registration | 15 characters, starts with 2 digits |

A helpful page says "This looks like a PAN, not a CIN or LLPIN".
