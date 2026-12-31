# 4. Company type codes (characters 13 to 15)

**Twelve codes.** The same list for the code to use is in `data/company-types.json`.

| Code | Meaning | Public or private | Government | Confidence | Note | Real example |
|---|---|---|---|---|---|---|
| PTC | Private limited company | private | no | high |  | U72900KA2008PTC046374 |
| PLC | Public limited company | public | no | high | Public does not mean listed. Look at the first letter for that | L17110MH1973PLC019786 |
| OPC | One person company | private | no | high | One member. A kind of private company | U68100OD2025OPC048472 |
| NPL | Not-for-profit company (Section 8) | not shown | no | high | Licensed under Section 8, or Section 25 of the older 1956 Act | U91990DL1920NPL008223 |
| GOI | Central government company | not shown | yes | high | Can be public or private in legal form. The code does not say which | L74899DL1993GOI054155 |
| SGC | State government company | not shown | yes | high | Also used for union territory companies | U74999TN1971SGC005967 |
| FTC | Private company, subsidiary of a foreign company | private | no | high | An Indian company with a foreign parent, not a foreign branch | U72900DL2017FTC324034 |
| FLC | Financial lease company (public) | public | no | low | Sources disagree: some say public subsidiary of a foreign company. Very rare | none seen |
| GAP | Public company limited by guarantee (association) | public | no | medium | Often printed as General Association Public | U91110JH1935GAP000071 |
| GAT | Private company limited by guarantee (association) | private | no | medium | Often printed as General Association Private | none seen |
| ULL | Public company with unlimited liability | public | no | medium | Very rare | none seen |
| ULT | Private company with unlimited liability | private | no | high | Rare | U21012KA1995ULT018250 |
PTC and PLC cover most companies. The bottom five rows of the table are rare.

## What each group means in simple words
- **Private limited (PTC):** owned by a small group. Shares are not offered to the public.
- **Public limited (PLC):** may offer shares to the public, but does not have to be on a stock exchange.
- **One person company (OPC):** a private company with a single owner. New under the Companies Act, 2013.
- **Not-for-profit (NPL):** for charity, education, trade bodies and similar. Profits are not paid out to members.
- **Government (GOI, SGC):** owned by the central or a state government.
- **Foreign subsidiary (FTC):** an Indian company controlled by a foreign one. A foreign company's own branch in India gets a different number, an FCRN.
- **Limited by guarantee (GAP, GAT):** members promise a fixed amount instead of buying shares. Clubs and associations use this.
- **Unlimited (ULL, ULT):** members can be liable for all the company's debts.

## Watch out
1. **Government codes hide public or private.** Kavaratti Smart City (`U93000LD2018GOI024314`) is a private company in law, but its code says GOI. So show "Central government company" and do not add public or private.
2. **FLC is disputed.** Older guides and the company directory Zauba Corp say "financial lease company". Two newer sites say "public subsidiary of a foreign company". No real FLC number was found to settle it. A government list of about 12,400 foreign subsidiaries contained no FLC at all, but it seems to hold almost only private companies, so that is only a weak hint. Suggested label: "Public company (FLC, financial lease)", with a note that sources differ.
3. **GAP and GAT are loosely named.** Most guides say "General Association". "Limited by guarantee" is clearer for readers.
4. **Producer companies** (farmer companies) have no code of their own. Two were seen under FTC.
5. **Do not over-read NPL.** Some trade bodies are NPL, some are GAP or GAT.

## Wrong codes the page can correct
Our own list of likely slips, not an official one.

PVT → PTC, PTE → PTC, PRV → PTC, PRI → PTC, PTY → PTC, PUB → PLC, LTD → PLC or PTC, LIM → PLC or PTC, SEC → NPL, NPO → NPL, NGO → NPL, GOV → GOI, GOT → GOI.
