# 10. Everything that can go wrong

425 problems that can happen in real life. The pasted numbers and the tables were really run through the checker. This page is made by `node tests/try-problems.js` from `tests/problems.js`, so do not edit it by hand.

**To see each one on screen, with its solution, open `11-solutions.html` in a browser.**

| State | How many |
|---|---|
| ✅ Handled | 406 |
| 🚫 Cannot be known | 18 |
| ⬜ Needs a real phone | 1 |

**What the states mean**
- **Handled:** the page gives the result we want.
- **Cannot be known:** the number looks perfect. Only the ministry's records could show the problem.
- **Needs a real phone:** possible once the page is online.

The numbers are only examples. Nothing here is a claim about a real company.

## Fixed in version 6
1. Company names stay beside the numbers, on the page and in every download.
2. A zero that Excel removed is offered back.
3. A number is found inside a web address, a file name, stars or slashes.
4. A number broken over several lines is joined.
5. Headings, "NA" and totals no longer count as "Not valid". They are listed apart.
6. Common wrong codes, such as PVT or MU, get a one-tap fix.
7. Made-up numbers, such as 123456 or AAA-0000, are marked "Unusual".

## Finished in version 7
All 12 missing things were built, and 42 of the 43 untested ones were tried in real programs. The tests are in `tests/browser-tests.js`. They also found and fixed a crash on files with more than about 1,00,000 numbers.

## Still open
A real phone, held in the hand. This needs the page online first.

## Nothing there, or not a number at all
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 1 | Nothing pasted | (empty) | Skipped. | ✅ Handled |
| 2 | Only spaces, tabs or empty lines | (empty) | Skipped. | ✅ Handled |
| 3 | Empty lines between numbers | `L17110MH1973PLC019786 ⏎  ⏎  ⏎ U72900KA2008PTC046…` | Valid, Valid. | ✅ Handled |
| 4 | A company name in place of the number | `Reliance Industries Limited` | Not valid. This is text, not a number. A CIN has 21 characters, and an LLPIN has 7. | ✅ Handled |
| 5 | A heading copied with the list | `CIN` | Skipped. Listed as “a heading”. | ✅ Handled |
| 6 | A longer heading | `Corporate Identity Number` | Skipped. Listed as “a heading”. | ✅ Handled |
| 7 | A table heading row | `Sr No ⇥ Company ⇥ CIN` | Skipped. Listed as “a heading”. | ✅ Handled |
| 8 | "NA" where the number is unknown | `NA` | Skipped. Listed as “no number given”. | ✅ Handled |
| 9 | "N/A" | `N/A` | Skipped. Listed as “no number given”. | ✅ Handled |
| 10 | "Nil" | `nil` | Skipped. Listed as “no number given”. | ✅ Handled |
| 11 | A dash for "none" | `-` | Skipped. | ✅ Handled |
| 12 | A row of dashes as a divider | `--------------------` | Skipped. | ✅ Handled |
| 13 | "Not available" | `Not available` | Skipped. Listed as “no number given”. | ✅ Handled |
| 14 | "Applied for" or "Pending" | `CIN applied for` | Skipped. Listed as “no number given”. | ✅ Handled |
| 15 | A question mark | `???` | Skipped. Listed as “no number given”. | ✅ Handled |
| 16 | A single letter | `L` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 17 | Only the zero that Excel shows for an empty link | `0` | Skipped. Listed as “no number given”. | ✅ Handled |
| 18 | A total row at the bottom | `Total: 25` | Skipped. Listed as “a total”. | ✅ Handled |
| 19 | Page numbers from a PDF | `Page 1 of 3` | Skipped. Listed as “a page number”. | ✅ Handled |
| 20 | A whole sentence | `Please check these companies and tell me` | Not valid. This is text, not a number. A CIN has 21 characters, and an LLPIN has 7. | ✅ Handled |
| 21 | Text in Hindi | `कंपनी पहचान संख्या` | Not valid. This is text, not a number. A CIN has 21 characters, and an LLPIN has 7. | ✅ Handled |
| 22 | Only emoji | `👍👍` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |

