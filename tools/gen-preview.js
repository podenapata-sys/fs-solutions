#!/usr/bin/env node
/* Generate one international (US/AU) clinic proposal mockup under samples/<slug>/.
 *
 *   node tools/gen-preview.js path/to/config.json
 *
 * Writes samples/<slug>/index.html (the mockup) and samples/<slug>/watch.html (the
 * page that plays walkthrough.mp4, which tools/gen_walkthrough.py renders).
 *
 * The rules in samples/README.md apply to everything this writes:
 *   - The "Proposal mockup" bar stays at the top of every page.
 *   - Nothing invented: names, services, phone, address and hours come from the
 *     clinic's own published pages. Anything not known is written in [brackets].
 *   - No borrowed photographs, no reviews or ratings. Photo slots are placeholders.
 *   - noindex,nofollow, and the folder is deleted once the conversation ends.
 *
 * Config shape (only name, short, suburb, region, slug and services are required):
 * {
 *   "slug": "bright-smiles-parramatta-3f9a1c",   // keep the random suffix: unguessable URL
 *   "name": "Bright Smiles Dental Parramatta",
 *   "short": "Bright Smiles",
 *   "kind": "Family dentist",
 *   "suburb": "Parramatta", "region": "NSW",
 *   "phone": "(02) 9000 0000",                    // only if published by the clinic
 *   "address": "1 Example St, Parramatta NSW 2150",
 *   "hours": [["Mon–Fri", "8am – 6pm"], ["Sat", "8am – 1pm"]],
 *   "accent": "#0e7c86",
 *   "headline": "...", "lede": "...",
 *   "facts": [{"big": "Saturdays", "small": "open for appointments"}],   // from their site only
 *   "services": [{"name": "Check-up & clean", "note": "..."}],
 *   "prepared": "2026-12-22"
 * }
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const CONTACT = "fssolutionsss@gmail.com";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/* Unknown values render as a visible blank, never as a claim. */
const val = (v, label) => (v && String(v).trim())
  ? esc(v) : `<i class="tbd">[${esc(label)}]</i>`;

function build(c) {
  for (const k of ["slug", "name", "short", "suburb", "region", "services"]) {
    if (!c[k] || (Array.isArray(c[k]) && !c[k].length)) throw new Error(`config is missing "${k}"`);
  }
  if (!/^[a-z0-9-]+-[a-f0-9]{6}$/.test(c.slug)) {
    throw new Error("slug must be lowercase words and end in a 6-character hex suffix, e.g. bright-smiles-3f9a1c");
  }
  const accent = /^#[0-9a-f]{6}$/i.test(c.accent || "") ? c.accent : "#0e7c86";
  const kind = c.kind || "Dental clinic";
  const place = `${c.suburb}, ${c.region}`;
  const headline = c.headline || `Gentle, modern dental care in ${c.suburb}`;
  const lede = c.lede || `${c.short} looks after patients across ${c.suburb}. Book online in under a minute, any time of day.`;
  const tel = c.phone ? `tel:${String(c.phone).replace(/[^\d+]/g, "")}` : "#visit";

  const facts = (c.facts && c.facts.length ? c.facts : []).slice(0, 3);
  while (facts.length < 3) facts.push(null);
  const factHtml = facts.map((f, i) => f
    ? `<div><b>${esc(f.big)}</b><span>${esc(f.small)}</span></div>`
    : `<div><b><i class="tbd">[${["years", "number", "fact"][i]}]</i></b><span>${
        ["serving the community", "dentists on the team", "something patients should know"][i]}</span></div>`
  ).join("\n        ");

  const services = c.services.map((s) => `
      <div class="card"><div class="card-body">
        <h3>${esc(s.name)}</h3>
        ${s.note ? `<p>${esc(s.note)}</p>` : ""}
      </div></div>`).join("");

  const hours = (c.hours && c.hours.length)
    ? c.hours.map(([d, h]) => `<div class="row"><span><b>${esc(d)}</b></span><span>${esc(h)}</span></div>`).join("\n          ")
    : `<div class="row"><span><b>Opening hours</b></span><span><i class="tbd">[hours]</i></span></div>`;

  const svcOptions = c.services.map((s) => `<option>${esc(s.name)}</option>`).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(c.name)} — proposal mockup</title>
