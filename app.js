/* Formora landing page — language, the App Store link, and the motion.
   One file, no dependencies: the page has to open from a file:// URL and
   land in under a second on a phone on 3G. */

/* ═══════════════════════════ 1. strings ═══════════════════════════ */
/* English is the source language and also lives in the markup, so the
   page reads correctly with JavaScript off. Translations go here as
   whole dictionaries: add `ru: { ... }` with the same keys and the
   language switch appears by itself. */

const STRINGS = {
  en: {
    "doc.title": "Formora — the scale is a poor narrator",
    "doc.lang": "en",

    "cta.short": "App Store",
    "cta.pre": "Download on the",
    "cta.store": "App Store",

    "hero.eyebrow": "Body tracking for iPhone",
    "hero.title": "The scale is a poor narrator.",
    "hero.lead": "Formora keeps your weight, your measurements and your photos together — and puts the reason next to the number: the phase of your cycle, the dose you were on, the waist that moved while the scale stood still.",
    "hero.fineprint": "iPhone, iOS 17 and up · Free to start · No account",

    "cycle.eyebrow": "Your cycle, on every chart",
    "cycle.title": "Before your period the weight goes up. Most of that is water.",
    "cycle.body": "Formora draws your cycle phases straight onto the charts, so a jump has its reason beside it instead of ruining your week. It also points out the phase where two weigh-ins compare fairly. Phases come from Apple Health, or you mark day one yourself.",
    "cycle.aside": "Only the period days are taken as fact. The rest is an estimate from your average cycle length — and the app says so, in those words.",

    "measure.eyebrow": "Measurements",
    "measure.title": "Left and right are kept apart.",
    "measure.body": "Biceps, forearms, thighs and calves are separate metrics, not an average. Neck, shoulders, chest, waist, abdomen and hips are there too, and anything else you want to follow you can add with its own icon and colour.",
    "measure.aside": "The value is set on a ruler with a tick every millimetre of tape — wide enough that 88.0 is somewhere your finger can actually land. Impossible numbers and suspicious jumps are caught on save.",

    "tape.eyebrow": "How to hold the tape",
    "tape.title": "Taken the same way twice, a tape beats a scale.",
    "tape.caption": "waist · six months apart",
    "tape.where.label": "Where",
    "tape.where": "The tape goes around the narrowest part of your waist, usually just above the belly button.",
    "tape.how.label": "How",
    "tape.how": "Stand straight and breathe out gently. The tape lies flat against the skin without digging in.",
    "tape.avoid.label": "Not that",
    "tape.avoid": "Don't suck your stomach in, and don't measure right after a meal.",
    "tape.aside": "Every measurement in the app carries these three lines and a silhouette showing where the tape sits. Repeating a measurement the same way matters more than getting it exactly right.",

    "notice.eyebrow": "What it notices",
    "notice.title": "Statistics on your own records — not a motivational quote.",
    "notice.body": "Formora runs the numbers and tells you what came out: whether the weight is holding while the waist drops, whether this is a plateau or just your usual range, whether the pace has slowed, how far the goal is on the current trend. Every observation says how many records it was built from, so you can disagree with it.",
    "notice.card.title": "Formora noticed",
    "notice.card1": "Weight is holding still while the waist has come down",
    "notice.card1.evidence": "Based on 23 records over the last 12 weeks.",
    "notice.card2": "Your weight has held for a month. That's a plateau, not the usual range",
    "notice.card2.evidence": "Based on 18 records over the last 8 weeks.",
    "notice.card3": "The lowest number in three months. A good day",
    "notice.card3.evidence": "Based on 41 records over the last 13 weeks.",

    "photo.eyebrow": "Progress photos",
    "photo.title": "Your last shot sits over the camera, so the new one lines up.",
    "photo.body": "A grid, a level and a timer set to 3, 5 or 10 seconds — enough to take the photo without asking anyone for help. Import a batch from your library and Formora sorts the shots into front, side and back. Any two compare with a slider.",
    "photo.aside": "Before you share one, faces are pixelated rather than blurred — a blur can be partly undone.",

    "meds.eyebrow": "If you're on a GLP-1",
    "meds.title": "The dose you were on, under the weight you had.",
    "meds.body": "Log your doses and Formora shows how much is still working today — a curve built from the half-life in the prescribing information, with your next dose marked on the same chart. The dose runs as a band under your weight, so you can see which dose moved what.",
    "meds.aside": "Semaglutide, tirzepatide, liraglutide and dulaglutide, injections and tablets. The dose log itself is free — it's a medical record, not a hostage.",

    "privacy.eyebrow": "Where it all lives",
    "privacy.title": "On your phone. In your iCloud. Nowhere else.",
    "privacy.body": "There is no account to make. Your measurements, your cycle and your doses never touch a server of ours. Everything is encrypted on the phone and goes to your own iCloud with a key we never see; a new phone restores in one tap, and two iPhones stay in sync.",
    "privacy.aside": "A week of daily backups and a month of weekly ones are kept alongside, listed by date — so a mistake you notice on Thursday isn't already in the only copy. Analytics stay off until you turn them on.",

    "faq.title": "Before you download",
    "faq.q1": "Is it free?",
    "faq.a1": "Free gives you 5 measurements, 90 days of history, photos, charts and cycle phases. Pro opens your whole history, unlimited measurements and photos, body fat and the advanced metrics, correlations, the cycle breakdown and CSV and PDF export. There is no paywall before your first measurement.",
    "faq.q2": "Do I have to track my cycle?",
    "faq.a2": "No. Say no in onboarding and the app never brings it up again. Everything else works the same, which is why it also works for men.",
    "faq.q3": "What happens to my data?",
    "faq.a3": "It stays on your iPhone, and in your own iCloud if you switch backup on, encrypted with a key we don't have. No account, no server of ours. You can export everything as CSV or a PDF, or wipe it all, whenever you like.",
    "faq.q4": "What if I measure badly?",
    "faq.a4": "Then measure badly the same way every time. Repeating a measurement the same way matters more than getting it exactly right — the app only ever compares you with you. Every metric carries three lines on where the tape goes, and obviously impossible values get caught on save.",
    "faq.q5": "Is there an Android version?",
    "faq.a5": "No — iPhone only, iOS 17 and up. The cycle layer, the widgets and Apple Health are what the app is built on, and a half version of that is not worth shipping.",
    "faq.q6": "Is any of this medical advice?",
    "faq.a6": "No. The “estimated amount working” curve comes from the published half-life and does not show the level of a drug in your blood. Talk to your doctor about your dose and your schedule. Where the app states a health fact — a BMI band, a waist-to-hip threshold — it names the publisher and links the document.",

    "final.title": "Made by one person, who answers the support mail herself.",
    "final.body": "If something is broken, you're writing to the person who broke it.",

    "foot.privacy": "Privacy",
    "foot.terms": "Terms",
    "foot.support": "Support",
    "foot.author": "Kristina",
    "foot.note": "Formora is not affiliated with or endorsed by Novo Nordisk, Eli Lilly or any other manufacturer.",

    /* Links that differ per language. The legal pages live in their own
       repository and are named privacy.html / privacy.ru.html / privacy.es.html. */
    "url.privacy": "https://krispo95.github.io/formora-legal/privacy.html",
    "url.terms": "https://krispo95.github.io/formora-legal/terms.html",
  },
};

