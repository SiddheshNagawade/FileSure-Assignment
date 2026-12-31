# 3. State codes (characters 7 and 8)

**47 codes for 37 places.** Some states have more than one code. The same list for the code to use is in `data/state-codes.json`.

The government does not appear to publish one official list. This one combines a guide updated in November 2026 with real company numbers. 43 of the 47 codes were seen on a real company. AR, NL, SK and TR come from published lists only.

| Code | State or territory | Status | Note | Real example |
|---|---|---|---|---|
| AN | Andaman and Nicobar Islands | In use |  | U74999AN1988SGC000028 |
| AP | Andhra Pradesh | In use | Telangana companies also carried AP before June 2014 | U72200AP2014FTC095196 |
| AR | Arunachal Pradesh | In use |  | none seen |
| AS | Assam | In use |  | U72900AS2018FTC018416 |
| BR | Bihar | In use |  | U72900BR2021FTC052452 |
| CH | Chandigarh | In use | Not Chhattisgarh (that is CT) | U72900CH2013FTC034571 |
| CT | Chhattisgarh | In use | Some guides print CG, but real CINs use CT | U58200CT2024PTC015774 |
| DC | Delhi | New since 16 Feb 2026 | ROC Delhi-II (central, west and north side districts) | U96906DC2026PTC477484 |
| DD | Daman and Diu | In use | Now part of the merged territory of Dadra and Nagar Haveli and Daman and Diu | U74900DD2010PTC004679 |
| DL | Delhi | In use |  | U72900DL2017FTC324034 |
| DN | Dadra and Nagar Haveli | In use | Now part of the merged territory of Dadra and Nagar Haveli and Daman and Diu | U93090DN2018PLC005538 |
| GA | Goa | In use |  | U72900GA2011FTC006810 |
| GJ | Gujarat | In use |  | U72900GJ2018FTC104664 |
| HP | Himachal Pradesh | In use |  | U51909HP2019FTC007707 |
| HR | Haryana | In use | ROC office was Delhi until February 2026, but the code was already HR | U31905HR2020FTC085259 |
| JH | Jharkhand | In use |  | U72200JH2016FTC003660 |
| JK | Jammu and Kashmir | In use | Some Ladakh companies carry JK too | U74999JK2017FTC010016 |
| KA | Karnataka | In use |  | U72200KA2013FTC069431 |
| KL | Kerala | In use | KL, not KE | U72900KL2014FTC036915 |
| LD | Lakshadweep | In use |  | U93000LD2018GOI024314 |
| LH | Ladakh | In use | LH, not LA | U15490LH2022PTC011306 |
| ME | Maharashtra | New since 16 Feb 2026 | ROC Nagpur (Vidarbha and part of Marathwada). Not Meghalaya (that is ML) | U86100ME2026PTC476155 |
| MH | Maharashtra | In use |  | L17110MH1973PLC019786 |
| ML | Meghalaya | In use |  | U01116ML2009FTC008357 |
| MN | Manipur | In use |  | U74140MN2019FTC013900 |
| MP | Madhya Pradesh | In use |  | U51909MP2021FTC057207 |
| MR | Maharashtra | New since 16 Feb 2026 | ROC Mumbai-II, at Navi Mumbai | U62020MR2026PTC474929 |
| MZ | Mizoram | In use |  | U01114MZ2018PTC013312 |
| NL | Nagaland | In use |  | none seen |
| OD | Odisha | In use | Newer code. Older companies carry OR | U85490OD2025PTC047974 |
| OR | Odisha | Older code, still valid | Older code. Newer companies carry OD | U72900OR2019FTC031336 |
| PB | Punjab | In use |  | U72900PB2016FTC045607 |
| PN | Maharashtra | In use | ROC Pune | U72100PN2015FTC154835 |
| PY | Puducherry | In use |  | U74999PY2021FTC008758 |
| RJ | Rajasthan | In use |  | U35990RJ2011FTC048807 |
| SK | Sikkim | In use | Some Sikkim companies are reported to carry WB | none seen |
| TG | Telangana | Older code, still valid | Used from June 2014. Newer companies carry TS | U45309TG2020FTC143537 |
| TN | Tamil Nadu | In use |  | U72900TN2013FTC093178 |
| TR | Tripura | In use |  | none seen |
| TS | Telangana | In use | Newer code, seen on companies from 2024 to 2026 | U62011TS2026PTC214000 |
| TZ | Tamil Nadu | In use | ROC Coimbatore | U31904TZ2019FTC032194 |
| UP | Uttar Pradesh | In use |  | U92490UP2020FTC135767 |
| UR | Uttarakhand | Older code, still valid | Older code. Newer companies carry UT | U92490UR2020FTC011851 |
| UT | Uttarakhand | In use | Newer code, seen on companies from 2023 on | U41000UT2025PTC018905 |
| UW | Uttar Pradesh | New since 16 Feb 2026 | ROC Uttar Pradesh-II, at Noida | U62013UW2026PTC256693 |
| WB | West Bengal | In use |  | U74999WB2013FTC192574 |
| WR | West Bengal | New since 16 Feb 2026 | ROC Kolkata-II (West Bengal outside Kolkata district) | U62090WR2026PTC292761 |
## States with more than one code
| State | Codes | Why |
|---|---|---|
| Maharashtra | MH, PN, MR, ME | Separate offices for Pune, Navi Mumbai and Nagpur |
| Tamil Nadu | TN, TZ | Separate office for Coimbatore |
| Delhi | DL, DC | Second office since 2026 |
| Uttar Pradesh | UP, UW | Noida office since 2026 |
| West Bengal | WB, WR | Second Kolkata office since 2026 |
| Telangana | TG, TS (and AP before 2014) | State formed in 2014, code changed later |
| Odisha | OR, OD | Newer spelling of the state name |
| Uttarakhand | UR, UT | Code changed for newer companies |

