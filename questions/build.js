const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("file://" + path.resolve("index.html"), { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.emulateMedia({ media: "print" });
  await p.pdf({ path: "Website-banano-ager-doshti-prosno.pdf", format: "A4",
                printBackground: true, preferCSSPageSize: true });
  await b.close();
  console.log("pdf built");
})();