<meta name="description" content="A proposal mockup prepared by FutureStack Solutions for ${esc(c.name)}. Not a live website.">
<!-- Carries a real clinic's name: it must never be findable on a search engine. -->
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="${accent}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="../_intl/site.css?v=1">
<style>:root{--accent:${accent};--bg:#fdfefe;--bg-2:color-mix(in srgb,${accent} 7%,#fff);--line:color-mix(in srgb,${accent} 14%,#e4e6ea)}
.g-svc .card h3{font-size:1.08rem}.g-svc .card p{color:var(--ink-2);font-size:.95rem;margin-top:8px}
.g-svc .card-body{padding:22px}
.rows .row>span:first-child{flex-shrink:0}.rows .row>span:last-child{text-align:right}</style>
</head>
<body>

<!-- The bar below must stay while this file exists. Without it the page could be
     mistaken for a website the clinic commissioned. -->
<div class="demo-bar">
  <div class="wrap">
    <b>Proposal mockup</b>
    <span>Prepared for ${esc(c.name)} by FutureStack Solutions. This is not ${esc(c.short)}'s website and has not been commissioned.</span>
    <span><a href="mailto:${CONTACT}">${CONTACT}</a></span>
  </div>
</div>

<header class="hd">
  <div class="wrap hd-in">
    <a class="hd-logo" href="#top">${esc(c.short)}<small>${esc(kind)} · ${esc(c.suburb)}</small></a>
    <nav class="hd-nav" aria-label="Main">
      <a href="#services">Services</a>
      <a href="#team">Our team</a>
      <a href="#visit">Visit us</a>
    </nav>
    <div class="hd-act">
      <a class="btn btn-sm" href="#book">Book online</a>
    </div>
  </div>
</header>

<main id="top">

<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <p class="eyebrow">${esc(place)}</p>
      <h1>${esc(headline)}</h1>
      <p class="lede">${esc(lede)}</p>
      <div class="hero-cta">
        <a class="btn btn-lg" href="#book">Book an appointment</a>
        <a class="btn btn-lg btn-ghost" href="${tel}">${c.phone ? "Call " + esc(c.phone) : "Call the clinic"}</a>
      </div>
      <div class="facts">
        ${factHtml}
      </div>
    </div>
    <div class="ph ph-4x3"><span>Your clinic photograph</span></div>
  </div>
</section>

<!-- Every service name below comes from the clinic's own website. -->
<section class="sec sec-alt" id="services">
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow">Services</p>
      <h2>Everything ${esc(c.short)} offers, in one place</h2>
      <p>Each service gets its own page on the finished site, written for the questions patients actually search for, so ${esc(c.short)} shows up when someone in ${esc(c.suburb)} looks for it.</p>
    </div>
    <div class="grid g3 g-svc">${services}
    </div>
  </div>
</section>

<!-- No invented names, qualifications or registration numbers: brackets only. -->
<section class="sec" id="team">
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow">Our team</p>
      <h2>Meet the people patients will see</h2>
      <p>Names, qualifications and photos are left blank because they belong to real people. Patients look for exactly this before they book.</p>
    </div>
    <div class="grid g3">
      <div class="person"><div class="ph ph-1x1"><span>Photo</span></div><div class="person-body"><h3><i class="tbd">[Dentist name]</i></h3><p><i class="tbd">[Qualifications]</i></p></div></div>
      <div class="person"><div class="ph ph-1x1"><span>Photo</span></div><div class="person-body"><h3><i class="tbd">[Dentist name]</i></h3><p><i class="tbd">[Qualifications]</i></p></div></div>
      <div class="person"><div class="ph ph-1x1"><span>Photo</span></div><div class="person-body"><h3><i class="tbd">[Team member]</i></h3><p><i class="tbd">[Role]</i></p></div></div>
    </div>
  </div>
</section>

<section class="sec sec-alt" id="visit">
  <div class="wrap">
    <div class="grid g2" style="gap:44px;align-items:start">
      <div>
        <p class="eyebrow">Visit us</p>
        <h2 style="font-size:clamp(1.65rem,3.3vw,2.35rem)">Find ${esc(c.short)}</h2>
        <div class="rows" style="margin-top:28px">
          <div class="row"><span><b>Address</b></span><span>${val(c.address, "address")}</span></div>
          <div class="row"><span><b>Phone</b></span><span>${val(c.phone, "phone")}</span></div>
          ${hours}
        </div>
      </div>
      <div class="ph ph-4x3"><span>Map: one tap for directions</span></div>
    </div>
  </div>
</section>

<section class="sec" id="book">
  <div class="wrap">
    <div class="sec-head center">
      <p class="eyebrow">Book online</p>
      <h2>Request an appointment in under a minute</h2>
      <p>Patients book at 10pm on a Sunday. On the finished site, this reaches the clinic straight away and the patient gets an instant confirmation.</p>
    </div>
    <form class="form wide" data-demo style="max-width:760px;margin-inline:auto">
      <div class="field"><label for="f-name">Your name</label><input id="f-name" type="text" placeholder="Your name"></div>
      <div class="field"><label for="f-phone">Phone</label><input id="f-phone" type="tel" placeholder="Mobile number"></div>
      <div class="field"><label for="f-svc">What do you need?</label><select id="f-svc">${svcOptions}<option>Not sure yet</option></select></div>
      <div class="field"><label for="f-date">Preferred date</label><input id="f-date" type="date"></div>
      <div class="field full"><button class="btn btn-lg" type="submit">Request appointment</button>
        <p class="form-result form-note" hidden style="margin-top:12px"></p></div>
    </form>
  </div>
</section>

</main>

<footer class="ft">
  <div class="wrap">
    <div class="ft-grid">
      <div><h4>${esc(c.name)}</h4><p>${esc(kind)} in ${esc(place)}.</p></div>
      <div><h4>Visit</h4><p>${val(c.address, "address")}</p></div>
      <div><h4>Call</h4><p>${val(c.phone, "phone")}</p></div>
    </div>
    <div class="ft-btm">
      <span>Proposal mockup, not a live website. ${esc(c.name)} has not commissioned this.</span>
      <span>Prepared by FutureStack Solutions · <a href="mailto:${CONTACT}">${CONTACT}</a> · <span id="yr">${new Date().getFullYear()}</span></span>
    </div>
  </div>
</footer>

<script src="../_intl/site.js?v=1" defer></script>
</body>
</html>
`;
}

function watchPage(c) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>A website idea for ${esc(c.name)}</title>
<meta name="robots" content="noindex,nofollow">
<style>
body{margin:0;background:#0f1418;color:#e8edf0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
.bar{background:#12151b;color:#fff;font-size:.83rem;padding:9px 16px;text-align:center}
.bar b{color:#8fc2ff}
main{max-width:1000px;margin:0 auto;padding:28px 18px 48px}
h1{font-size:clamp(1.3rem,3vw,1.8rem);margin:0 0 16px}
video{width:100%;border-radius:14px;background:#000;display:block}
.cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:20px}
.cta a{background:${esc(c.accent || "#0e7c86")};color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:12px}
.cta a.ghost{background:none;border:1.5px solid #3a454d}
p.small{color:#9aa7b0;font-size:.85rem;margin-top:18px}
</style>
</head>
<body>
<div class="bar"><b>Proposal walkthrough</b> · Prepared for ${esc(c.name)} by FutureStack Solutions</div>
<main>
  <h1>A new homepage idea for ${esc(c.short)}</h1>
  <video src="walkthrough.mp4" poster="poster.jpg" controls playsinline preload="metadata"></video>
  <div class="cta">
    <a href="./">Open the mockup</a>
    <a class="ghost" href="mailto:${CONTACT}?subject=${encodeURIComponent("Website for " + c.short)}">Reply by email</a>
  </div>
  <p class="small">This is a proposal, not ${esc(c.short)}'s website, and nothing has been published in the clinic's name.</p>
</main>
</body>
</html>
`;
}

if (require.main === module) {
  const file = process.argv[2];
  if (!file) { console.error("usage: node tools/gen-preview.js config.json"); process.exit(1); }
  const c = JSON.parse(fs.readFileSync(file, "utf8"));
  const dir = path.join(ROOT, "samples", c.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), build(c));
  fs.writeFileSync(path.join(dir, "watch.html"), watchPage(c));
  console.log(`wrote samples/${c.slug}/index.html and watch.html`);
}

module.exports = { build, watchPage };
