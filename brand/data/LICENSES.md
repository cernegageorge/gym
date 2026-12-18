# Data sources and licences

| File | Source | Licence | Attribution |
|---|---|---|---|
| `exercises.csv` | [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (images hot-linked from its GitHub repo) | Unlicense (public domain) | not required, credited on the About page |
| `exercise-names-ro.json` | Romanian names written for this project | own work | – |
| `wger-exercises.json` and `public/images/exercises/wger/` | [wger](https://wger.de) exercise API, downloaded 2026-12-15 | CC-BY-SA 3.0 / 4.0, CC0 (per exercise and per image, stored in the file and in the `license*`/`image*` columns) | **required**: shown in the exercise view (source, licence, authors) and on the About page. Content derived from these texts stays under CC-BY-SA. Images were resized to WebP (max 800 px). |
| `exercise-descriptions-ro.json` | Romanian descriptions written for this project; those of wger exercises are translations | own work; translations of wger texts stay CC-BY-SA | as for wger |
| `special-exercises-ro.json` | Breathing, pelvic floor, weight plate, bench, band and cable exercises (names, descriptions, attributes) written for this project; also equipment retags of existing exercises | own work | none |
| `programs-ro.json` and `public/images/programs/` | Programs (weeks, sessions, sets, instructions) written for this project; cover photos from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Pushups, Dumbbell Lunges, Barbell Full Squat, Pullups, Wide-Grip Lat Pulldown, Dumbbell Bench Press, Bent Over Barbell Row, Barbell Deadlift, Handstand Push-Ups) | own work; photos Unlicense (public domain) | none |
| `public/images/exercises/wger/265.webp` | wger exercise 265 (Glute Bridge) image, used for the pelvic floor glute bridge; Spanish title bars cropped off | CC-BY-SA 4.0 | **required**: shown under the image, noting the crop |
| `duplicate-exercises.json` | Duplicate exercises to remove, with the one kept | own work | – |
| `wger-videos.json` | Exercise videos from [wger](https://wger.de) (`/api/v2/video/`), linked to our exercises by hand; the mp4 files are hot-linked from wger.de, not stored here | CC-BY-SA 4.0 | **required**: shown under the video (author, licence, link to the wger exercise, stored in the `video*` columns) and on the About page |
| `foods-ro.json` (`ciqual-*` ids) | [ANSES CIQUAL 2020](https://ciqual.anses.fr) food composition table, English version from [Zenodo record 4770202](https://zenodo.org/records/4770202) | CC-BY 4.0 | **required**: shown under the food calculator and on the About page. Romanian names, search keywords and portions are our own; 12 duplicate or wrong entries dropped, alcoholic energy checked |
| `foods-ro.json` (`usda-*` ids) | [USDA FoodData Central](https://fdc.nal.usda.gov), SR Legacy (2018-04): wheat flours, cornmeal, ground pork, sauerkraut, cottage cheese, whey powder, yeast | public domain (CC0) | not required, credited on the About page |
| `recipes-ro.json` | Recipes written for this project; ingredients point to `foods-ro.json` | own work | – |
| (none: looked up live) Barcode products, `/api/foods/barcode/[code]` | [Open Food Facts](https://world.openfoodfacts.org) product API, cached 24 h; only the products a user saves are stored, in their account (`user_foods`) | ODbL 1.0 (database), DbCL (contents) | **required**: shown in the scan dialog with a link to the product, and on the About page |

Fitwill content: not used. Using it needs the written agreement of Fitwill, stored here before any import.

Libraries used for scanning, loaded in the browser: `barcode-detector` (MIT, ZXing-C++ WebAssembly, Apache-2.0) and `tesseract.js` (Apache-2.0); both download their WebAssembly and language files from jsDelivr.