## Three things most guides miss
1. **Five new codes in 2026.** On 16 February 2026 the ministry opened new registrar offices. New companies there carry DC, UW, MR, ME or WR. A checker built from an older list would wrongly reject them.
2. **TS, OD and UT are real.** Many lists show only TG, OR and UR. Accept both old and new.
3. **Telangana companies can have a year before 2014.** Existing companies were changed from AP to TG in June 2014. In one government list, 153 of 819 TG companies had a year before 2014. This is not an error.

## Easily confused codes
| Typed | Probably meant | Note |
|---|---|---|
| CG | CT (Chhattisgarh) | One guide lists CG, but a real 2024 company shows CT |
| UK | UT or UR (Uttarakhand) | UK is used on vehicle plates |
| LA | LH (Ladakh) | LA is the vehicle code |
| KE | KL (Kerala) | |
| CH | Chandigarh, not Chhattisgarh | Valid code, often misread |
| ME | Maharashtra (Nagpur), not Meghalaya | Meghalaya is ML |
| MN | Manipur, not Maharashtra | Valid code, often misread |

## Suggested wording on the page
Show the state name first, then the office where it helps. Example: "Maharashtra (Pune registrar)". For an unknown code: "XX is not a state code used in CINs", with a suggestion if it is in the table above.

## Wrong codes the page can correct
People write these by mistake. They are our own list of likely slips, not an official one. A code with two answers is never fixed in bulk.

CG → CT, UK → UR or UT, UA → UR or UT, LA → LH, KE → KL, MU → MH, NH → MH, ND → DL, DE → DL, MG → ML, PJ → PB, PU → PB or UP, GU → GJ, BH → BR, PC → PY, PO → PY, TE → TG or TS, OS → OD or OR, OI → OD or OR, HA → HR, HI → HP, RA → RJ, KN → KA, AD → AP, SI → SK, NG → NL, WE → WB, GO → GA.
