# Outside tools

Unchanged copies of free, open source tools. Each one loads only when a file needs it.

| File | Tool | Version | Licence | Used for |
|---|---|---|---|---|
| `read-excel-file.js` | [read-excel-file](https://gitlab.com/catamphetamine/read-excel-file) | 9.3.35 | MIT | `.xlsx` files |
| `papaparse.js` | [Papa Parse](https://github.com/mholt/PapaParse) | 5.7.2 | MIT | `.csv` and `.tsv` files |
| `sheetjs.js` | [SheetJS](https://cdn.sheetjs.com/xlsx-0.20.3/) | 0.20.3 | Apache 2.0 | Old `.xls`, `.xlsb` and `.ods` files |
| `write-excel-file.js` | [write-excel-file](https://gitlab.com/catamphetamine/write-excel-file) | 4.1.24 | MIT | Saving Excel files |
| `jspdf.js` | [jsPDF](https://github.com/parallax/jsPDF) | 4.2.1 | MIT | Saving PDF files |
| `jspdf-autotable.js` | [jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) | 5.0.9 | MIT | The table in the PDF |

SheetJS comes from its own site because the copy on npm (0.18.5) has a known security hole.