const LANG_LABEL = { en: "EN", ru: "RU", es: "ES" };
const FALLBACK = "en";
const STORAGE_KEY = "formora-site-lang";

/* ═════════════════════════ 2. App Store link ══════════════════════ */

const APP_ID = "6781046163";
/* The provider token of the App Store Connect account, and a campaign
   token so this page shows up in App Analytics separately from the bio
   link page. Apple truncates `ct` at 40 characters. */
const PROVIDER_TOKEN = "129030541";

/* Parameters worth carrying through to the store link. Instagram adds
   fbclid on its own; the rest is whatever the bio link was built with.
   Anything else in the query string is ignored rather than trusted. */
const PASS_THROUGH = /^(utm_(source|medium|campaign|content|term|id)|fbclid|igshid|gclid|ttclid|msclkid|twclid|yclid)$/i;

function incomingParams() {
  try {
    return new URLSearchParams(location.search);
  } catch (e) {
    return new URLSearchParams();
  }
}

/* A campaign token built from where the visit came from: site_ig_bio for
   the Instagram bio, site_direct for someone who typed the address. Only
   lowercase letters, digits and underscores survive — Apple's own rule. */
function campaignToken(params, lang) {
  const parts = ["site", params.get("utm_source"), params.get("utm_content"), lang];
  const token = parts
    .filter(Boolean)
    .join("_")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  return (token || "site_direct").slice(0, 40);
}

