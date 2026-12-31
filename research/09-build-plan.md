# 9. Build plan in stages

Written 31 December 2026. The user asked for stages 1 to 3 in this order. The user asked for stage 4 later the same day. All four stages are now built. What is left: put the page online and try it on a real phone.

## Stages
| Stage | What gets built | Finished when |
|---|---|---|
| 1. Paste and check | Paste box, cleaning, checking, three results, reasons, laptop table and phone cards | All 83 test numbers give the expected result, 10,000 lines stay smooth, tested at phone and laptop size |
| 2. Upload files | Excel, CSV and text files, column detection, column choice, real progress for large files | Messy sample files of each type work, wrong files get a clear message |
| 3. Export | Excel, CSV, PDF, print, copy | Files open correctly, zeros kept, PDF neat over many pages |
| 4. Extras and polish | Repeats, note for old numbers, help text, keyboard and screen reader use | Each user type can finish their task without help |

Put the page online after stage 1, then update it after each stage. There is then always a working link to send.

## Users (reasoned from the brief, not from interviews)
| User | Main job | Stage 1 | Stage 2 | Stage 3 |
|---|---|---|---|---|
| Business owner | Check one supplier, often on a phone | One big clear answer | Rarely needed | Copy or share the result |
| CA or company secretary | Check a client list before filing | Summary and filters | Excel with several columns | Excel to send back |
| Lawyer | Check numbers in a contract | Exact mistake and position | Text copied from documents | Dated PDF for the case file |
| Bank or vendor team | Clean thousands of rows | Speed, filter to problems | Large files with progress | Excel or CSV, problems only |
| FileSure reviewer | Paste tricky numbers | Correct on odd cases | Wrong or broken files | Quick look at quality |

One page serves everyone. Do not ask visitors who they are.

## Suggested tools (zipped size, measured 31 Dec 2026)
| Need | Choice | Size | Instead of |
|---|---|---|---|
| The page | Plain HTML, CSS and JavaScript | 0 KB | React, 41 KB |
| Read .xlsx | read-excel-file | 15 KB | SheetJS full, 326 KB |
| Read old .xls | SheetJS 0.20.3 from its own site, only when an .xls is uploaded | 326 KB | Version 0.18.5 on npm, which has a known security hole |
| Read CSV | PapaParse | 6 KB | Own code, which breaks on commas inside quotes |
| Write Excel | write-excel-file | 20 KB | ExcelJS, 250 KB |
| Write PDF | jsPDF with autotable | 139 KB | pdfmake, 311 KB |
| Hosting | Vercel, chosen by the user (first plan: GitHub Pages) | free | A server |

Each file tool loads only when its button is used, from our own site and not from another company's.