## Wrong length
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 23 | Last digit missed while copying | `L17110MH1973PLC01978` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The registration number has 5 digits. It needs 6. | ✅ Handled |
| 24 | First letter missed while copying | `17110MH1973PLC019786` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The first letter is missing. It must be L (listed) or U (u… | ✅ Handled |
| 25 | First and last both missed | `17110MH1973PLC01978` | Not valid. 2 characters missing. It has 19, and a CIN needs 21. The first letter is missing. It must be L (listed) or U (… | ✅ Handled |
| 26 | Several digits missing at the end | `L17110MH1973PLC01` | Not valid. 4 characters missing. It has 17, and a CIN needs 21. The registration number has 2 digits. It needs 6. | ✅ Handled |
| 27 | Only the first half | `L17110MH1973` | Not valid. 9 characters missing. It has 12, and a CIN needs 21. | ✅ Handled |
| 28 | Only the last half | `PLC019786` | Not valid. This is only the end of a CIN. The first 12 characters are missing. | ✅ Handled |
| 29 | One digit typed twice | `L171100MH1973PLC019786` | Not valid. 1 character too many. It has 22, and a CIN needs 21. The industry code has 6 digits. It needs 5. Offers a correction. | ✅ Handled |
| 30 | One extra digit at the end | `L17110MH1973PLC0197860` | Not valid. 1 character too many. It has 22, and a CIN needs 21. The registration number has 7 digits. It needs 6. | ✅ Handled |
| 31 | One extra letter at the end | `L17110MH1973PLC019786X` | Not valid. “X” at the end does not belong. A CIN has 21 characters. Offers a correction. | ✅ Handled |
| 32 | Industry code has 4 digits | `L1711MH1973PLC019786` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The industry code has 4 digits. It needs 5. | ✅ Handled |
| 33 | Industry code has 3 digits | `L171MH1973PLC019786` | Not valid. 2 characters missing. It has 19, and a CIN needs 21. The industry code has 3 digits. It needs 5. | ✅ Handled |
| 34 | State has 1 letter | `L17110M1973PLC019786` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The state code has 1 letter. It needs 2. | ✅ Handled |
| 35 | State has 3 letters | `L17110MAH1973PLC019786` | Not valid. 1 character too many. It has 22, and a CIN needs 21. The state code has 3 letters. It needs 2. Offers a correction. | ✅ Handled |
| 36 | State code left out | `L171101973PLC019786` | Not valid. 2 characters missing. It has 19, and a CIN needs 21. The state code is missing. It must be 2 letters. | ✅ Handled |
| 37 | Year has 2 digits | `L17110MH73PLC019786` | Not valid. 2 characters missing. It has 19, and a CIN needs 21. The year has 2 digits. It needs 4. | ✅ Handled |
| 38 | Year has 3 digits | `L17110MH197PLC019786` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The year has 3 digits. It needs 4. | ✅ Handled |
| 39 | Year has 5 digits | `L17110MH19733PLC019786` | Not valid. 1 character too many. It has 22, and a CIN needs 21. The year has 5 digits. It needs 4. Offers a correction. | ✅ Handled |
| 40 | Year left out | `L17110MHPLC019786` | Not valid. 4 characters missing. It has 17, and a CIN needs 21. The year is missing. It must be 4 digits. | ✅ Handled |
| 41 | Type has 2 letters | `L17110MH1973PL019786` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The company type has 2 letters. It needs 3. | ✅ Handled |
| 42 | Type has 4 letters | `L17110MH1973PLCC019786` | Not valid. 1 character too many. It has 22, and a CIN needs 21. The company type has 4 letters. It needs 3. Offers a correction. | ✅ Handled |
| 43 | Type left out | `L17110MH1973019786` | Not valid. 3 characters missing. It has 18, and a CIN needs 21. The company type is missing. It must be 3 letters. | ✅ Handled |
| 44 | Registration number has 5 digits, because Excel dropped a zero | `L17110MH1973PLC19786` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The registration number has 5 digits. It needs 6. Offers a correction. | ✅ Handled |
| 45 | Registration number has 1 digit, because Excel dropped five zeros | `L99999MH1863PLC2` | Not valid. 5 characters missing. It has 16, and a CIN needs 21. The registration number has 1 digit. It needs 6. Offers a correction. | ✅ Handled |
| 46 | Registration number left out | `L17110MH1973PLC` | Not valid. 6 characters missing. It has 15, and a CIN needs 21. The registration number is missing. It must be 6 digits. | ✅ Handled |
| 47 | One missing in one part and one extra in another, so the length looks right | `L1711MH1973PLC0197866` | Not valid. The industry code has 4 digits. It needs 5. The registration number has 7 digits. It needs 6. | ✅ Handled |
| 48 | The same number pasted twice with no gap | `L17110MH1973PLC019786L17110MH1973PLC019786` | Valid, Valid. | ✅ Handled |
| 49 | Two different numbers with no gap | `L17110MH1973PLC019786U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |

## First letter (listed or unlisted)
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 50 | Another letter | `X17110MH1973PLC019786` | Not valid. The first letter is X. It must be L (listed) or U (unlisted). | ✅ Handled |
| 51 | P, thinking it means private | `P72900KA2008PTC046374` | Not valid. The first letter is P. It must be L (listed) or U (unlisted). | ✅ Handled |
| 52 | The number 1 in place of L | `117110MH1973PLC019786` | Not valid. Character 1 is the number 1. It should be a letter. Offers a correction. | ✅ Handled |
| 53 | The number 0 in place of U | `072900KA2008PTC046374` | Not valid. Character 1 is the number 0. It should be a letter. Offers a correction. | ✅ Handled |
| 54 | The letter I in place of L | `I17110MH1973PLC019786` | Not valid. The first letter is I. It must be L (listed) or U (unlisted). Offers a correction. | ✅ Handled |
| 55 | V in place of U, from a scan | `V72900KA2008PTC046374` | Not valid. The first letter is V. It must be L (listed) or U (unlisted). Offers a correction. | ✅ Handled |
| 56 | A small l, which looks like 1 or I | `l17110mh1973plc019786` | Valid. | ✅ Handled |
| 57 | Both letters | `LU17110MH1973PLC019786` | Not valid. 1 character too many. It has 22, and a CIN needs 21. The first letter has 2 letters. It needs 1. Offers a correction. | ✅ Handled |
| 58 | Listed, but a private company | `L72900KA2008PTC046374` | Unusual. It says listed, but this type of company is normally unlisted. | ✅ Handled |
| 59 | Listed, but a one person company | `L72900KA2018OPC046374` | Unusual. It says listed, but this type of company is normally unlisted. | ✅ Handled |
| 60 | Listed, but not for profit | `L91990DL1920NPL008223` | Unusual. It says listed, but this type of company is normally unlisted. | ✅ Handled |
| 61 | Listed, but a private company with a foreign parent | `L72900DL2017FTC324034` | Unusual. It says listed, but this type of company is normally unlisted. | ✅ Handled |
| 62 | Listed, but a private unlimited company | `L21012KA1995ULT018250` | Unusual. It says listed, but this type of company is normally unlisted. | ✅ Handled |
| 63 | Listed, but a private guarantee company | `L91110JH1935GAT000071` | Unusual. It says listed, but this type of company is normally unlisted. | ✅ Handled |
| 64 | Listed, but a public guarantee company, which has no shares to trade | `L91110JH1935GAP000071` | Unusual. It says listed, but this type of company is normally unlisted. | ✅ Handled |
| 65 | Unlisted, but a public company. This is normal | `U17110MH1973PLC019786` | Valid. | ✅ Handled |
| 66 | Listed government company. This is normal | `L74899DL1993GOI054155` | Valid. | ✅ Handled |

## Industry code (5 digits)
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 67 | A letter inside | `L17A10MH1973PLC019786` | Not valid. Character 4 is the letter A. It should be a digit. | ✅ Handled |
| 68 | The letter O for zero | `L1711OMH1973PLC019786` | Not valid. Character 6 is the letter O. Did you mean zero? Offers a correction. | ✅ Handled |
| 69 | All zeros | `U00000KA2008PTC046374` | Unusual. The industry code is all zeros. | ✅ Handled |
| 70 | 99999, a real catch-all code | `L99999MH1863PLC000002` | Valid. | ✅ Handled |
| 71 | A code that is not in the 2008 list. Older companies have these | `U67120KA2008PTC046374` | Valid. | ✅ Handled |
| 72 | A code that does not match the business. Reliance has a textile code | `L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 73 | A dot, as printed in the official list | `U62.01KA2008PTC046374` | Not valid. Character 4 is “.”. It should be a digit. | ✅ Handled |
| 74 | Letters only | `UABCDEKA2008PTC046374` | Not valid. The industry code is ABCDE. It must be 5 digits. | ✅ Handled |

## State code
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 75 | A code that does not exist | `U72900XX2008PTC046374` | Not valid. XX is not a state code. | ✅ Handled |
| 76 | CG for Chhattisgarh | `U58200CG2024PTC015774` | Not valid. CG is not used in CINs. Chhattisgarh is CT. Offers a correction. | ✅ Handled |
| 77 | UK for Uttarakhand | `U72900UK2020PTC011851` | Not valid. UK is not used in CINs. Uttarakhand is UR or UT. Offers a correction. | ✅ Handled |
| 78 | UA, the old short form of Uttarakhand | `U72900UA2005PTC011851` | Not valid. UA is not used in CINs. Uttarakhand is UR or UT. Offers a correction. | ✅ Handled |
| 79 | LA for Ladakh | `U15490LA2022PTC011306` | Not valid. LA is not used in CINs. Ladakh is LH. Offers a correction. | ✅ Handled |
| 80 | KE for Kerala | `U72900KE2014PTC036915` | Not valid. KE is not used in CINs. Kerala is KL. Offers a correction. | ✅ Handled |
| 81 | MU for Mumbai | `U72900MU2014PTC036915` | Not valid. MU is not used in CINs. Maharashtra is MH. Offers a correction. | ✅ Handled |
| 82 | ND for New Delhi | `U72900ND2014PTC036915` | Not valid. ND is not used in CINs. Delhi is DL. Offers a correction. | ✅ Handled |
| 83 | DE for Delhi | `U72900DE2014PTC036915` | Not valid. DE is not used in CINs. Delhi is DL. Offers a correction. | ✅ Handled |
| 84 | MG for Meghalaya | `U72900MG2009PTC008357` | Not valid. MG is not used in CINs. Meghalaya is ML. Offers a correction. | ✅ Handled |
| 85 | PU or PJ for Punjab | `U72900PJ2016PTC045607` | Not valid. PJ is not used in CINs. Punjab is PB. Offers a correction. | ✅ Handled |
| 86 | GU for Gujarat | `U72900GU2018PTC104664` | Not valid. GU is not used in CINs. Gujarat is GJ. Offers a correction. | ✅ Handled |
| 87 | BH for Bihar | `U72900BH2021PTC052452` | Not valid. BH is not used in CINs. Bihar is BR. Offers a correction. | ✅ Handled |
| 88 | PC for Puducherry | `U72900PC2021PTC008758` | Not valid. PC is not used in CINs. Puducherry is PY. Offers a correction. | ✅ Handled |
| 89 | IN for India | `U72900IN2014PTC036915` | Not valid. IN is not a state code. | ✅ Handled |
| 90 | GST number for the state, such as 27 | `L1711027 1973PLC019786` | Not valid. Character 7 is the number 2. It should be a letter. Character 8 is the number 7. It should be a letter. | ✅ Handled |
| 91 | Two letters swapped, HM for MH | `L17110HM1973PLC019786` | Not valid. HM is not a state code. Offers a correction. | ✅ Handled |
| 92 | The number 0 in OR or OD | `U729000R2019FTC031336` | Not valid. Character 7 is the number 0. It should be a letter. Offers a correction. | ✅ Handled |
| 93 | A wrong code that is still a real state | `U72900KL2008PTC046374` | Valid. | 🚫 Cannot be known |
| 94 | Telangana, with a year before the state existed. This is real | `U72200TG2005PTC046374` | Valid. | ✅ Handled |
| 95 | Old and new codes for the same state, OR and OD | `U72900OR2019FTC031336 ⏎ U85490OD2025PTC047974` | Valid, Valid. | ✅ Handled |
| 96 | A new 2026 code on a 2026 company | `U86100ME2026PTC476155` | Valid. | ✅ Handled |
| 97 | A new 2026 code on an older company | `U86100ME2010PTC476155` | Unusual. It says 2010, but the code ME began in 2026. | ✅ Handled |
| 98 | ME thought to be Meghalaya | `U01116ME2009PTC008357` | Unusual. It says 2009, but the code ME began in 2026. | ✅ Handled |
| 99 | CH thought to be Chhattisgarh. It is Chandigarh | `U72900CH2013FTC034571` | Valid. | ✅ Handled |
| 100 | A brand new state code that the ministry starts after our list was made | `U72900KB2027PTC046374` | Not valid. KB is not a state code. The year 2027 is in the future. | ✅ Handled |

## Year
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 101 | In the future | `U72900KA2031PTC046374` | Not valid. The year 2031 is in the future. | ✅ Handled |
| 102 | Next year | `U72900KA2027PTC046374` | Not valid. The year 2027 is in the future. | ✅ Handled |
| 103 | This year | `U72900KA2026PTC046374` | Valid. | ✅ Handled |
| 104 | Before company law existed | `U72900KA1700PTC046374` | Not valid. The year 1700 is too early. Company registration in India began in 1850. | ✅ Handled |
| 105 | 0000 | `U72900KA0000PTC046374` | Not valid. The year 0000 is too early. Company registration in India began in 1850. | ✅ Handled |
| 106 | Two digits swapped, 2080 for 2008 | `U72900KA2080PTC046374` | Not valid. The year 2080 is in the future. | ✅ Handled |
| 107 | Two digits swapped, but still possible, 1937 for 1973 | `L17110MH1937PLC019786` | Valid. | 🚫 Cannot be known |
| 108 | The letter O for zero | `U72200TG2O14PTC093412` | Not valid. Character 10 is the letter O. Did you mean zero? Offers a correction. | ✅ Handled |
| 109 | Two letters O for zeros | `U72900KA2OO8PTC046374` | Not valid. Character 10 is the letter O. Did you mean zero? Character 11 is the letter O. Did you mean zero? Offers a correction. | ✅ Handled |
| 110 | Letters l and I for 1 | `L17110MHI973PLC019786` | Not valid. Character 9 is the letter I. Did you mean one? Offers a correction. | ✅ Handled |
| 111 | Financial year, 2008-09 | `U72900KA2008-09PTC046374` | Not valid. 2 characters too many. It has 23, and a CIN needs 21. The year has 6 digits. It needs 4. | ✅ Handled |
| 112 | A very old, real company from 1863 | `L99999MH1863PLC000002` | Valid. | ✅ Handled |
| 113 | A private company dated before private companies existed (1913) | `U72900KA1890PTC046374` | Unusual. It says 1890, but private companies began in 1913. | ✅ Handled |
| 114 | A one person company before 2014 | `U72900KA1995OPC018250` | Unusual. It says 1995, but this type began in 2014. | ✅ Handled |

## Company type
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 115 | PVT for private | `U72900KA2008PVT046374` | Not valid. PVT is not a company type code. Private limited company is PTC. Offers a correction. | ✅ Handled |
| 116 | LTD for limited | `L17110MH1973LTD019786` | Not valid. LTD is not a company type code. Public limited company is PLC. Private limited company is PTC. Offers a correction. | ✅ Handled |
| 117 | PUB for public | `L17110MH1973PUB019786` | Not valid. PUB is not a company type code. Public limited company is PLC. Offers a correction. | ✅ Handled |
| 118 | PCT, two letters swapped | `U72900KA2008PCT046374` | Not valid. PCT is not a company type code. Offers a correction. | ✅ Handled |
| 119 | PLT, one wrong letter | `L17110MH1973PLT019786` | Not valid. PLT is not a company type code. | ✅ Handled |
| 120 | PTE, as used in Singapore | `U72900KA2008PTE046374` | Not valid. PTE is not a company type code. Private limited company is PTC. Offers a correction. | ✅ Handled |
| 121 | LLP inside a CIN | `U72900KA2008LLP046374` | Not valid. LLP is not a company type code. An LLP has an LLPIN, not a CIN. | ✅ Handled |
| 122 | SEC for a Section 8 company | `U91990DL1920SEC008223` | Not valid. SEC is not a company type code. Not-for-profit company is NPL. Offers a correction. | ✅ Handled |
| 123 | GOV for government | `L74899DL1993GOV054155` | Not valid. GOV is not a company type code. Central government company is GOI. Offers a correction. | ✅ Handled |
| 124 | G0I with a zero | `L74899DL1993G0I054155` | Not valid. Character 14 is the number 0. It should be a letter. Offers a correction. | ✅ Handled |
| 125 | 0PC with a zero | `U72900KA20180PC046374` | Not valid. Character 13 is the number 0. It should be a letter. Offers a correction. | ✅ Handled |
| 126 | P1C with a one | `L17110MH1973P1C019786` | Not valid. Character 14 is the number 1. It should be a letter. Offers a correction. | ✅ Handled |
| 127 | Three digits | `L17110MH1973123019786` | Not valid. The company type is 123. It must be 3 letters. | ✅ Handled |
| 128 | A rare but real type | `U72900KA2008ULL046374` | Valid. | ✅ Handled |
| 129 | PTC and PLC mixed up | `U72900KA2008PLC046374` | Valid. | 🚫 Cannot be known |

## Registration number
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 130 | A letter inside | `L17110MH1973PLC01978A` | Not valid. Character 21 is the letter A. It should be a digit. | ✅ Handled |
| 131 | The letter O for zero | `L17110MH1973PLCO19786` | Not valid. Character 16 is the letter O. Did you mean zero? Offers a correction. | ✅ Handled |
| 132 | S for 5 | `L74899DL1993GOI0541S5` | Not valid. Character 20 is the letter S. Did you mean five? Offers a correction. | ✅ Handled |
| 133 | B for 8 | `L17110MH1973PLC0197B6` | Not valid. Character 20 is the letter B. Did you mean eight? Offers a correction. | ✅ Handled |
| 134 | A scan reads 7 as T | `L17110MH1973PLC019T86` | Not valid. Character 19 is the letter T. Did you mean seven? Offers a correction. | ✅ Handled |
| 135 | All zeros | `L17110MH1973PLC000000` | Unusual. The registration number is all zeros. | ✅ Handled |
| 136 | A made-up number, 123456 | `U12345MH2020PTC123456` | Unusual. 123456 looks like a made-up number. | ✅ Handled |
| 137 | All the same digit | `U99999MH2020PTC999999` | Unusual. 999999 looks like a made-up number. | ✅ Handled |
| 138 | A number that looks too new for its year. This is real | `U93090MH1937FTC291521` | Valid. | ✅ Handled |

## Many mistakes together
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 139 | Every part is wrong | `X1711AXX2099ABC01978A` | Not valid. The first letter is X. It must be L (listed) or U (unlisted). Character 6 is the letter A. It should be a digi… | ✅ Handled |
| 140 | Wrong state and future year | `U72900XX2031PTC046374` | Not valid. XX is not a state code. The year 2031 is in the future. | ✅ Handled |
| 141 | Two look-alike letters in different parts | `L1711OMH1973PLCO19786` | Not valid. Character 6 is the letter O. Did you mean zero? Character 16 is the letter O. Did you mean zero? Offers a correction. | ✅ Handled |
| 142 | A look-alike and a wrong state code | `U582OOCG2024PTC015774` | Not valid. Character 5 is the letter O. Did you mean zero? Character 6 is the letter O. Did you mean zero? CG is not used… Offers a correction. | ✅ Handled |
| 143 | Wrong length and a wrong state | `L17110XX1973PLC01978` | Not valid. 1 character missing. It has 20, and a CIN needs 21. XX is not a state code. The registration number has 5 digi… | ✅ Handled |
| 144 | Parts in the wrong order | `MHL171101973PLC019786` | Not valid. The first letter is M. It must be L (listed) or U (unlisted). Character 2 is the letter H. It should be a digi… | ✅ Handled |
| 145 | State and year swapped | `L171101973MHPLC019786` | Not valid. The state and the year are in the wrong order. Offers a correction. | ✅ Handled |
| 146 | Typed backwards | `687910CLP3791HM01171L` | Not valid. Most characters are in the wrong place. Copy the number again. | ✅ Handled |

## LLPIN
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 147 | With a hyphen | `ADE-0199` | Valid. | ✅ Handled |
| 148 | Without a hyphen | `ADE0199` | Valid. | ✅ Handled |
| 149 | With a space | `ADE 0199` | Valid. | ✅ Handled |
| 150 | Small letters | `ade-0199` | Valid. | ✅ Handled |
| 151 | A long dash from Word | `ADE–0199` | Valid. | ✅ Handled |
| 152 | Spaces around the hyphen | `ADE - 0199` | Valid. | ✅ Handled |
| 153 | A slash or underscore | `ADE/0199` | Valid. | ✅ Handled |
| 154 | A dot | `ADE.0199` | Valid. | ✅ Handled |
| 155 | Two hyphens | `ADE--0199` | Valid. | ✅ Handled |
| 156 | Hyphen in the wrong place | `AD-E0199` | Valid. | ✅ Handled |
| 157 | 3 digits, because a zero was dropped | `ADE-199` | Not valid. It has 3 letters and 3 digits. An LLPIN has 3 letters and then 4 digits. Offers a correction. | ✅ Handled |
| 158 | 5 digits | `ADE-01999` | Not valid. It has 3 letters and 5 digits. An LLPIN has 3 letters and then 4 digits. | ✅ Handled |
| 159 | 2 letters | `AD-0199` | Not valid. It has 2 letters and 4 digits. An LLPIN has 3 letters and then 4 digits. | ✅ Handled |
| 160 | 4 letters | `ADEE-0199` | Not valid. It has 4 letters and 4 digits. An LLPIN has 3 letters and then 4 digits. | ✅ Handled |
| 161 | Only the digits | `0199` | Not valid. Only digits. A CIN starts with L or U, and an LLPIN with 3 letters. | ✅ Handled |
| 162 | Only the letters | `ADE` | Not valid. This is text, not a number. A CIN has 21 characters, and an LLPIN has 7. | ✅ Handled |
| 163 | Digits first | `0199-ADE` | Not valid. The letters and the digits are in the wrong order. Offers a correction. | ✅ Handled |
| 164 | The letter O for zero | `ADE-O199` | Not valid. Character 4 is the letter O. Did you mean zero? Offers a correction. | ✅ Handled |
| 165 | The number 4 for A | `4DE-0199` | Not valid. Character 1 is the number 4. It should be a letter. Offers a correction. | ✅ Handled |
| 166 | A batch that has not been reached yet | `ZZZ-9999` | Unusual. ZZZ looks too new. | ✅ Handled |
| 167 | All zeros after the letters | `AAA-0000` | Unusual. The digits are all zeros. | ✅ Handled |
| 168 | A client code that looks the same | `ABC-1234` | Valid. | 🚫 Cannot be known |
| 169 | An invoice number that looks the same | `INV-2026` | Unusual. INV looks too new. | ✅ Handled |
| 170 | A month and year | `DEC-2026` | Unusual. DEC looks too new. | ✅ Handled |
| 171 | "LLP" typed in front | `LLP ADE-0199` | Valid. | ✅ Handled |
| 172 | The words "LLPIN No." | `LLPIN No. ADE-0199` | Valid. | ✅ Handled |
| 173 | The LLP name in front | `Sharma and Associates LLP ADE-0199` | Valid. | ✅ Handled |
| 174 | A state code added, as one website wrongly says | `ADE-0199-DL` | Not valid. “DL” at the end does not belong. An LLPIN has no state code. Offers a correction. | ✅ Handled |

## A different ID number
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 175 | PAN (tax) | `AAAAA0000A` | Not valid. This looks like a PAN, a tax number. Not a CIN or LLPIN. | ✅ Handled |
| 176 | TAN (tax deduction) | `MUMR12345A` | Not valid. This looks like a TAN, a number for tax deducted at source. Not a CIN or LLPIN. | ✅ Handled |
| 177 | GSTIN | `27AAAAA0000A1Z7` | Not valid. This looks like a GSTIN, a GST registration number. Not a CIN or LLPIN. | ✅ Handled |
| 178 | DIN (director) | `00000001` | Not valid. This looks like a DIN, the number of a company director. Not a CIN or LLPIN. | ✅ Handled |
| 179 | DIN with its zeros dropped by Excel | `1234` | Not valid. Only digits. A CIN starts with L or U, and an LLPIN with 3 letters. | ✅ Handled |
| 180 | FCRN (foreign company) | `F01234` | Not valid. This looks like an FCRN, the number of a foreign company with an office in India. Not a CIN or LLPIN. | ✅ Handled |
| 181 | Aadhaar (a person) | `0000 0000 0000` | Not valid. This looks like an Aadhaar or bank account number, which is private. Please remove it from the list. Not a CIN… | ✅ Handled |
| 182 | Udyam (small business) | `UDYAM-MH-01-0000001` | Not valid. This looks like a Udyam number, the registration of a small business. Not a CIN or LLPIN. | ✅ Handled |
| 183 | UDIN (from a CA certificate) | `26000001AAAAAA0001` | Not valid. This looks like a UDIN, the number of a certificate signed by a CA. Not a CIN or LLPIN. | ✅ Handled |
| 184 | SRN (ministry form receipt) | `AB1234567` | Not valid. This looks like an SRN, the receipt number of a form filed with the ministry. Not a CIN or LLPIN. | ✅ Handled |
| 185 | ISIN (shares) | `INE002A01018` | Not valid. This looks like an ISIN, the number of a share or bond. Not a CIN or LLPIN. | ✅ Handled |
| 186 | LEI (banks) | `335800ABCDEFGHIJ1234` | Not valid. This looks like an LEI, a number that banks use for large borrowers. Not a CIN or LLPIN. | ✅ Handled |
| 187 | IFSC (bank branch) | `HDFC0000001` | Not valid. This looks like an IFSC, the code of a bank branch. Not a CIN or LLPIN. | ✅ Handled |
| 188 | Bank account number | `000000000001` | Not valid. This looks like an Aadhaar or bank account number, which is private. Please remove it from the list. Not a CIN… | ✅ Handled |
| 189 | Startup India number | `DIPP12345` | Not valid. This looks like a Startup India number, given to recognised startups. Not a CIN or LLPIN. | ✅ Handled |
| 190 | CA firm number | `000001N` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 191 | Vehicle number | `MH12AB1234` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 192 | Stock exchange code | `500325` | Not valid. Only digits. A CIN starts with L or U, and an LLPIN with 3 letters. | ✅ Handled |
| 193 | Old registration number from before CINs | `11-19786` | Not valid. Only digits. A CIN starts with L or U, and an LLPIN with 3 letters. | ✅ Handled |
| 194 | Phone number | `+91 98765 43210` | Not valid. Only digits. A CIN starts with L or U, and an LLPIN with 3 letters. | ✅ Handled |
| 195 | PIN code | `400021` | Not valid. Only digits. A CIN starts with L or U, and an LLPIN with 3 letters. | ✅ Handled |
| 196 | A date | `08/05/1973` | Not valid. Only digits. A CIN starts with L or U, and an LLPIN with 3 letters. | ✅ Handled |
| 197 | An email address | `info@example.com` | Not valid. This is text, not a number. A CIN has 21 characters, and an LLPIN has 7. | ✅ Handled |
| 198 | A company number from another country | `SC123456` | Not valid. It has 2 letters and 6 digits. An LLPIN has 3 letters and then 4 digits. | ✅ Handled |

## Mess from copying and typing
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 199 | Small letters | `l17110mh1973plc019786` | Valid. | ✅ Handled |
| 200 | Mixed small and capital | `L17110mh1973Plc019786` | Valid. | ✅ Handled |
| 201 | Spaces at the start or end | `   L17110MH1973PLC019786  ` | Valid. | ✅ Handled |
| 202 | Spaces between the parts | `L 17110 MH 1973 PLC 019786` | Valid. | ✅ Handled |
| 203 | A space after every letter | `L 1 7 1 1 0 M H 1 9 7 3 P L C 0 1 9 7 8 6` | Valid. | ✅ Handled |
| 204 | Hyphens between the parts | `L-17110-MH-1973-PLC-019786` | Valid. | ✅ Handled |
| 205 | Slashes between the parts | `L/17110/MH/1973/PLC/019786` | Valid. | ✅ Handled |
| 206 | Dots between the parts | `L.17110.MH.1973.PLC.019786` | Valid. | ✅ Handled |
| 207 | Underscores between the parts | `L_17110_MH_1973_PLC_019786` | Valid. | ✅ Handled |
| 208 | A comma at the end | `L17110MH1973PLC019786,` | Valid. | ✅ Handled |
| 209 | A full stop at the end | `L17110MH1973PLC019786.` | Valid. | ✅ Handled |
| 210 | In quotes | `"L17110MH1973PLC019786"` | Valid. | ✅ Handled |
| 211 | In curly quotes | `“L17110MH1973PLC019786”` | Valid. | ✅ Handled |
| 212 | In brackets | `(L17110MH1973PLC019786)` | Valid. | ✅ Handled |
| 213 | An apostrophe in front, from Excel | `'L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 214 | A star after it, for a footnote | `L17110MH1973PLC019786*` | Valid. | ✅ Handled |
| 215 | A small raised footnote number | `L17110MH1973PLC019786¹` | Valid. | ✅ Handled |
| 216 | "CIN:" in front | `CIN: L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 217 | "CIN" stuck to the number | `CINL17110MH1973PLC019786` | Valid. | ✅ Handled |
| 218 | "CIN No.:" in front | `CIN No.: L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 219 | "CIN NO -" in front | `CIN NO - L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 220 | "C.I.N." in front | `C.I.N. L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 221 | "Corporate Identity Number:" in front | `Corporate Identity Number: L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 222 | The wrong label, LLPIN in front of a CIN | `LLPIN: L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 223 | Numbered list, "1." | `1. L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 224 | Numbered list, "1)" | `1) L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 225 | Numbered list, "(1)" | `(1) L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 226 | Numbered list with no gap, "1.L17…" | `1.L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 227 | Lettered list, "a)" | `a) L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 228 | A serial number and a tab | `1 ⇥ L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 229 | A bullet | `• L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 230 | A dash as a bullet | `- L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 231 | A tick or arrow as a bullet | `✅ L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 232 | An unusual space from a website | `L17110 MH1973PLC019786` | Valid. | ✅ Handled |
| 233 | An invisible character | `L17110·MH1973PLC019786` | Valid. | ✅ Handled |
| 234 | An invisible mark at the start of a file | `·L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 235 | Right-to-left marks | `·L17110MH1973PLC019786·` | Valid. | ✅ Handled |
| 236 | Wide letters from an Asian keyboard | `Ｌ１７１１０ＭＨ１９７３ＰＬＣ０１９７８６` | Valid. | ✅ Handled |
| 237 | Fancy bold letters from social media | `𝐋𝟏𝟕𝟏𝟏𝟎𝐌𝐇𝟏𝟗𝟕𝟑𝐏𝐋𝐂𝟎𝟏𝟗𝟕𝟖𝟔` | Valid. | ✅ Handled |
| 238 | A Russian letter that looks English | `L17110МH1973PLC019786` | Not valid. Character 7 is a foreign letter that only looks like M. Use the English one. Offers a correction. | ✅ Handled |
| 239 | Hindi digits | `L१७११०MH१९७३PLC०१९७८६` | Valid. | ✅ Handled |
| 240 | Windows line endings | `L17110MH1973PLC019786 ⏎ U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |
| 241 | Old Mac line endings | `L17110MH1973PLC019786 ⏎ U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |
| 242 | A soft line break from Word | `L17110MH1973PLC019786 ⏎ U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |
| 243 | Phone keyboard adds a full stop after two spaces | `L17110MH1973PLC019786. U72900KA2008PTC046374. ` | Valid, Valid. | ✅ Handled |
| 244 | Phone autocorrect changes part of it | `U72900KA2008 Etc 046374` | Not valid. ETC is not a company type code. | ✅ Handled |
| 245 | Words typed right after it | `L17110MH1973PLC019786and` | Not valid. “AND” at the end does not belong. A CIN has 21 characters. Offers a correction. | ✅ Handled |

## Several things on one line
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 246 | Two numbers and a comma | `L17110MH1973PLC019786, U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |
| 247 | Two numbers and a space | `L17110MH1973PLC019786 U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |
| 248 | Two numbers and a slash | `L17110MH1973PLC019786/U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |
| 249 | Two numbers and "and" | `L17110MH1973PLC019786 and U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |
| 250 | Two numbers and "&" | `L17110MH1973PLC019786 & U72900KA2008PTC046374` | Valid, Valid. | ✅ Handled |
| 251 | A CIN and an LLPIN | `L17110MH1973PLC019786; ADE-0199` | Valid, Valid. | ✅ Handled |
| 252 | A hundred numbers on one line | `L17110MH1973PLC019786,L17110MH1973PLC019786,L171…` | 100 times Valid. | ✅ Handled |
| 253 | Company name, then the number | `Reliance Industries Limited L17110MH1973PLC01978…` | Valid. | ✅ Handled |
| 254 | The number, then the name | `L17110MH1973PLC019786 Reliance Industries Limite…` | Valid. | ✅ Handled |
| 255 | Name with the number in brackets | `Reliance Industries Limited (L17110MH1973PLC0197…` | Valid. | ✅ Handled |
| 256 | Name and number joined with a dash | `Reliance Industries Limited - L17110MH1973PLC019…` | Valid. | ✅ Handled |
| 257 | "formerly" with an old number | `L17110MH1973PLC019786 (formerly U17110MH1973PLC0…` | Valid, Valid. | ✅ Handled |
| 258 | A full letterhead line | `Regd. Office: Mumbai 400021 \| CIN: L17110MH1973P…` | Valid. | ✅ Handled |
| 259 | CIN, PAN and GSTIN together | `L17110MH1973PLC019786, AAAAA0000A, 27AAAAA0000A1…` | Valid, Not valid, Not valid. | ✅ Handled |
| 260 | A name with a wrong number | `Example Foods Pvt Ltd U72200TG2O14PTC093412` | Not valid. Character 10 is the letter O. Did you mean zero? Offers a correction. | ✅ Handled |
| 261 | A name with a number that is one short | `Example Foods Pvt Ltd L17110MH1973PLC01978` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The registration number has 5 digits. It needs 6. | ✅ Handled |
| 262 | A name with a spaced-out number | `Reliance Industries L 17110 MH 1973 PLC 019786` | Valid. | ✅ Handled |
| 263 | A sentence with the number inside | `The company (CIN L17110MH1973PLC019786) was form…` | Valid. | ✅ Handled |
| 264 | One number broken over two lines by a PDF | `L17110MH1973 ⏎ PLC019786` | Valid. | ✅ Handled |
| 265 | A web address with the number at the end | `https://example.com/company/L17110MH1973PLC01978…` | Valid. | ✅ Handled |
| 266 | A web address with more after the number | `https://example.com/view?cin=L17110MH1973PLC0197…` | Valid. | ✅ Handled |
| 267 | A file name | `L17110MH1973PLC019786.pdf` | Valid. | ✅ Handled |
| 268 | A longer file name | `AOC-4_L17110MH1973PLC019786_2025.pdf` | Valid. | ✅ Handled |
| 269 | An email quote mark | `> L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 270 | A WhatsApp message with the time and name | `[31/12/26, 4:25 pm] Ravi: L17110MH1973PLC019786` | Valid. | ✅ Handled |
| 271 | Bold stars from WhatsApp | `*L17110MH1973PLC019786*` | Valid. | ✅ Handled |
| 272 | Web page code around it | `<td>L17110MH1973PLC019786</td>` | Valid. | ✅ Handled |
| 273 | Computer data around it | `{"cin":"L17110MH1973PLC019786"}` | Valid. | ✅ Handled |

## Damage from Excel
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 274 | A formula error, #N/A | `#N/A` | Skipped. Listed as “an Excel error”. | ✅ Handled |
| 275 | A formula error, #REF! | `#REF!` | Skipped. Listed as “an Excel error”. | ✅ Handled |
| 276 | A column too narrow, ###### | `########` | Skipped. Listed as “an Excel error”. | ✅ Handled |
| 277 | The formula in place of its answer | `=VLOOKUP(A2,Sheet2!A:B,2,0)` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 278 | A number turned into 1.9786E+04 | `1.9786E+04` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 279 | .0 added at the end | `L17110MH1973PLC019786.0` | Valid. | ✅ Handled |
| 280 | The six parts in six columns | `L ⇥ 17110 ⇥ MH ⇥ 1973 ⇥ PLC ⇥ 019786` | Valid. | ✅ Handled |
| 281 | The six parts in six columns, zero dropped | `L ⇥ 17110 ⇥ MH ⇥ 1973 ⇥ PLC ⇥ 19786` | Not valid. 1 character missing. It has 20, and a CIN needs 21. The registration number has 5 digits. It needs 6. Offers a correction. | ✅ Handled |
| 282 | Filled down by dragging, so the last digits count up | `L17110MH1973PLC019787 ⏎ L17110MH1973PLC019788` | Valid, Valid. | 🚫 Cannot be known |
| 283 | Cut off by a column limit, with dots | `L17110MH1973PLC0197…` | Not valid. 2 characters missing. It has 19, and a CIN needs 21. The registration number has 4 digits. It needs 6. | ✅ Handled |
| 284 | Two numbers in one cell | `"L17110MH1973PLC019786 ⏎ U72900KA2008PTC046374"` | Valid, Valid. | ✅ Handled |

## Damage from scans and PDFs
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 285 | The letter O and zero mixed all over | `L1711OMH1973PLCOI9786` | Not valid. Character 6 is the letter O. Did you mean zero? Character 16 is the letter O. Did you mean zero? Character 17 … Offers a correction. | ✅ Handled |
| 286 | MH read as NH | `L17110NH1973PLC019786` | Not valid. NH is not used in CINs. Maharashtra is MH. Offers a correction. | ✅ Handled |
| 287 | MH read as MII | `L17110MII1973PLC019786` | Not valid. 1 character too many. It has 22, and a CIN needs 21. The state code has 3 letters. It needs 2. | ✅ Handled |
| 288 | A bar \| in place of 1 or I | `L\|7110MH1973PLC019786` | Not valid. Character 2 is “\|”. Did you mean one? Offers a correction. | ✅ Handled |
| 289 | An exclamation mark in place of 1 | `L1711OMH!973PLC019786` | Not valid. Character 6 is the letter O. Did you mean zero? Character 9 is “!”. Did you mean one? Offers a correction. | ✅ Handled |
| 290 | A dollar sign in place of S or 5 | `L74899DL1993GOI0541$5` | Not valid. Character 20 is “$”. Did you mean five? Offers a correction. | ✅ Handled |
| 291 | A letter lost, shown as a box | `L17110MH1973PLC01978�` | Not valid. Character 21 is “�”. It should be a digit. | ✅ Handled |
| 292 | Dots or stars where digits were hidden | `L17110MH1973PLC0XXXXX` | Not valid. The registration number is 0XXXXX. It must be 6 digits. | ✅ Handled |
| 293 | One digit misread as another, 6 as 8 | `L17110MH1973PLC019788` | Valid. | 🚫 Cannot be known |
| 294 | Watermark text mixed in | `L17110COPYMH1973PLC019786` | Not valid. 4 characters too many. It has 25, and a CIN needs 21. The state code has 6 letters. It needs 2. | ✅ Handled |

## Right format, wrong in real life
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 295 | A typing mistake that still looks right | `L17110MH1973PLC019768` | Valid. | 🚫 Cannot be known |
| 296 | A company that does not exist | `U72900KA2008PTC999998` | Valid. | 🚫 Cannot be known |
| 297 | A company that has closed or been struck off | `U72900KA2008PTC999998` | Valid. | 🚫 Cannot be known |
| 298 | The old CIN of a company that has a new one | `U74999TN1971PLC005967` | Valid. | 🚫 Cannot be known |
| 299 | Listed or unlisted has changed since then | `U17110MH1973PLC019786` | Valid. | 🚫 Cannot be known |
| 300 | The registered office has moved to another state | `U72900KA2008PTC999998` | Valid. | 🚫 Cannot be known |
| 301 | Changed from private to public since then | `U72900KA2008PTC999998` | Valid. | 🚫 Cannot be known |
| 302 | A real number, but of another company | `U72900KA2008PTC999998` | Valid. | 🚫 Cannot be known |
| 303 | A company that became an LLP. The CIN is no longer used | `U72900KA2008PTC999998` | Valid. | 🚫 Cannot be known |
| 304 | A fake number on a fraud letterhead | `U72900KA2008PTC999998` | Valid. | 🚫 Cannot be known |
| 305 | The same company twice, once as L and once as U | `L17110MH1973PLC019786 ⏎ U17110MH1973PLC019786` | Valid, Valid. | 🚫 Cannot be known |

## Attacks and extremes
| # | What happens | Example | What the page says today | State |
|---|---|---|---|---|
| 306 | Web page code meant to run | `<img src=x onerror=alert(1)>` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 307 | Database attack text | `' OR 1=1; DROP TABLE companies;--` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 308 | An Excel formula meant to run later | `=HYPERLINK("http://example.com","click")` | Not valid. This is text, not a number. A CIN has 21 characters, and an LLPIN has 7. | ✅ Handled |
| 309 | One line with 1,00,000 letters | `AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA…` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 310 | One line with 1,00,000 symbols | `-_ -_ -_ -_ -_ -_ -_ -_ -_ -_ -_ -_ -_ -_ -_ -_ …` | Not valid. Not a CIN (21 characters) or an LLPIN (7). | ✅ Handled |
| 311 | Letters stacked with many accents | `Ĺ̂̃̄̅̆17110MH1973PLC019786` | Not valid. 5 characters too many. It has 26, and a CIN needs 21. | ✅ Handled |
| 312 | A zero-byte character | `L17110·MH1973PLC019786` | Not valid. 1 character too many. It has 22, and a CIN needs 21. Offers a correction. | ✅ Handled |
| 313 | Only invisible characters | `··` | Skipped. | ✅ Handled |
| 314 | Words that computers use for "nothing" | `null` | Skipped. Listed as “no number given”. | ✅ Handled |
| 315 | undefined or NaN | `undefined` | Skipped. Listed as “no number given”. | ✅ Handled |
| 316 | A word the code uses inside itself | `__proto__` | Not valid. This is text, not a number. A CIN has 21 characters, and an LLPIN has 7. | ✅ Handled |
| 317 | The same, in the state and type places | `U72900KA2008CON046374` | Not valid. CON is not a company type code. | ✅ Handled |

## Tables inside an uploaded file
| # | What happens | What the page does today | State |
|---|---|---|---|
| 318 | A normal table | Finds the right numbers | ✅ Handled |
| 319 | No heading | Finds the right numbers | ✅ Handled |
| 320 | A title and blank rows above the heading | Finds the right numbers | ✅ Handled |
| 321 | The heading is "Company ID" | Finds the right numbers | ✅ Handled |
| 322 | The heading is "C.I.N." | Finds the right numbers | ✅ Handled |
| 323 | CIN and LLPIN in separate columns | Finds the right numbers | ✅ Handled |
| 324 | Two CIN columns, old and new | Finds the right numbers | ✅ Handled |
| 325 | Client codes that look like LLPINs | Finds the right numbers | ✅ Handled |
| 326 | Client codes and no CIN column. The visitor can change the column | Finds the right numbers | ✅ Handled |
| 327 | Name and number in one cell | Finds the right numbers | ✅ Handled |
| 328 | Numbers across a row, not down a column | Finds the right numbers | ✅ Handled |
| 329 | The six parts in six columns | Finds the right numbers | ✅ Handled |
| 330 | All numbers are wrong | Finds the right numbers | ✅ Handled |
| 331 | Only one CIN among many blanks | Finds the right numbers | ✅ Handled |
| 332 | A total or note under the list | Finds the right numbers | ✅ Handled |
| 333 | Two tables side by side | Finds the right numbers | ✅ Handled |
| 334 | The heading repeated in the middle | Finds the right numbers | ✅ Handled |
| 335 | Two numbers in one cell | Finds the right numbers | ✅ Handled |

## Uploaded files
| # | What happens | What we know today | State |
|---|---|---|---|
| 336 | The file is empty, or only has blank cells | We say so, and nothing in the box changes. | ✅ Handled |
| 337 | The file is damaged | Saving it again in Excel often repairs it, so the message says that. | ✅ Handled |
| 338 | The file has a password | We do not ask for the password. The visitor saves a copy without it. | ✅ Handled |
| 339 | A PDF | Reading PDFs well needs a heavy tool. Copy and paste works. | ✅ Handled |
| 340 | A Word file | Every number in the text is found. Plain paragraphs are left out, and counted. | ✅ Handled |
| 341 | A photo, even one renamed to .xlsx | We look inside the file, so the name cannot fool the page. | ✅ Handled |
| 342 | The file has no CIN or LLPIN at all | The box stays as it was. The visitor can point at a column. | ✅ Handled |
| 343 | An old Excel file (.xls) or a LibreOffice file (.ods) | A second reader loads only for these files. | ✅ Handled |
| 344 | A web page saved with the name .xls. Many portals do this | We look inside, not at the name. | ✅ Handled |
| 345 | A CSV that uses semicolons | The separator is found by itself. | ✅ Handled |
| 346 | A text file in an unusual encoding | Three common encodings are tried. | ✅ Handled |
| 347 | The table starts lower down or further right | Titles above are read as headings. "Cell D5" still matches Excel. | ✅ Handled |
| 348 | Company names sit beside the numbers in the file | The name column is found, shown in each row, and goes into every download. | ✅ Handled |
| 349 | A client in the file has no number | Listed with the name, and also written in the downloads. | ✅ Handled |
| 350 | The page picks the wrong column | "Change column" is always there. If fixes would be lost, the page asks first. | ✅ Handled |
| 351 | The file has two sheets | If only one has numbers, that one is used. If both have, both are. | ✅ Handled |
| 352 | Two files dropped together | The first is read, and the page says so. | ✅ Handled |
| 353 | Numbers are spread over several sheets, and all are needed | All sheets with a clear CIN or LLPIN column are read together. Each row says its sheet. One sheet can be chosen. | ✅ Handled |
| 354 | Results are wanted back in the same Excel file | The Excel download also holds the original sheets, with four columns added: checked number, result, details and suggestion. Colours and formulas of the original are not copied. | ✅ Handled |
| 355 | Hidden rows, columns or sheets | Hidden rows are read, and one tap leaves them out. Hidden sheets are not used, and the page says so. | ✅ Handled |
| 356 | Rows hidden by a filter | Excel saves them as hidden rows, so the same note and button appear. | ✅ Handled |
| 357 | Joined (merged) cells | The number sits in the first cell, and is read from there. | ✅ Handled |
| 358 | The numbers are pictures inside the Excel file | We notice the pictures and say why nothing was found. | ✅ Handled |
| 359 | Formulas whose answers were never saved | We count them and say how to repair the file. | ✅ Handled |
| 360 | A cell with a comment, link or crossed-out text | Comments and links do no harm. Crossed-out numbers are read, and named by cell. | ✅ Handled |
| 361 | Broken quote marks in a CSV | One stray mark could hide all rows after it. The file is then read again without quote marks. | ✅ Handled |
| 362 | A file above 30 MB | The limit keeps the browser from freezing. | ✅ Handled |
| 363 | More than 2,00,000 numbers | The rest needs a second file. The test found a crash here, now fixed. | ✅ Handled |
| 364 | A full sheet of 10 lakh rows | Tried with 10,48,576 rows and 1,04,858 numbers, as a CSV file. | ✅ Handled |
| 365 | A folder or a zip file | Each has its own message. | ✅ Handled |
| 366 | An Apple Numbers file | The message says where to click in Numbers. | ✅ Handled |
| 367 | An Excel file with macros (.xlsm) | Read like any other Excel file. Macros never run in our page. | ✅ Handled |
| 368 | A Google Sheets link in place of a file | A link cannot be opened without a server, so we say what to do. | ✅ Handled |
| 369 | The same file uploaded again after a change | It is read afresh each time. | ✅ Handled |
| 370 | The file is still in iCloud or Google Drive, not on the device | The message names the likely cause. | ✅ Handled |
| 371 | A second file is added while the first is being read | The newer file wins. | ✅ Handled |
| 372 | Text or a picture is dragged in, not a file | Text lands in the box as usual. | ✅ Handled |

## Using the page
| # | What happens | What we know today | State |
|---|---|---|---|
| 373 | A list of 10,000 numbers | Checked in well under a second on a laptop. 50 rows are drawn at a time. | ✅ Handled |
| 374 | Many small mistakes in one list | One button fixes all numbers that have a single, clear correction. "Undo all" brings them back. | ✅ Handled |
| 375 | A correction needs the original document | The number can be corrected inside its row. No searching in the long list. | ✅ Handled |
| 376 | The same number twice in a list | The repeat gets a tag. | ✅ Handled |
| 377 | The same company twice, with two different CINs | State, year and registration number are the same, so we point it out. | ✅ Handled |
| 378 | Fixing a number, then changing your mind | Undo stays in the row. | ✅ Handled |
| 379 | Clear is pressed by mistake | The button turns into "Undo clear". The list comes back. An uploaded file has to be added again. | ✅ Handled |
| 380 | A small phone screen | Tried at widths from 320 to 1,024. | ✅ Handled |
| 381 | The visitor has switched off movement on their device | No animation is shown. | ✅ Handled |
| 382 | Looking for one company in a long list | A search field appears when a list has more than 20 numbers. It looks at names, numbers, states and types. Downloads then hold only what was found. | ✅ Handled |
| 383 | The page is refreshed or closed by mistake | The list comes back with its fixes. The browser keeps it for this tab only, and drops it when the tab is closed or Clear is pressed. | ✅ Handled |
| 384 | Sending the results to someone as a link | The Link button copies a link with the numbers in it. The list is never sent to a server. It holds about 80 numbers. | ✅ Handled |
| 385 | A real phone, held in the hand | The only thing we cannot do here. It needs a phone and the page online. The page works in Safari on the Mac, which is close to Safari on an iPhone. | ⬜ Needs a real phone |
| 386 | The page opened inside WhatsApp or another app. Downloads often fail there | The page notices it and says what to do. Tried by pretending to be Instagram, not in the app itself. | ✅ Handled |
| 387 | A list of 1,00,000 or more | Took 5 to 6 seconds on a busy Mac. The page says "Checking your list" while it works. | ✅ Handled |
| 388 | A slow, old phone or computer | 1,000 numbers took about 1 second with Chrome slowed down 6 times. | ✅ Handled |
| 389 | An old browser | If the page cannot start, it says so, in place of doing nothing. | ✅ Handled |
| 390 | The browser translates the page and changes the codes | All numbers are marked "do not translate". Fixing still works on a translated page. | ✅ Handled |
| 391 | The phone keyboard corrects or capitalises what is typed | Correction and spelling help are switched off in the box. | ✅ Handled |
| 392 | Speaking the number in place of typing | Spaces and small letters are cleaned. | ✅ Handled |
| 393 | The clock on the computer is wrong, so this year looks like the future | Our lists are from 2026, so an earlier clock must be wrong. We then use 2026. | ✅ Handled |
| 394 | The page stays open past midnight on 31 December | The new year counts from the next check. | ✅ Handled |
| 395 | The internet drops after the page has opened | Checking, CSV and copy still work. Excel and PDF say that the internet is needed, and work again when it is back. | ✅ Handled |
| 396 | An office firewall blocks part of the page | Only the font comes from another site. It now loads on the side, so the page never waits for it. | ✅ Handled |
| 397 | A blind visitor with a screen reader | We checked what the browser tells a screen reader: every control has a name, and every row says its result in words. No blind person has tried it. | ✅ Handled |
| 398 | A visitor who uses only the keyboard | Tried from the box to the last link: check, fix and undo without a mouse. | ✅ Handled |
| 399 | A colour-blind visitor | Each result has its own shape. Looked at without any colour. | ✅ Handled |
| 400 | Very large text, or the page zoomed to 200% | Tried at 200% and 400%. Nothing sticks out. | ✅ Handled |
| 401 | The browser does not allow copying | A second way of copying is tried first. If both fail, the page says so. | ✅ Handled |
| 402 | A shared office computer | Press Clear, or close the tab, and nothing stays. Downloaded files stay on the computer. | ✅ Handled |

## Downloads and print
| # | What happens | What we know today | State |
|---|---|---|---|
| 403 | A pasted formula would run when Excel opens the file | Every cell is stored as plain text. | ✅ Handled |
| 404 | Zeros at the front disappear in Excel | Stored as text, so 019786 stays 019786. | ✅ Handled |
| 405 | Only the wrong ones are needed | Choose "Not valid" first. The file then holds only those. | ✅ Handled |
| 406 | A client without a number would be forgotten | Listed at the top of the PDF and print, and on the second Excel sheet. | ✅ Handled |
| 407 | A long list in Excel | 10,000 results took about 1 second on a quiet computer, and 4 seconds on a busy one. | ✅ Handled |
| 408 | Hindi and other Indian scripts in the PDF | Names in Hindi, Tamil and other scripts are drawn as small pictures. They look right, but cannot be searched in the PDF. | ✅ Handled |
| 409 | A PDF of more than 5,000 results | The page asks, then makes several files: part 1, part 2 and so on. | ✅ Handled |
| 410 | Opening the file in Microsoft Excel or another program | Opened in Microsoft Excel and Apple Numbers. Google Sheets was not tried. | ✅ Handled |
| 411 | Two downloads on the same day have the same name | The name holds the time. A second one in the same minute ends in -2. | ✅ Handled |
| 412 | Printing on small, upright or black-and-white paper | Tried on A4 and A5. The page turns sideways by itself. Results are written in words. | ✅ Handled |

## Reading the result the wrong way
| # | What happens | What we know today | State |
|---|---|---|---|
| 413 | "Valid" is read as "this company exists and is active" | Said under every list and in most files, with a link to the ministry. | ✅ Handled |
| 414 | "Not valid" is read as "this company is fake" | Explained under the results, in "What do these results mean?" | ✅ Handled |
| 415 | "Unusual" is read as "fraud" | Explained there too. | ✅ Handled |
| 416 | The state is read as where the company is today | Explained there too. | ✅ Handled |
| 417 | The industry code is read as what the company does today | We never name the business. The reason is explained there. | ✅ Handled |
| 418 | "Public" is read as "listed" | Explained in the open row. | ✅ Handled |
| 419 | A suggested fix is trusted without checking the document | Every fix says "Check the original document first". | ✅ Handled |
| 420 | FLC, a type on which sources disagree | The row says so. | ✅ Handled |

## Changes in the future
| # | What happens | What we know today | State |
|---|---|---|---|
| 421 | The ministry adds a new state code | Our list is complete for 2026. For a company from a later year, an unknown code is "Unusual", not wrong. | ✅ Handled |
| 422 | The ministry adds a new company type | The same rule. | ✅ Handled |
| 423 | LLPINs move past the letters ADZ | The limit moves up by itself each year, at the speed seen so far. A number far ahead is "Unusual", never wrong. | ✅ Handled |
| 424 | The ministry changes the length or shape of the CIN | Nobody can prepare for an unknown rule. The six parts sit in one table in the code, so the change would be small. | 🚫 Cannot be known |
| 425 | A foreign LLP number (FLLPIN) | We found no official format. It is checked like an LLPIN, because the ministry's form gives it the same job. | ✅ Handled |