function storeUrl(lang) {
  const params = incomingParams();
  const url = new URL("https://apps.apple.com/app/id" + APP_ID);
  url.searchParams.set("pt", PROVIDER_TOKEN);
  url.searchParams.set("ct", campaignToken(params, lang));
  url.searchParams.set("mt", "8");

  /* Carry the campaign parameters forward so a click can still be tied
     back to the post it came from. Apple ignores what it doesn't know;
     values are capped so a mangled query can't build a silly URL. */
  for (const [key, value] of params) {
    if (!PASS_THROUGH.test(key)) continue;
    if (!value) continue;
    url.searchParams.set(key.toLowerCase(), value.slice(0, 120));
  }
  return url.toString();
}

/* ═══════════════════════════ 3. language ══════════════════════════ */

function langFromUrl() {
  const raw = incomingParams().get("lang");
  if (!raw) return null;
  const lang = raw.trim().toLowerCase().slice(0, 2);
  return STRINGS[lang] ? lang : null;
}

function pickLang() {
  const fromUrl = langFromUrl();
  if (fromUrl) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && STRINGS[saved]) return saved;
  } catch (e) { /* private mode — fall through to the browser's guess */ }
  const browser = (navigator.language || FALLBACK).toLowerCase().slice(0, 2);
  return STRINGS[browser] ? browser : FALLBACK;
}

function applyLang(lang) {
  const dict = STRINGS[lang] || STRINGS[FALLBACK];

  document.documentElement.lang = dict["doc.lang"] || lang;
  document.title = dict["doc.title"];

  for (const el of document.querySelectorAll("[data-i18n]")) {
    const value = dict[el.dataset.i18n];
    if (value != null) el.textContent = value;
  }

  /* The screenshots follow the language: a Russian visitor should see a
     Russian app. Every set is the same shape, so the swap cannot move
     the layout. */
  for (const img of document.querySelectorAll("[data-shot]")) {
    const src = "assets/screen-" + img.dataset.shot + "." + lang + ".webp";
    if (!img.getAttribute("src").endsWith(src)) img.setAttribute("src", src);
  }

  const legal = { "foot.privacy": "url.privacy", "foot.terms": "url.terms" };
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = legal[el.dataset.i18n];
    if (key && dict[key]) el.setAttribute("href", dict[key]);
  }

  for (const el of document.querySelectorAll("[data-store]")) {
    el.setAttribute("href", storeUrl(lang));
  }

  for (const btn of document.querySelectorAll(".lang__btn")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
  }

  try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* nothing to do */ }
}

function buildLangSwitch() {
  const langs = Object.keys(STRINGS);
  const nav = document.querySelector("[data-lang-switch]");
  if (!nav || langs.length < 2) return;   /* one language: no switch */

  nav.hidden = false;
  nav.innerHTML = "";
  for (const lang of langs) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang__btn";
    btn.dataset.lang = lang;
    btn.textContent = LANG_LABEL[lang] || lang.toUpperCase();
    btn.addEventListener("click", () => {
      applyLang(lang);
      /* Keep the address bar honest, so a copied link carries what is on
         screen — and leave every other parameter alone. */
      try {
        const url = new URL(location.href);
        url.searchParams.set("lang", lang);
        history.replaceState(null, "", url);
      } catch (e) { /* nothing to do */ }
    });
    nav.appendChild(btn);
  }
}

