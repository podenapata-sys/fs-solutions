# দশটি প্রশ্ন — the comparison sheet

A free handout: ten questions to ask any web developer. **It names no price of
ours, and that is the point** — it reads as a public service, it gets forwarded,
and a cheap quote fails questions 1, 2, 3 and 5 on its own without us saying a
word about a competitor.

Live: https://podenapata-sys.github.io/fs-solutions/questions/
PDF:  https://podenapata-sys.github.io/fs-solutions/questions/doshti-prosno.pdf

Two outreach follow-up templates link to this page — the reply to
*"দাম অনেক আলাদা"* and the reply to *"আমরা ভাবছি"*. If this page moves, those
templates break.

## Rebuilding the PDF

`index.html` is the single source; the PDF is printed from it, so edit the HTML
and regenerate — never edit the PDF.

```
node build.js          # needs NODE_PATH=/opt/node22/lib/node_modules on the sandbox
```

The Bangla fonts must be referenced by a **relative `@font-face` URL** and the page
loaded over `file://` or http. No Bengali font is installed system-wide on a typical
Linux box, so any renderer that resolves fonts through fontconfig (LibreOffice,
weasyprint, reportlab) prints tofu boxes. Chromium loads the file it is pointed at
and ships HarfBuzz, so conjuncts shape correctly — it is the only route that works.

Call `document.fonts.ready` before `page.pdf()`, and keep `printBackground: true`.
