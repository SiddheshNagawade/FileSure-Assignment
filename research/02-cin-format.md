# 2. CIN format

CIN stands for Corporate Identity Number (also written Corporate Identification Number). Every Indian company gets one at incorporation, under section 7(3) of the Companies Act, 2013. It has exactly **21 characters** in **6 parts**.

## Breakdown of FileSure's example
`L17110MH1973PLC019786` is Reliance Industries Limited.

| Part | Characters | Kind | Example | Meaning |
|---|---|---|---|---|
| 1. Listing status | 1 | 1 letter | L | Listed on a stock exchange |
| 2. Industry code | 2 to 6 | 5 digits | 17110 | Main business activity on record |
| 3. State code | 7 to 8 | 2 letters | MH | Maharashtra |
| 4. Year | 9 to 12 | 4 digits | 1973 | Year of incorporation |
| 5. Company type | 13 to 15 | 3 letters | PLC | Public limited company |
| 6. Registration number | 16 to 21 | 6 digits | 019786 | Number given by the registrar |

Pattern for code: `^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$`. This checks shape only. The state, year and type need their own checks.

**There is no check digit.** Some ID numbers have a last digit that proves the rest was typed correctly. A CIN does not. A typing mistake can still look perfectly valid.

## Part 1: Listing status
- **L** = listed. **U** = unlisted. Nothing else is allowed.
- It is separate from the company type. A public company (PLC) is often unlisted.

## Part 2: Industry code
- Five digits from the National Industrial Classification (NIC), India's official list of business activities.
- **It often does not match the real business.** Reliance's 17110 is a textile code. A government report found Wipro, JSW Energy, Reliance Jio and Vodafone Idea placed in the wrong sector by their CINs.
- **There are several versions of NIC.** The same digits mean different things in each. 72 meant computer services in NIC 2004 but means scientific research in NIC 2008. The CIN does not say which version was used.
- NIC 2008 has 88 two-digit groups. These two-digit starts are **not** in it: 00, 04, 34, 40, 44, 48, 54, 57, 67, 76, 83, 89. Older CINs still use some of them, so never reject on this.
- 99999 appears as a catch-all on real companies. Bombay Burmah is `L99999MH1863PLC000002`.
- 00000 was not found on any of about 12,700 real company numbers we collected, or in two web searches (1 January 2027). No official rule against it was found either, so the page calls it unusual.
- **Rule: never reject five digits.** Show the code, and do not state the sector as fact.

## Part 3: State code
- The state of the registered office **when this CIN was issued**. Full list in document 3.
- It really identifies the registrar's office area, so one state can have several codes. Maharashtra has four: MH, PN, MR and ME.

## Part 4: Year
- The calendar year the company was incorporated, not the financial year.
- It cannot be in the future. The oldest confirmed one here is 1863.

## Part 5: Company type
- Twelve known codes. Full list in document 4.

## Part 6: Registration number
- Six digits, with zeros in front. **Keep the zeros:** store it as text, never as a number.
- It is unique only together with the state, not across India.
- **It does not have to fit the year.** `U93090MH1937FTC291521` was incorporated in 1937 but has a number from about 2017. In a government list, about 2% of companies in Maharashtra, Karnataka and Delhi had a number at least four years "too new". A likely reason is a move from another state.

## When a CIN changes
A company can get a new CIN during its life. A government report (2021) gives the reasons. They overlap, so they add up to more than 100%.

| Reason | Share of changes |
|---|---|
| Moved to another state | 36.66% |
| Changed industry code | 32.92% |
| Changed company type | 19.55% |
| Became listed or unlisted | 9.12% |
| Other | 10.60% |

- The year stays the same. Real example of a type change: SIPCOT went from `U74999TN1971PLC005967` to `U74999TN1971SGC005967`.
- Many websites say the registration number never changes. The 1937 example suggests it can when a company moves state.
- So an old document may show an old CIN that was correct at the time.

## Where people find a CIN
Section 12 of the Companies Act makes companies print it on letterheads, bills and notices. People will therefore copy it from PDFs, scans and Excel sheets, which brings in spaces, labels and look-alike letters.