buildLangSwitch();
applyLang(pickLang());

/* ═══════════════════════════ 4. motion ════════════════════════════ */

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── sections arriving ─────────────────────────────────────────── */

if ("IntersectionObserver" in window && !reduced) {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      seen.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  /* Siblings arrive one after another rather than all at once. */
  const groups = new Map();
  for (const el of document.querySelectorAll(".reveal")) {
    const parent = el.parentElement;
    const index = groups.get(parent) || 0;
    groups.set(parent, index + 1);
    if (index) el.style.setProperty("--delay", Math.min(index, 4) * 70 + "ms");
    seen.observe(el);
  }
} else {
  for (const el of document.querySelectorAll(".reveal")) el.classList.add("is-in");
}

/* ── the thumb's call to action ────────────────────────────────── */

const dock = document.querySelector("[data-dock]");
const sentinel = document.querySelector(".hero__sentinel");
const closing = document.querySelector(".final");

if (dock && sentinel && "IntersectionObserver" in window) {
  dock.hidden = false;

  /* Two conditions, one class: the dock comes up once the hero's own
     button has gone past, and ducks again when the closing one is on
     screen — the page should never show the same button twice. */
  let past = false, atEnd = false;
  const sync = () => dock.classList.toggle("is-up", past && !atEnd);

  new IntersectionObserver(([entry]) => {
    past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    sync();
  }, { threshold: 0 }).observe(sentinel);

  if (closing) {
    new IntersectionObserver(([entry]) => {
      atEnd = entry.isIntersecting;
      sync();
    }, { threshold: 0.25 }).observe(closing);
  }
}

/* ── the phones leaning as they pass ───────────────────────────── */
/* One rAF loop for the whole page: a passive scroll listener only ever
   raises a flag, and the work happens once per frame, writing a custom
   property that the stylesheet turns into a transform. Nothing here
   reads layout after writing it, so the scroll never stutters. */

const phones = Array.from(document.querySelectorAll("[data-tilt]"));
const header = document.querySelector(".top");
let ticking = false;

function frame() {
  ticking = false;
  const h = window.innerHeight;

  if (header) header.classList.toggle("is-stuck", window.scrollY > 8);

  if (reduced) return;
  for (const phone of phones) {
    const box = phone.getBoundingClientRect();
    if (box.bottom < -200 || box.top > h + 200) continue;
    /* −1 when the element is entering from the bottom, +1 on its way out. */
    const centre = box.top + box.height / 2;
    const p = Math.max(-1, Math.min(1, (h / 2 - centre) / (h / 2 + box.height / 2)));
    phone.style.setProperty("--p", p.toFixed(3));
  }
}

function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(frame);
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll, { passive: true });
frame();

/* ── the measurement settling ──────────────────────────────────── */

const counter = document.querySelector("[data-count-to]");

if (counter) {
  const from = parseFloat(counter.dataset.countFrom);
  const to = parseFloat(counter.dataset.countTo);
  const strip = document.querySelector(".tape__strip");

  const run = () => {
    if (reduced) { counter.textContent = to.toFixed(1); return; }
    const started = performance.now();
    const span = 1400;
    counter.textContent = from.toFixed(1);

    const step = (now) => {
      const t = Math.min(1, (now - started) / span);
      const eased = 1 - Math.pow(1 - t, 3);
      counter.textContent = (from + (to - from) * eased).toFixed(1);
      if (strip) strip.style.setProperty("--tape", eased.toFixed(3));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      run();
    }, { threshold: 0.4 });
    watch.observe(counter.closest(".tape") || counter);
  } else {
    run();
  }
}
