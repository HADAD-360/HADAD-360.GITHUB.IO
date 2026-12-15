// Keep the public site independent of the optional Firebase network dependency.
let firebaseSdkPromise;
const firebaseSdkUrl = "https://www.gstatic.com/firebasejs/10.7.1/";
let initializeApp, getAuth, signInWithPopup, signInWithRedirect, getRedirectResult,
  GoogleAuthProvider, signOut, onAuthStateChanged, initializeFirestore, getFirestore,
  memoryLocalCache, doc, getDoc, getDocs, setDoc, deleteDoc, collection, onSnapshot,
  query, orderBy, writeBatch, runTransaction;

function loadFirebaseSdk() {
  firebaseSdkPromise ??= Promise.all([
    import(`${firebaseSdkUrl}firebase-app.js`),
    import(`${firebaseSdkUrl}firebase-auth.js`),
    import(`${firebaseSdkUrl}firebase-firestore.js`)
  ]).then(([a, b, c]) => {
    ({ initializeApp } = a);
    ({ getAuth, signInWithPopup, signInWithRedirect, getRedirectResult,
      GoogleAuthProvider, signOut, onAuthStateChanged } = b);
    ({ initializeFirestore, getFirestore, memoryLocalCache, doc, getDoc, getDocs,
      setDoc, deleteDoc, collection, onSnapshot, query, orderBy, writeBatch, runTransaction } = c);
  });
  return firebaseSdkPromise;
}

import { firebaseConfig, ADMIN_EMAILS, isFirebaseConfigured, getActiveFirebaseConfig } from "./firebase-config.js";
import { DEFAULT_SITE_CONFIG, DEFAULT_PROJECTS } from "./default-data.js";

const $ = (id) => document.getElementById(id);
const visualEditors = new WeakMap();
const leadMenuEditors = new Map();

const CACHE_DB_NAME = "avi_hadad_fast_cache_v1";
const CACHE_STORE = "site_snapshot";
const AI_CFG_KEY = "hadad360_ai_cfg_v1";
const AUTO_IMG_REGEX = /^(\d+)\.(jpe?g|png|webp|gif|bmp|avif|jfif|svg)$/i;

const ICONS = {
  layers: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  paint: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="14" height="6" rx="2"/><path d="M17 6h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-7v3"/><rect x="10" y="15" width="4" height="6" rx="1"/></svg>',
  wrench: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  building: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01"/></svg>',
  shield: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
  sun: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><path d="M5 20v-7l7-5 7 5v7"/><path d="M9 20v-5h6v5"/></svg>'
};

const DEFAULT_SECTIONS = {
  servicesEyebrow: "תחומי התמחות",
  servicesTitle: "השירותים שלנו",
  servicesDesc: "כל עבודות השיפוץ, התחזוקה ופיתוח החוץ בביצוע מקצועי וישיר, ללא פערי תיווך.",
  projectsEyebrow: "תיק עבודות",
  projectsTitle: "עבודות נבחרות מהשטח",
  projectsDesc: "הצצה לפרויקטים שביצענו — לחצו על כל תמונה להגדלה ולפרטים נוספים.",
  processEyebrow: "תהליך מסודר ושקוף",
  processTitle: "איך זה עובד?",
  processDesc: "ארבעה שלבים פשוטים מהשיחה הראשונה ועד לתוצאה שחיכיתם לה.",
  whyEyebrow: "הערך המוסף שלנו",
  whyTitle: "למה לבחור באבי חדד?",
  whyDesc: "מקצועיות, אמינות, תוצאה.",
  testimonialsEyebrow: "לקוחות ממליצים",
  testimonialsTitle: "מה אומרים הלקוחות",
  testimonialsDesc: "השקט הנפשי שלכם הוא כרטיס הביקור הכי טוב שלנו.",
  faqEyebrow: "מידע חשוב",
  faqTitle: "שאלות נפוצות",
  faqDesc: "תשובות קצרות לשאלות שלקוחות שואלים לפני שמתחילים עבודה.",
  contactEyebrow: "דברו איתנו",
  contactTitle: "רוצים הצעת מחיר הוגנת?",
  contactDesc: "השאירו פרטים בטופס או שלחו הודעה ישירה בוואטסאפ ונחזור אליכם בהקדם.",
  contactCardTitle: "פרטי התקשרות ישירים",
  contactCardDesc: "זמינים לייעוץ ראשוני, הצעות מחיר ותיאום פגישה בשטח.",
  formCardTitle: "בקשה להצעת מחיר",
  formCardDesc: "מלאו כמה פרטים קצרים — ניתן לשלוח ישירות בוואטסאפ או להשאיר פנייה באתר.",
  formWaBtnText: "שליחה מהירה בוואטסאפ",
  formSubmitBtnText: "השארת פנייה"
};

const state = {
  config: structuredClone(DEFAULT_SITE_CONFIG),
  projects: structuredClone(DEFAULT_PROJECTS),
  leads: [],
  user: null,
  isAdmin: false,
  activeCategory: "הכל",
  filteredProjects: [],
  lightboxItems: [],
  lightboxIndex: 0,
  unsubLeads: null,
  unsubAdminSecrets: null,
  draftConfig: null,
  draftProjects: null,
  studioBaseConfig: null,
  studioBaseProjects: null,
  studioCloudReady: false,
  studioProjectsReady: false,
  cloudProjects: [],
  autoNumberedImages: [],
  heroSlides: [],
  heroSlideIndex: 0,
  heroTimer: null,
  heroPaused: false,
  heroAutoEnabled: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  heroTransition: null,
  liveEditMode: false,
  liveEditSession: null,
  liveSessionSnapshot: null,
  liveSessionDirty: false,
  clickTextEditEnabled: true,
  studioHasUnsaved: false,
  lastJsonRollback: null
};

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const isPlaceholder = (value) => /^\s*\[/.test(String(value || ""));
const publishedTestimonials = () => (state.config.testimonials || []).filter(t =>
  t?.name?.trim() && t?.quote?.trim() && !isPlaceholder(t.name) && !isPlaceholder(t.quote)
);
const publishedFaqs = () => (state.config.faqs || []).filter(f =>
  f?.question?.trim() && f?.answer?.trim() && !isPlaceholder(f.answer)
);
const safeHex = (value, fallback) => /^#[0-9a-f]{3,8}$/i.test(String(value)) && [4,5,7,9].includes(value.length) ? value : fallback;
function httpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

function mergeCmsConfig(parsedCms = {}) {
  const baseCms = structuredClone(DEFAULT_SITE_CONFIG.cms || {});
  const src = (parsedCms && typeof parsedCms === "object") ? parsedCms : {};
  const mergedNav = {};
  Object.keys(baseCms.navLinks || {}).forEach((k) => {
    mergedNav[k] = { ...baseCms.navLinks[k], ...(src.navLinks?.[k] || {}) };
  });
  return {
    ...baseCms,
    ...src,
    allCategoryLabel: String(src.allCategoryLabel || baseCms.allCategoryLabel || "הכל"),
    defaultAutoCategory: String(src.defaultAutoCategory || baseCms.defaultAutoCategory || "עבודות מהשטח"),
    categoryOrder: Array.isArray(src.categoryOrder) ? src.categoryOrder : (baseCms.categoryOrder || []),
    announcement: { ...baseCms.announcement, ...(src.announcement || {}) },
    navLinks: mergedNav,
    visibility: { ...baseCms.visibility, ...(src.visibility || {}) },
    theme: { ...baseCms.theme, ...(src.theme || {}) },
    floatingWa: {
      bgColor: "#25D366",
      label: "שלח הודעה בוואטסאפ לאבי חדד",
      customIcon: "",
      ...(baseCms.floatingWa || {}),
      ...(src.floatingWa || {})
    },
    textOverrides: { ...(baseCms.textOverrides || {}), ...(src.textOverrides || {}) },
    customCode: { ...baseCms.customCode, ...(src.customCode || {}) }
  };
}

function mergeSiteConfig(raw = {}) {
  const base = structuredClone(DEFAULT_SITE_CONFIG);
  const src = (raw && typeof raw === "object") ? raw : {};
  return {
    ...base,
    ...src,
    business: { ...base.business, ...(src.business || {}) },
    hero: { ...base.hero, ...(src.hero || {}) },
    sections: { ...DEFAULT_SECTIONS, ...(src.sections || {}) },
    cms: mergeCmsConfig(src.cms)
  };
}

function ensureCms(targetCfg = state.config) {
  targetCfg.cms = mergeCmsConfig(targetCfg.cms);
  return targetCfg.cms;
}

let app = null;
let auth = null;
let db = null;
let deferredPwaPrompt = null;

// =========================================================================
// Fast IndexedDB Snapshot Cache
// =========================================================================
const fastCache = {
  open() {
    return new Promise((resolve) => {
      if (typeof indexedDB === "undefined") return resolve(null);
      try {
        const req = indexedDB.open(CACHE_DB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(CACHE_STORE)) {
            req.result.createObjectStore(CACHE_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  },
  async get(key) {
    const idb = await this.open();
    if (!idb) return null;
    return new Promise((resolve) => {
      try {
        const tx = idb.transaction(CACHE_STORE, "readonly");
        const req = tx.objectStore(CACHE_STORE).get(key);
        req.onsuccess = () => { idb.close(); resolve(req.result || null); };
        req.onerror = () => { idb.close(); resolve(null); };
      } catch { idb.close(); resolve(null); }
    });
  },
  async set(key, value) {
    const idb = await this.open();
    if (!idb) return;
    return new Promise((resolve) => {
      try {
        const tx = idb.transaction(CACHE_STORE, "readwrite");
        tx.objectStore(CACHE_STORE).put(value, key);
        tx.oncomplete = () => { idb.close(); resolve(); };
        tx.onerror = () => { idb.close(); resolve(); };
      } catch { idb.close(); resolve(); }
    });
  }
};

// =========================================================================
// Utilities
// =========================================================================
function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildWhatsAppUrl(number, text) {
  let clean = String(number || "972532120390").replace(/\D/g, "");
  if (clean.startsWith("00")) clean = clean.slice(2);
  else if (/^0\d{8,9}$/.test(clean)) clean = `972${clean.slice(1)}`;
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

function isAdminEmail(email) {
  const clean = String(email || "").toLowerCase().trim();
  return ADMIN_EMAILS.some((e) => e.toLowerCase().trim() === clean);
}

let liveFeedbackTimer;
function showToast(message, type = "") {
  if (state.liveEditMode) {
    const feedback = !$("live-edit-drawer")?.hidden ? $("live-edit-feedback") : null;
    if (feedback) {
      feedback.textContent = message;
      feedback.dataset.tone = type;
      return;
    }
    const dock = $("edit-dock-status");
    if (dock && !topDialog()) {
      const original = dock.dataset.hint || dock.textContent;
      dock.dataset.hint = original;
      dock.textContent = message;
      clearTimeout(liveFeedbackTimer);
      liveFeedbackTimer = setTimeout(() => { dock.textContent = original; }, 4500);
      return;
    }
  }
  const host = $("toast-container");
  if (!host) return;
  const div = document.createElement("div");
  div.className = `toast-msg ${type}`;
  div.textContent = message;
  host.appendChild(div);
  setTimeout(() => {
    div.style.opacity = "0";
    div.style.transform = "translateY(10px)";
    div.style.transition = "0.25s ease";
    setTimeout(() => div.remove(), 260);
  }, 4000);
}

function setCloudStatus(status, text) {
  const dot = $("cloud-sync-dot");
  const lbl = $("cloud-sync-label");
  if (dot) dot.className = `sync-dot ${status}`;
  if (lbl) lbl.textContent = text;
}

// Older Firestore seed documents retain these paths. Resolve them without overwriting the documents.
const legacyPhotos = new Map([
  ["./assets/images/work-deck.jpg", "./2.jpg"],
  ["./assets/images/work-fence.jpg", "./3.jpg"],
  ["./assets/images/work-walkway.jpg", "./1.jpg"]
]);
const preservedPhoto = path => legacyPhotos.get(path) || path;
const knownPhoto = path => DEFAULT_PROJECTS.find(p => p.image === path);
const publicValue = val => isPlaceholder(val) ? "" : (val || "");
function getProjectImages(proj) {
  const photos = [proj?.image, ...(Array.isArray(proj?.images) ? proj.images : [])]
    .filter(img => typeof img === "string" && img.trim()).map(preservedPhoto);
  return photos.length ? [...new Set(photos)] : ["./icon.svg"];
}

async function compressImageForFirestore(file, maxWidth = 1150, maxBase64Len = 650000) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let quality = 0.82;
        let dataUrl = canvas.toDataURL("image/jpeg", quality);
        while (dataUrl.length > maxBase64Len && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// =========================================================================
// Auto-Discovery of Numbered Images (1.jpg, 2.png, 3.webp...) on GitHub
// =========================================================================
function getGithubRepoInfo() {
  const host = window.location.hostname.toLowerCase();
  if (host.endsWith(".github.io")) {
    const owner = host.replace(".github.io", "");
    const pathSeg = window.location.pathname.split("/").filter(Boolean)[0];
    const repo = pathSeg && !pathSeg.includes(".") ? pathSeg : `${owner}.github.io`;
    return { owner, repo };
  }
  return { owner: "HADAD-360", repo: "HADAD-360.GITHUB.IO" };
}

async function discoverNumberedImages() {
  if (!navigator.onLine) return state.autoNumberedImages;
  const { owner, repo } = getGithubRepoInfo();
  const found = [];

  const scanDir = async (dirPath = "") => {
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${dirPath}`;
    const res = await fetch(apiUrl, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const items = await res.json();
    if (!Array.isArray(items)) return;

    for (const entry of items) {
      if (entry.type === "file" && AUTO_IMG_REGEX.test(entry.name)) {
        const num = Number(entry.name.match(AUTO_IMG_REGEX)[1]);
        const relPath = dirPath ? `./${dirPath}/${entry.name}` : `./${entry.name}`;
        found.push({ num, name: entry.name, path: relPath });
      } else if (entry.type === "dir" && !dirPath && entry.name.toLowerCase() === "images") {
        await scanDir(entry.name).catch(() => {});
      }
    }
  };

  try {
    await scanDir("");
    found.sort((a, b) => a.num - b.num);
    state.autoNumberedImages = found;
    fastCache.set("autoNumberedImages", found);
    return found;
  } catch {
    const cached = await fastCache.get("autoNumberedImages");
    if (Array.isArray(cached) && cached.length) {
      state.autoNumberedImages = cached;
      return cached;
    }
    const exts = ["jpg", "jpeg", "png", "webp", "JPG", "PNG"];
    const probed = [];
    let misses = 0;
    for (let n = 1; n <= 20 && misses < 3; n++) {
      let matched = null;
      for (const ext of exts) {
        try {
          const r = await fetch(`./${n}.${ext}`, { method: "HEAD" });
          if (r.ok) { matched = { num: n, name: `${n}.${ext}`, path: `./${n}.${ext}` }; break; }
        } catch {}
      }
      if (matched) { probed.push(matched); misses = 0; } else { misses++; }
    }
    state.autoNumberedImages = probed;
    if (probed.length) fastCache.set("autoNumberedImages", probed);
    return probed;
  }
}

function rebuildMergedProjects() {
  // Normalize displayed image aliases without changing the Firestore baseline used for conflict checks.
  const cloudAll = (state.cloudProjects || []).map(project => ({...project}));
  const cloudById = new Map(cloudAll.map((p) => [String(p.id), p]));

  const referencedPaths = new Set();
  cloudAll.forEach(p => getProjectImages(p).forEach(im => referencedPaths.add(im.toLowerCase())));
  const defaults = cloudAll.length === 0 ? structuredClone(DEFAULT_PROJECTS) : [];
  for (const project of defaults) referencedPaths.add(project.image.toLowerCase());

  const visibleCloud = cloudAll.filter((p) => !p.hidden);
  const autoExtras = [];

  (state.autoNumberedImages || []).forEach((img) => {
    const autoId = `auto-img-${img.num}`;
    const existing = cloudById.get(autoId);
    if (existing) {
      if (!existing.hidden) {
        const sameNum = existing.image && new RegExp(`^\\./(?:images/)?${img.num}\\.[^/]+$`, "i").test(existing.image);
        if (sameNum && existing.image !== img.path) {
          existing.image = img.path;
          existing.images = [img.path, ...(existing.images || []).slice(1)];
        }
      }
      return;
    }
    if (referencedPaths.has(img.path.toLowerCase())) return;

    const known = knownPhoto(img.path);
    autoExtras.push({
      id: autoId,
      order: img.num,
      title: known?.title || `עבודה #${img.num}`,
      category: known?.category || ensureCms().defaultAutoCategory || "עבודות מהשטח",
      location: "",
      description: known?.description || "",
      image: img.path,
      images: [img.path],
      isAutoDetected: true
    });
  });

  state.projects = [...visibleCloud, ...defaults, ...autoExtras].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

  renderProjects(state.activeCategory);
  refreshHeroSlideshow();
  if ($("admin-studio-modal")?.classList.contains("open") && !state.studioHasUnsaved) {
    captureStudioProjects();
    renderAdminProjectsEditor();
  }
}

// =========================================================================
// Public Site Rendering
// =========================================================================
function applySectionHeadings() {
  const s = { ...DEFAULT_SECTIONS, ...(state.config.sections || {}) };
  const setHeader = (selector, eyebrow, title, desc) => {
    const el = document.querySelector(selector);
    if (!el) return;
    const ey = el.querySelector(".section-eyebrow");
    const h2 = el.querySelector("h2");
    const p = el.querySelector("p");
    if (ey && eyebrow) ey.textContent = eyebrow;
    if (h2 && title) h2.textContent = title;
    if (p && desc) p.textContent = desc;
  };
  setHeader("#services .section-header", s.servicesEyebrow, s.servicesTitle, s.servicesDesc);
  setHeader("#projects .section-header", s.projectsEyebrow, s.projectsTitle, s.projectsDesc);
  setHeader("#process .section-header", s.processEyebrow, s.processTitle, s.processDesc);
  const whyHeader = $("why-slogan")?.closest(".section-header");
  if (whyHeader) {
    if (whyHeader.querySelector(".section-eyebrow")) whyHeader.querySelector(".section-eyebrow").textContent = s.whyEyebrow;
    if (whyHeader.querySelector("h2")) whyHeader.querySelector("h2").textContent = s.whyTitle;
    if ($("why-slogan")) $("why-slogan").textContent = state.config.sections?.whyDesc || state.config.business?.slogan || s.whyDesc;
  }
  setHeader("#testimonials .section-header", s.testimonialsEyebrow, s.testimonialsTitle, s.testimonialsDesc);
  setHeader("#faq .section-header", s.faqEyebrow, s.faqTitle, s.faqDesc);
  setHeader("#contact .section-header", s.contactEyebrow, s.contactTitle, s.contactDesc);

  const infoH3 = document.querySelector(".contact-info-card h3");
  const infoP = document.querySelector(".contact-info-card > p");
  const formH3 = document.querySelector(".contact-form-card h3");
  const formP = document.querySelector(".contact-form-card > p");
  if (infoH3 && s.contactCardTitle) infoH3.textContent = s.contactCardTitle;
  if (infoP && s.contactCardDesc) {
    infoP.textContent = s.contactCardDesc;
    if (infoP.dataset.cmsText) infoP.dataset.cmsDefaultText = s.contactCardDesc;
  }
  if (formH3 && s.formCardTitle) formH3.textContent = s.formCardTitle;
  if (formP && s.formCardDesc) {
    formP.textContent = s.formCardDesc;
    if (formP.dataset.cmsText) formP.dataset.cmsDefaultText = s.formCardDesc;
  }
  if ($("send-wa-btn") && s.formWaBtnText) $("send-wa-btn").textContent = s.formWaBtnText;
  if ($("send-form-btn") && s.formSubmitBtnText) $("send-form-btn").textContent = s.formSubmitBtnText;
}

function applyCmsTheme(theme = {}) {
  let styleEl = $("cms-dynamic-theme-style");
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "cms-dynamic-theme-style";
    document.head.appendChild(styleEl);
  }
  const rad = Math.max(6, Math.min(30, Number(theme.radius) || 16));
  const scale = Math.max(85, Math.min(120, Number(theme.fontScale) || 100));
  styleEl.textContent = `
    html { font-size: ${scale}%; }
    :root {
      --gold: ${safeHex(theme.gold, "#C69749")};
      --navy: ${safeHex(theme.navy, "#0F2138")};
      --bg: ${safeHex(theme.bgLight, "#FFFFFF")};
      --radius-md: ${rad}px;
    }
    body.dark-mode {
      --bg: ${safeHex(theme.bgDark, "#0B1320")};
    }
  `;
}

function registerInlineCmsTextTargets() {
  const assign = (el, key) => {
    if (!el || el.dataset.cmsText) return;
    el.dataset.cmsText = key;
    el.dataset.cmsDefaultText = el.textContent.trim();
  };

  const explicit = [
    ["skipLink", ".skip-link"],
    ["hdrPhoneLabel", "#header-phone-btn > span:first-child"],
    ["hdrWaText", "#header-wa-btn"],
    ["installPwaText", "#install-pwa-btn"],
    ["heroShareText", "#hero-share-btn > span"],
    ["mobileCallText", "#mobile-call-btn"],
    ["mobileWaText", "#mobile-wa-btn"],
    ["contactWaAction", "#contact-wa-link"],
    ["footerShareText", "#footer-share-btn"]
  ];
  explicit.forEach(([k, sel]) => assign(document.querySelector(sel), k));

  const skipContainers = [
    "#stats-grid", "#services-grid", "#projects-grid", "#project-filters",
    "#process-grid", "#why-grid", "#testimonials-grid", "#faq-list",
    "#hero-showcase", "#social-links", "#cms-custom-html-top", "#cms-custom-html-bottom",
    ".section-header", ".brand-logo", ".main-nav", ".footer-links"
  ].join(",");

  const skipIds = new Set([
    "hero-badge", "hero-headline", "hero-description", "hero-promise-text",
    "hero-wa-cta", "hero-secondary-cta", "hero-phone-prompt", "hero-phone-num",
    "contact-phone-link", "contact-email-link", "contact-area", "contact-hours",
    "send-wa-btn", "send-form-btn", "form-status", "footer-brand", "footer-year",
    "header-phone-text", "open-admin-entry-btn"
  ]);

  let autoIdx = 0;
  document.querySelectorAll("#main-content label, #main-content .contact-list-text > span, #main-content .contact-info-card p, #main-content .contact-form-card p").forEach((el) => {
    if (el.dataset.cmsText) return;
    if (el.id && skipIds.has(el.id)) return;
    if (el.closest(skipContainers)) return;
    if (el.children.length > 0) return;
    const txt = el.textContent.trim();
    if (txt.length < 2) return;
    const key = el.id ? `id:${el.id}` : (el.tagName === "LABEL" && el.getAttribute("for")) ? `label:${el.getAttribute("for")}` : `auto:${autoIdx++}`;
    assign(el, key);
  });

  document.querySelectorAll("#lead-form input[placeholder], #lead-form textarea[placeholder]").forEach((inp) => {
    if (!inp.id || inp.dataset.cmsPlaceholderKey) return;
    inp.dataset.cmsPlaceholderKey = `ph:${inp.id}`;
    inp.dataset.cmsDefaultPlaceholder = inp.placeholder || "";
  });
}

function applyCmsToDom() {
  const cms = ensureCms();
  registerInlineCmsTextTargets();

  // 1. לוגו ו-Favicon
  const iconSrc = cms.brandIcon || "./icon.svg";
  const brandMark = document.querySelector(".brand-mark");
  if (brandMark) brandMark.src = iconSrc;
  document.querySelector('link[rel="icon"]')?.setAttribute("href", iconSrc);
  document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute("href", cms.brandIcon || "./icon.png");

  // 2. עיצוב ו-CSS חי
  applyCmsTheme(cms.theme || {});

  // 3. פס הודעה עליון
  const annBar = $("site-announcement-bar");
  if (annBar) {
    const showAnn = Boolean(cms.announcement?.enabled && String(cms.announcement?.text || "").trim());
    annBar.hidden = !showAnn;
    annBar.className = `site-announcement-bar tone-${cms.announcement?.tone || "gold"}`;
    if ($("site-announcement-text")) $("site-announcement-text").textContent = cms.announcement?.text || "";
  }

  // Keep nav in sync with hidden/empty sections.
  const sectionVisibility = { services: "showServices", projects: "showProjects", process: "showProcess",
    testimonials: "showTestimonials", faq: "showFaq", contact: "showContact" };
  const hasTestimonials = publishedTestimonials().length > 0;
  const hasFaqs = publishedFaqs().length > 0;
  const navMap = cms.navLinks || {};
  Object.entries(navMap).forEach(([secId, cfg]) => {
    if (!Object.hasOwn(sectionVisibility, secId)) return;
    const isVis = cfg?.visible !== false && cms.visibility?.[sectionVisibility[secId]] !== false &&
      (secId !== "testimonials" || hasTestimonials) && (secId !== "faq" || hasFaqs);
    document.querySelectorAll(`.main-nav a[href="#${secId}"], .footer-links a[href="#${secId}"]`).forEach((a) => {
      a.hidden = !isVis;
      if (cfg?.label) a.textContent = cfg.label;
    });
  });

  // 5. הצגה/הסתרה של סקציות ורכיבים
  const v = cms.visibility || {};
  const setHidden = (el, hide) => { if (el) el.hidden = Boolean(hide); };
  setHidden(document.querySelector(".stats-section"), v.showStats === false || $("stats-grid")?.dataset.count === "0");
  setHidden($("services"), v.showServices === false);
  setHidden($("projects"), v.showProjects === false);
  setHidden($("process"), v.showProcess === false);
  setHidden($("why-grid")?.closest("section"), v.showWhyUs === false);
  setHidden($("testimonials"), v.showTestimonials === false || !hasTestimonials);
  setHidden($("faq"), v.showFaq === false || !hasFaqs);
  setHidden($("contact"), v.showContact === false);
  setHidden(document.querySelector(".hero-media"), v.showHeroShowcase === false);
  const waBtn = $("floating-wa");
  setHidden(waBtn, v.showFloatingWa === false);
  if (waBtn) {
    const fw = cms.floatingWa || {};
    if (!waBtn.dataset.defaultSvg) {
      const origSvg = waBtn.querySelector(":scope > svg");
      if (origSvg) waBtn.dataset.defaultSvg = origSvg.outerHTML;
    }
    waBtn.style.background = fw.bgColor || "";
    const ariaTxt = (fw.label || "שלח הודעה בוואטסאפ").trim();
    waBtn.setAttribute("aria-label", ariaTxt);
    waBtn.setAttribute("title", ariaTxt);

    waBtn.querySelectorAll(":scope > svg, :scope > img.floating-wa-custom-img").forEach((n) => n.remove());
    if (fw.customIcon && fw.customIcon.trim()) {
      const img = document.createElement("img");
      img.src = fw.customIcon.trim();
      img.alt = "";
      img.className = "floating-wa-custom-img";
      waBtn.prepend(img);
    } else if (waBtn.dataset.defaultSvg) {
      waBtn.insertAdjacentHTML("afterbegin", waBtn.dataset.defaultSvg);
    }
  }
  ["header-share-btn", "hero-share-btn", "mobile-share-btn", "footer-share-btn"].forEach((id) => {
    setHidden($(id), v.showShareBtns === false);
  });
  setHidden($("install-pwa-btn"), v.showInstallPwa === false);

  // 6. עקיפות טקסט חופשיות + Placeholders
  const overrides = cms.textOverrides || {};
  document.querySelectorAll("[data-cms-text]").forEach((el) => {
    const key = el.dataset.cmsText;
    const custom = overrides[key];
    el.textContent = (custom !== undefined && custom !== "") ? custom : (el.dataset.cmsDefaultText || el.textContent);
  });
  document.querySelectorAll("[data-cms-placeholder-key]").forEach((inp) => {
    const phKey = inp.dataset.cmsPlaceholderKey;
    const customPh = overrides[phKey];
    inp.placeholder = (typeof customPh === "string" && customPh !== "") ? customPh : (inp.dataset.cmsDefaultPlaceholder || "");
  });
  applyVisualLabels(cms);
  renderStructuredLayout(cms);


}

function renderAllPublicSections() {
  renderBusinessAndHero();
  applySectionHeadings();
  renderStats();
  renderServices();
  renderProjects(state.activeCategory);
  renderProcess();
  renderWhyUs();
  renderTestimonials();
  renderFaqs();
  refreshHeroSlideshow();
  applyCmsToDom();
  if (state.liveEditMode) mountLiveEditPencils();
}

function renderBusinessAndHero() {
  const b = { ...DEFAULT_SITE_CONFIG.business, ...(state.config.business || {}) };
  document.querySelector(".brand-logo")?.setAttribute("aria-label", [b.brandKicker || "HADAD-360",b.brandFirst,b.brandLast,b.subtitle].filter(Boolean).join(" "));
  const h = { ...DEFAULT_SITE_CONFIG.hero, ...(state.config.hero || {}) };
  const setText = (id, val) => { const el = $(id); if (el) el.textContent = val; };
  const setHref = (id, val) => { const el = $(id); if (el) el.href = val; };

  const defaultWaMsg = b.whatsappDefaultMsg || `שלום ${b.ownerName || "אבי"}, הגעתי דרך האתר ואשמח לקבל הצעת מחיר לעבודה.`;
  const waHref = buildWhatsAppUrl(b.whatsappNumber, defaultWaMsg);
  const telHref = `tel:${(b.phoneClean || b.phoneDisplay || "").replace(/\D/g, "")}`;

  document.title = b.siteTitle || "אבי חדד – שיפוצים | HADAD-360";
  setText("brand-kicker", b.brandKicker || "HADAD-360");
  setText("brand-first", b.brandFirst || "");
  setText("brand-last", b.brandLast || "");
  setText("brand-subtitle", b.subtitle || "");

  setHref("header-phone-btn", telHref);
  setText("header-phone-text", b.phoneDisplay || "");
  setHref("header-wa-btn", waHref);

  setText("hero-badge", h.badge || b.slogan || "");
  setText("hero-headline", h.headline || "");
  setText("hero-description", h.description || "");
  setText("hero-promise-text", b.promise || "");
  setText("hero-wa-cta", h.primaryCta || "להצעת מחיר מהירה בוואטסאפ");
  setHref("hero-wa-cta", waHref);
  setText("hero-secondary-cta", h.secondaryCta || "צפייה בעבודות מהשטח");
  setHref("hero-phone-link", telHref);
  setText("hero-phone-prompt", h.phonePrompt || "מעדיפים לדבר ישירות? חייגו לאבי:");
  setText("hero-phone-num", b.phoneDisplay || "");

  setText("why-slogan", b.slogan || "");
  setHref("contact-phone-link", telHref);
  setText("contact-phone-link", b.phoneDisplay || "");
  setHref("contact-wa-link", waHref);
  const directMailSubject = encodeURIComponent(`פנייה מהאתר ${b.brandKicker || "HADAD-360"} – בקשה להצעת מחיר`);
  const directMailBody = encodeURIComponent(`שלום ${b.ownerName || "אבי"},\nהגעתי דרך האתר ואשמח לקבל פרטים והצעת מחיר עבור:\n`);
  setHref("contact-email-link", b.email ? `mailto:${b.email}?subject=${directMailSubject}&body=${directMailBody}` : "#contact");
  setText("contact-email-link", b.email || "");
  for (const [id, val] of [["contact-area", b.serviceArea], ["contact-hours", b.workingHours]]) {
    const value = publicValue(val);
    setText(id, value || (state.liveEditMode ? "לחצו להוספת פרטים" : ""));
    const row = $(id)?.closest("li");
    if (row) row.hidden = !value && !state.liveEditMode;
  }

  setHref("floating-wa", waHref);
  setHref("mobile-call-btn", telHref);
  setHref("mobile-wa-btn", waHref);

  setText("footer-brand", `${b.brandFirst} ${b.brandLast} – ${b.subtitle}`);
  setText("footer-year", `© ${new Date().getFullYear()} ${b.footerText || "כל הזכויות שמורות"}`);

  const socialEl = $("social-links");
  if (socialEl) {
    socialEl.innerHTML = "";
    if (httpsUrl(b.facebookUrl)) {
      socialEl.innerHTML += `<a class="btn btn-outline-light btn-sm" href="${escapeHtml(httpsUrl(b.facebookUrl))}" target="_blank" rel="noopener noreferrer">פייסבוק</a>`;
    }
    if (httpsUrl(b.instagramUrl)) {
      socialEl.innerHTML += `<a class="btn btn-outline-light btn-sm" href="${escapeHtml(httpsUrl(b.instagramUrl))}" target="_blank" rel="noopener noreferrer">אינסטגרם</a>`;
    }
  }
}

function renderStats() {
  const el = $("stats-grid");
  if (!el) return;
  const stats = (state.config.stats || []).filter(s => publicValue(s?.value));
  el.dataset.count = String(stats.length);
  el.innerHTML = stats.map((s) => `
    <div class="stat-item" data-config-index="${state.config.stats.indexOf(s)}">
      <div class="stat-value">${escapeHtml(s.value)}</div>
      <div class="stat-label">${escapeHtml(s.label)}</div>
    </div>
  `).join("");
}

function renderServices() {
  const items = state.config.services || [];
  const grid = $("services-grid");
  const select = $("lead-service");
  if (!grid) return;

  grid.innerHTML = items.map((s) => `
    <article class="service-card">
      <div class="service-icon" aria-hidden="true">${ICONS[s.icon] || ICONS.wrench}</div>
      <h3>${escapeHtml(s.title)}</h3>
      <p>${escapeHtml(s.description)}</p>
      <a href="#contact" class="service-link" data-select-service="${escapeHtml(s.title)}">${escapeHtml(ensureCms().serviceLinkText || "בקשו הצעת מחיר ←")}</a>
    </article>
  `).join("");

  if (select) {
    const selectedService = select.value;
    const other = readLayout(state.config.cms).serviceOther;
    const overrides = state.config.cms?.textOverrides || {};
    select.replaceChildren();
    leadMenuEditors.clear();
    items.forEach((service, index) => {
      const token = String(service.id || '').trim();
      // Only a unique, stable service ID may carry a dropdown-only label.
      const key = token && items.filter(x => String(x.id || '').trim() === token).length === 1
        ? `lead-option:${encodeURIComponent(token.slice(0, 160))}` : '';
      const option = new Option(shortText(overrides[key]) || service.title, service.title);
      select.append(option);
      leadMenuEditors.set(option, {key, index});
    });
    const option = new Option(other, other);
    select.append(option);
    leadMenuEditors.set(option, {other: true});
    if ([...select.options].some(opt => opt.value === selectedService)) select.value = selectedService;
    grid.querySelectorAll("[data-select-service]").forEach((a) => {
      a.addEventListener("click", () => { select.value = a.dataset.selectService; });
    });
  }
}

function getOrderedProjectCategories(projectsList = state.projects) {
  const sorted = [...projectsList].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const unique = [...new Set(sorted.map((p) => String(p.category || "").trim()).filter(Boolean))];
  const order = Array.isArray(ensureCms().categoryOrder) ? ensureCms().categoryOrder : [];
  if (!order.length) return unique;
  const rank = new Map(order.map((name, i) => [name, i]));
  return unique.sort((a, b) => (rank.has(a) ? rank.get(a) : 9999) - (rank.has(b) ? rank.get(b) : 9999));
}

function renderProjects(category = "__ALL__") {
  const cms = ensureCms();
  const sorted = [...state.projects].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const realCats = getOrderedProjectCategories(sorted);
  const allLabel = (cms.allCategoryLabel || "הכל").trim() || "הכל";

  let nextCat = category;
  if (!nextCat || nextCat === "__ALL__" || (nextCat === "הכל" && !realCats.includes("הכל"))) {
    nextCat = "__ALL__";
  } else if (!realCats.includes(nextCat)) {
    nextCat = "__ALL__";
  }
  state.activeCategory = nextCat;

  const filterEl = $("project-filters");
  if (filterEl) {
    const restoreFocus = filterEl.contains(document.activeElement);
    filterEl.hidden = cms.visibility?.showProjectFilters === false;
    const buttons = [
      { key: "__ALL__", label: allLabel },
      ...realCats.map((c) => ({ key: c, label: c }))
    ];
    filterEl.innerHTML = buttons.map((b) => `
      <button type="button" class="filter-btn ${b.key === state.activeCategory ? "active" : ""}" aria-pressed="${b.key === state.activeCategory}" data-cat="${escapeHtml(b.key)}">${escapeHtml(b.label)}</button>
    `).join("");
    if (restoreFocus) filterEl.querySelector('button[aria-pressed="true"]')?.focus({ preventScroll: true });
    filterEl.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => renderProjects(btn.dataset.cat));
    });
  }

  state.filteredProjects = state.activeCategory === "__ALL__"
    ? sorted
    : sorted.filter((p) => String(p.category || "").trim() === state.activeCategory);

  const gridEl = $("projects-grid");
  if (!gridEl) return;
  if (!state.filteredProjects.length) {
    gridEl.innerHTML = '<p style="text-align:center;grid-column:1/-1;color:var(--text-muted)">אין עבודות בקטגוריה זו כרגע.</p>';
    return;
  }

  gridEl.innerHTML = state.filteredProjects.map((p, idx) => {
    const imgs = getProjectImages(p);
    return `
      <article class="project-card" data-project-id="${escapeHtml(p.id)}">
        <div class="project-thumb" data-open-lightbox="${idx}" tabindex="0" role="button" aria-label="הגדל תמונה: ${escapeHtml(p.title)}">
          <img src="${escapeHtml(imgs[0])}" alt="${escapeHtml(p.title)}" loading="lazy" onerror="this.onerror=null;this.src='./icon.svg'">
          ${p.category ? `<span class="project-cat-badge">${escapeHtml(p.category)}</span>` : ""}
          ${imgs.length > 1 ? `<span class="project-count-badge">📷 ${imgs.length} תמונות</span>` : ""}
        </div>
        <div class="project-body">
          <h3>${escapeHtml(p.title)}</h3>
          ${publicValue(p.location) ? `<div class="project-location">📍 ${escapeHtml(p.location)}</div>` : ""}
          <p>${escapeHtml(p.description)}</p>
        </div>
      </article>
    `;
  }).join("");

  gridEl.querySelectorAll("[data-open-lightbox]").forEach((thumb) => {
    const open = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openLightboxForProject(Number(thumb.dataset.openLightbox));
    };
    thumb.addEventListener("click", open);
    thumb.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") open(e);
    });
  });
  if (state.liveEditMode) mountLiveEditPencils();
}

// =========================================================================
// Hero Auto-Rotating Showcase
// =========================================================================
function buildHeroSlidesPool() {
  const sorted = [...state.projects].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const pool = [];
  sorted.forEach((p) => {
    getProjectImages(p).forEach((img) => {
      if (img && img !== "./icon.svg") {
        pool.push({
          projectId: p.id,
          image: img,
          title: p.title || "עבודה מהשטח",
          category: p.category || "שיפוצים",
          location: p.location || "",
          description: p.description || ""
        });
      }
    });
  });
  const realImages = pool.filter((s) =>
    s.image.startsWith("data:image/") ||
    s.image.startsWith("http") ||
    /^\.\/(?:images\/)?\d+\./i.test(s.image)
  );
  const finalPool = realImages.length ? realImages : pool;
  if (!finalPool.length) {
    const h = state.config.hero || DEFAULT_SITE_CONFIG.hero;
    finalPool.push({
      image: h.featuredImage || "./icon.svg",
      title: h.featuredCaption || "אבי חדד – שיפוצים",
      category: "עבודות מהשטח",
      location: "",
      description: h.description || ""
    });
  }
  return finalPool;
}

function renderHeroSlide(index, animate = true) {
  if (!state.heroSlides.length) return;
  clearTimeout(state.heroTransition);
  state.heroSlideIndex = ((index % state.heroSlides.length) + state.heroSlides.length) % state.heroSlides.length;
  const slide = state.heroSlides[state.heroSlideIndex];
  const imgEl = $("hero-featured-img");
  if (!imgEl) return;

  const applySlideContent = () => {
    imgEl.onerror = () => {
      if (state.heroSlides.length > 1) {
        state.heroSlides.splice(state.heroSlideIndex, 1);
        renderHeroSlide(state.heroSlideIndex, false);
      } else {
        imgEl.onerror = null;
        imgEl.src = "./icon.svg";
      }
    };
    imgEl.src = slide.image;
    imgEl.alt = slide.title;
    if ($("hero-slide-cat")) $("hero-slide-cat").textContent = slide.category || "עבודות מהשטח";
    if ($("hero-featured-caption")) $("hero-featured-caption").textContent = slide.title || "";
    if ($("hero-slide-location")) $("hero-slide-location").textContent = publicValue(slide.location) ? `📍 ${slide.location}` : "";
    if ($("hero-slide-counter")) $("hero-slide-counter").textContent = state.heroSlides.length > 1 ? `${state.heroSlideIndex + 1} / ${state.heroSlides.length}` : "";
    if ($("hero-slide-desc")) $("hero-slide-desc").textContent = slide.description || "";

    const dotsHost = $("hero-dots");
    if (dotsHost) {
      if (dotsHost.childElementCount !== (state.heroSlides.length > 1 ? state.heroSlides.length : 0)) {
        const focusDot = dotsHost.contains(document.activeElement);
        dotsHost.innerHTML = state.heroSlides.length > 1
          ? state.heroSlides.map((_, i) => `<button type="button" class="hero-dot" data-hero-dot="${i}" aria-label="תמונה ${i + 1}"></button>`).join("")
          : "";
        if (focusDot) (dotsHost.children[state.heroSlideIndex] || $("hero-open-image"))?.focus({ preventScroll: true });
      }
      dotsHost.querySelectorAll("[data-hero-dot]").forEach((d, i) => {
        d.classList.toggle("active", i === state.heroSlideIndex);
        d.setAttribute("aria-current", String(i === state.heroSlideIndex));
        d.onclick = (e) => {
          e.stopPropagation();
          renderHeroSlide(Number(d.dataset.heroDot));
          restartHeroAutoplay();
        };
      });
    }
    if (state.liveEditMode) mountHeroControlEditors();
    imgEl.classList.remove("is-fading");
  };

  if (animate && !reducedMotion.matches) {
    imgEl.classList.add("is-fading");
    state.heroTransition = setTimeout(applySlideContent, 160);
  } else {
    applySlideContent();
  }
}

function restartHeroAutoplay() {
  clearInterval(state.heroTimer);
  const toggle = $("hero-autoplay-btn");
  if (toggle) {
    toggle.hidden = state.heroSlides.length <= 1;
    toggle.textContent = state.heroAutoEnabled ? "Ⅱ" : "▶";
    const label = state.heroAutoEnabled ? "השהיית החלפת תמונות" : "הפעלת החלפת תמונות";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
  const sec = Math.min(20, Math.max(2, Number(state.config.hero?.slideInterval) || 4.5));
  if (!state.heroAutoEnabled || state.heroSlides.length <= 1) return;
  state.heroTimer = setInterval(() => {
    if (state.heroPaused || state.liveEditMode || document.hidden || topDialog()) return;
    if ($("hero-showcase")?.contains(document.activeElement)) return;
    renderHeroSlide(state.heroSlideIndex + 1, true);
  }, sec * 1000);
}

function refreshHeroSlideshow() {
  state.heroSlides = buildHeroSlidesPool();
  const multi = state.heroSlides.length > 1;
  if ($("hero-prev-btn")) $("hero-prev-btn").style.display = multi ? "flex" : "none";
  if ($("hero-next-btn")) $("hero-next-btn").style.display = multi ? "flex" : "none";
  renderHeroSlide(state.heroSlideIndex, false);
  restartHeroAutoplay();
}

function renderProcess() {
  const el = $("process-grid");
  if (!el) return;
  el.innerHTML = (state.config.process || []).map((p) => `
    <article class="process-card">
      <div class="process-step">${escapeHtml(p.step)}</div>
      <h3>${escapeHtml(p.title)}</h3>
      <p>${escapeHtml(p.description)}</p>
    </article>
  `).join("");
}

function renderWhyUs() {
  const el = $("why-grid");
  if (!el) return;
  el.innerHTML = (state.config.whyUs || []).map((w) => `
    <article class="why-card">
      <h3>${escapeHtml(w.title)}</h3>
      <p>${escapeHtml(w.description)}</p>
    </article>
  `).join("");
}

function renderTestimonials() {
  const el = $("testimonials-grid");
  if (!el) return;
  el.innerHTML = publishedTestimonials().map((t) => `
    <article class="testimonial-card" data-config-index="${state.config.testimonials.indexOf(t)}">
      <div class="stars" aria-label="5 מתוך 5 כוכבים">★★★★★</div>
      <p class="testimonial-quote">"${escapeHtml(t.quote)}"</p>
      <div class="testimonial-author">
        <strong>${escapeHtml(t.name)}</strong>
        <span>${escapeHtml(t.project)}${t.location ? ` • ${escapeHtml(t.location)}` : ""}</span>
      </div>
    </article>
  `).join("");
}

function renderFaqs() {
  const el = $("faq-list");
  if (!el) return;
  const opened = state.liveEditMode && el.childElementCount
    ? new Set([...el.querySelectorAll('.faq-item.open')].map(card => card.dataset.configIndex)) : null;
  el.innerHTML = publishedFaqs().map((f, idx) => {
    const source = state.config.faqs.indexOf(f);
    const open = opened ? opened.has(String(source)) : idx === 0;
    return `
    <div class="faq-item ${open ? "open" : ""}" data-config-index="${source}">
      <button type="button" class="faq-question" aria-expanded="${open}" aria-controls="faq-answer-${idx}">
        <span>${escapeHtml(f.question)}</span>
        <span class="faq-icon" aria-hidden="true">+</span>
      </button>
      <div class="faq-answer" id="faq-answer-${idx}">${escapeHtml(f.answer)}</div>
    </div>
  `; }).join("");

  el.querySelectorAll(".faq-question").forEach((btn) => {
    btn.addEventListener("click", () => {
      const open = btn.parentElement.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });
}

// =========================================================================
// Lightbox & Modals
// =========================================================================
function showLightboxSlide() {
  const item = state.lightboxItems[state.lightboxIndex];
  if (!item) return;
  $("lightbox-img").onerror = (e) => { e.currentTarget.onerror = null; e.currentTarget.src = "./icon.svg"; };
  $("lightbox-img").src = item.image || "./icon.svg";
  $("lightbox-img").alt = item.title || "";
  $("lightbox-title").textContent = item.title || "";
  const loc = publicValue(item.location) ? `📍 ${item.location} — ` : "";
  $("lightbox-desc").textContent = `${loc}${item.description || ""}`;
}

function openLightboxWithList(items, startIdx = 0) {
  if (!items || !items.length) return;
  state.lightboxItems = items;
  state.lightboxIndex = startIdx;
  showLightboxSlide();
  for (const id of ["lightbox-prev", "lightbox-next"]) $(id).hidden = items.length <= 1;
  openModal("lightbox");
}

function openLightboxForProject(projIdx) {
  const flat = [];
  let targetStart = 0;
  state.filteredProjects.forEach((p, idx) => {
    if (idx === projIdx) targetStart = flat.length;
    getProjectImages(p).forEach((img) => {
      flat.push({ image: img, title: p.title, location: p.location, description: p.description });
    });
  });
  openLightboxWithList(flat, targetStart);
}

const dialogStack = [];
const inertBackground = new Set();
const topDialog = () => dialogStack.at(-1)?.el;
function dialogTargets(el) {
  return [...el.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]')]
    .filter(node => !node.disabled && node.tabIndex >= 0 && node.getClientRects().length && !node.closest('[inert]'));
}
function updateDialogBackground() {
  for (const el of inertBackground) el.inert = false;
  inertBackground.clear();
  const active = topDialog();
  document.body.classList.toggle("dialog-open", Boolean(active));
  if (!active) return;
  for (const el of document.body.children) {
    if (el === active || el.id === "toast-container" || el.inert || el.contains(active)) continue;
    el.inert = true;
    inertBackground.add(el);
  }
}
function closeLightbox() { closeModal("lightbox"); }

function openModal(id) {
  const el = $(id);
  if (!el || dialogStack.some(item => item.el === el)) return;
  dialogStack.push({ el, trigger: document.activeElement });
  el.classList.add("open");
  updateDialogBackground();
  (dialogTargets(el)[0] || el).focus({ preventScroll: true });
}

function closeModal(id) {
  const el = $(id);
  const index = dialogStack.findIndex(item => item.el === el);
  if (index < 0) return;
  const wasTop = topDialog() === el;
  const [{trigger}] = dialogStack.splice(index, 1);
  if (!wasTop && dialogStack[index] && el.contains(dialogStack[index].trigger)) dialogStack[index].trigger = trigger;
  el.classList.remove("open");
  if (id === "admin-studio-modal") {
    state.draftConfig = null; state.draftProjects = null; state.lastJsonRollback = null;
    state.studioBaseConfig = null; state.studioBaseProjects = null;
  }
  updateDialogBackground();
  if (wasTop) {
    const fallback = topDialog() ? dialogTargets(topDialog())[0] : $("main-content");
    const target = trigger?.isConnected && trigger.getClientRects().length && !trigger.closest('[inert]') ? trigger : fallback;
    target?.focus({ preventScroll: true });
  }
}

function requestCloseModal(id) {
  if (id === "admin-studio-modal") {
    if ($("admin-studio-modal")?.getAttribute("aria-busy") === "true") return;
    if (state.studioHasUnsaved && !confirm("לצאת מהסטודיו ללא שמירה?")) return;
    markStudioDirty(false);
    applyCmsTheme(ensureCms().theme || {});
  }
  closeModal(id);
}

// =========================================================================
// Share Flow
// =========================================================================
function getSharePayload() {
  const b = { ...DEFAULT_SITE_CONFIG.business, ...(state.config.business || {}) };
  const url = `${window.location.origin}${window.location.pathname}`;
  const title = b.shareTitle || `${b.siteTitle || "HADAD-360"} – ${b.brandFirst} ${b.brandLast}`;
  const text = b.shareText || `${b.brandFirst} ${b.brandLast} – ${b.subtitle}. ${b.slogan} חייגו ${b.phoneDisplay}`;
  return { title, text, url };
}

async function openShareFlow() {
  const { title, text, url } = getSharePayload();
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

  if (isMobile && navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
  }

  const b = { ...DEFAULT_SITE_CONFIG.business, ...(state.config.business || {}) };
  const fullMsg = `${title}\n${text}\n\u200E${url}`;
  if ($("share-url-input")) $("share-url-input").value = url;
  if ($("share-wa-link")) $("share-wa-link").href = `https://wa.me/?text=${encodeURIComponent(fullMsg)}`;
  if ($("share-tg-link")) $("share-tg-link").href = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(`${title} — ${text}`)}`;
  if ($("share-fb-link")) $("share-fb-link").href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;

  const mailInput = $("share-mail-to");
  const updateShareMailHref = () => {
    const recipient = (mailInput?.value || "").trim();
    const toAddr = recipient || (b.email || "");
    if ($("share-mail-link")) {
      $("share-mail-link").href = `mailto:${encodeURIComponent(toAddr)}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(fullMsg)}`;
    }
  };
  if (mailInput) {
    mailInput.value = b.email || "";
    mailInput.oninput = updateShareMailHref;
  }
  if ($("share-mail-owner-btn")) {
    $("share-mail-owner-btn").onclick = () => {
      if (mailInput) mailInput.value = b.email || "";
      updateShareMailHref();
    };
  }
  updateShareMailHref();

  openModal("share-modal");
}

// =========================================================================
// Free Multi-Provider AI Assistant
// =========================================================================
function getAiConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(AI_CFG_KEY) || "{}");
    return {
      provider: raw.provider || "auto",
      gemini: (raw.gemini || "").trim(),
      groq: (raw.groq || "").trim(),
      openrouter: (raw.openrouter || "").trim(),
      grok: (raw.grok || "").trim(),
      openai: (raw.openai || "").trim()
    };
  } catch {
    return { provider: "auto", gemini: "", groq: "", openrouter: "", grok: "", openai: "" };
  }
}

function saveAiConfigFromUi() {
  const cfg = {
    provider: $("ai-provider-select")?.value || "auto",
    gemini: ($("ai-key-gemini")?.value || "").replace(/\s+/g, ""),
    groq: ($("ai-key-groq")?.value || "").replace(/\s+/g, ""),
    openrouter: ($("ai-key-openrouter")?.value || "").replace(/\s+/g, ""),
    grok: ($("ai-key-grok")?.value || "").replace(/\s+/g, ""),
    openai: ($("ai-key-openai")?.value || "").replace(/\s+/g, "")
  };
  localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg));
  return cfg;
}

async function saveAiConfigToCloud(cfg, silent = false) {
  if (!db || !state.isAdmin) return false;
  const payload = {
    provider: String(cfg?.provider || "auto").slice(0, 40),
    gemini: String(cfg?.gemini || "").trim().slice(0, 300),
    groq: String(cfg?.groq || "").trim().slice(0, 300),
    openrouter: String(cfg?.openrouter || "").trim().slice(0, 300),
    grok: String(cfg?.grok || "").trim().slice(0, 300),
    openai: String(cfg?.openai || "").trim().slice(0, 300),
    updatedAt: new Date().toISOString()
  };
  await setDoc(doc(db, "adminSecrets", "aiConfig"), payload);
  localStorage.setItem(AI_CFG_KEY, JSON.stringify(payload));
  if (!silent) showToast("☁️ הגדרות ומפתחות ה-AI נשמרו בענן בהצלחה!", "success");
  return true;
}

function subscribeToAdminSecrets() {
  if (!db || !state.isAdmin) return;
  if (state.unsubAdminSecrets) state.unsubAdminSecrets();
  state.unsubAdminSecrets = onSnapshot(doc(db, "adminSecrets", "aiConfig"), (snap) => {
    if (!state.isAdmin) return;
    if (snap.exists()) {
      const d = snap.data() || {};
      const synced = {
        provider: d.provider || "auto",
        gemini: (d.gemini || "").trim(),
        groq: (d.groq || "").trim(),
        openrouter: (d.openrouter || "").trim(),
        grok: (d.grok || "").trim(),
        openai: (d.openai || "").trim()
      };
      localStorage.setItem(AI_CFG_KEY, JSON.stringify(synced));
      populateAiSettingsUi();
    }
  }, (err) => {
    console.warn("adminSecrets snapshot error:", err.message);
  });
}

function populateAiSettingsUi() {
  const cfg = getAiConfig();
  if ($("ai-provider-select")) $("ai-provider-select").value = cfg.provider;
  if ($("ai-key-gemini")) $("ai-key-gemini").value = cfg.gemini;
  if ($("ai-key-groq")) $("ai-key-groq").value = cfg.groq;
  if ($("ai-key-openrouter")) $("ai-key-openrouter").value = cfg.openrouter;
  if ($("ai-key-grok")) $("ai-key-grok").value = cfg.grok;
  if ($("ai-key-openai")) $("ai-key-openai").value = cfg.openai;
}

async function resolveImageToInlineData(src) {
  if (!src || src.endsWith(".svg")) return null;
  if (src.startsWith("data:image/")) {
    const [meta, b64] = src.split(",");
    const mimeMatch = meta.match(/data:(image\/[^;]+)/);
    return b64 ? { mimeType: mimeMatch ? mimeMatch[1] : "image/jpeg", data: b64 } : null;
  }
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith("image/") || blob.type.includes("svg")) return null;
    const dataUrl = await compressImageForFirestore(blob, 800, 320000);
    const b64 = dataUrl.split(",")[1];
    return b64 ? { mimeType: "image/jpeg", data: b64 } : null;
  } catch {
    return null;
  }
}

async function callGeminiProvider(key, systemPrompt, userPrompt, imageData = null) {
  const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
  let lastErr = "Gemini error";
  for (const model of models) {
    const parts = [{ text: `${systemPrompt}\n\n${userPrompt}` }];
    if (imageData) {
      parts.push({ inline_data: { mime_type: imageData.mimeType, data: imageData.data } });
    }
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts }] })
      }
    );
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      const txt = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
      if (txt) return { text: txt, engine: `Google Gemini (${model})` };
    }
    lastErr = json?.error?.message || `HTTP ${res.status}`;
  }
  throw new Error(lastErr);
}

async function callOpenAICompatible(endpoint, key, model, systemPrompt, userPrompt, extraHeaders = {}) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, ...extraHeaders },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.65
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `HTTP ${res.status}`);
  const txt = json?.choices?.[0]?.message?.content?.trim();
  if (!txt) throw new Error("Empty AI response");
  return txt;
}

async function callKeylessFreeAI(systemPrompt, userPrompt) {
  const res = await fetch("https://text.pollinations.ai/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      model: "openai",
      private: true
    })
  });
  if (!res.ok) throw new Error(`Free AI HTTP ${res.status}`);
  const txt = (await res.text()).trim();
  if (!txt || txt.startsWith("<!DOCTYPE")) throw new Error("תגובה לא תקינה מהמנוע החינמי");
  return { text: txt, engine: "מנוע חינמי ללא מפתח" };
}

async function runFreeAI(userPrompt, { imageSrc = null, expectJson = false } = {}) {
  const cfg = getAiConfig();
  const b = state.config.business || DEFAULT_SITE_CONFIG.business;
  const systemPrompt = [
    `אתה כותב תוכן ישראלי מנוסה שעוזר לבעל המקצוע "${b.brandFirst} ${b.brandLast}" (${b.brandKicker || "HADAD-360"} – ${b.subtitle}).`,
    `תחומי העיסוק: עבודות גבס, צבע ושפכטל, אינסטלציה, השבחת מבנים, אחזקת מבנים ועבודות חוץ (דקים, גדרות וריצוף).`,
    `כללי ברזל לסגנון הכתיבה:`,
    `1. כתוב בעברית טבעית, חמה ויומיומית — בדיוק כמו שאדם אמיתי, אמין ומקצועי מדבר ללקוחות בגובה העיניים. הימנע לחלוטין מניסוחים רובוטיים, שפה מליצית או קלישאות פרסומיות מוגזמות (כמו "חוויה בלתי נשכחת", "מהפכני", "הטוב ביותר בארץ").`,
    `2. המטרה היא למשוך לקוחות ולתת להם תחושת ביטחון, מקצועיות, ניקיון, שקיפות ואמינות — כך שירצו להרים טלפון או לשלוח הודעה.`,
    `3. אמינות מוחלטת בלי לשקר: אסור להמציא פרטים, שנות ניסיון, מיקומים, חומרים, מחירים או עובדות שלא נמסרו לך ולא נראים בתמונה. הסתמך אך ורק על המידע האמיתי שניתן.`,
    expectJson ? "החזר אובייקט JSON תקין בלבד ללא טקסט מסביב וללא סימני markdown." : "החזר אך ורק את הטקסט הסופי המוכן לאתר, ללא הקדמות, ללא הסברים וללא מרכאות מיותרות."
  ].join("\n");

  const imageData = imageSrc && cfg.gemini ? await resolveImageToInlineData(imageSrc) : null;

  const runners = {
    gemini: cfg.gemini ? () => callGeminiProvider(cfg.gemini, systemPrompt, userPrompt, imageData) : null,
    groq: cfg.groq ? async () => ({
      text: await callOpenAICompatible("https://api.groq.com/openai/v1/chat/completions", cfg.groq, "llama-3.3-70b-versatile", systemPrompt, userPrompt),
      engine: "Groq (Llama 3.3)"
    }) : null,
    openrouter: cfg.openrouter ? async () => ({
      text: await callOpenAICompatible("https://openrouter.ai/api/v1/chat/completions", cfg.openrouter, "openrouter/free", systemPrompt, userPrompt, { "HTTP-Referer": window.location.origin, "X-Title": "HADAD-360" }),
      engine: "OpenRouter (Free)"
    }) : null,
    grok: cfg.grok ? async () => ({
      text: await callOpenAICompatible("https://api.x.ai/v1/chat/completions", cfg.grok, "grok-3-mini", systemPrompt, userPrompt),
      engine: "xAI Grok"
    }) : null,
    openai: cfg.openai ? async () => ({
      text: await callOpenAICompatible("https://api.openai.com/v1/chat/completions", cfg.openai, "gpt-4o-mini", systemPrompt, userPrompt),
      engine: "ChatGPT (OpenAI)"
    }) : null,
    free: () => callKeylessFreeAI(systemPrompt, userPrompt)
  };

  const baseOrder = ["gemini", "groq", "openrouter", "grok", "openai", "free"];
  const order = cfg.provider !== "auto" && runners[cfg.provider]
    ? [cfg.provider, ...baseOrder.filter((p) => p !== cfg.provider)]
    : baseOrder;

  const errors = [];
  for (const name of order) {
    if (!runners[name]) continue;
    try {
      return await runners[name]();
    } catch (err) {
      errors.push(`${name}: ${err.message}`);
    }
  }
  throw new Error(`כל מנועי ה-AI נכשלו (${errors.join(" | ")}). מומלץ להזין מפתח חינמי של Google Gemini או Groq בלשונית ✨ עוזר AI.`);
}

function extractJsonObject(raw) {
  const cleaned = String(raw || "").replace(/```json|```/gi, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  return JSON.parse(match ? match[0] : cleaned);
}

// =========================================================================
// Firebase Cloud Sync & Auth
// =========================================================================
let firebaseStatus = "not-configured";
async function initFirebase() {
  if (!isFirebaseConfigured()) return;
  firebaseStatus = "loading";
  try {
    await loadFirebaseSdk();
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    try {
      db = initializeFirestore(app, {
        localCache: memoryLocalCache(),
        experimentalAutoDetectLongPolling: true
      });
    } catch {
      db = getFirestore(app);
    }

    firebaseStatus = "ready";
    getRedirectResult(auth).then((res) => {
      if (res?.user?.emailVerified && isAdminEmail(res.user.email)) {
        showToast("✅ התחברת בהצלחה כמנהל", "success");
      }
    }).catch((err) => {
      if (err?.code && err.code !== "auth/popup-closed-by-user") {
        showToast(`❌ שגיאת התחברות: ${err.message}`, "error");
      }
    });

    onSnapshot(doc(db, "siteConfig", "main"), { includeMetadataChanges: true }, (snap) => {
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) state.studioCloudReady = true;
      if (snap.exists()) {
        if (state.liveEditSession) return;
        state.config = mergeSiteConfig(snap.data());
        fastCache.set("config", state.config);
        renderAllPublicSections();
      }
      setCloudStatus("online", "מסונכרן לענן ✓");
    }, () => {
      setCloudStatus("offline", "עובד ממטמון מקומי");
    });

    onSnapshot(collection(db, "projects"), { includeMetadataChanges: true }, (snap) => {
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) state.studioProjectsReady = true;
      state.cloudProjects = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
      fastCache.set("cloudProjects", state.cloudProjects);
      rebuildMergedProjects();
    });

    onAuthStateChanged(auth, (user) => {
      state.user = user;
      state.isAdmin = Boolean(user?.emailVerified && isAdminEmail(user.email));
      updateAdminUiState();

      if (state.isAdmin) {
        closeModal("admin-login-modal");
        subscribeToLeads();
        subscribeToAdminSecrets();
      } else {
        if (state.unsubLeads) { state.unsubLeads(); state.unsubLeads = null; }
        if (state.unsubAdminSecrets) { state.unsubAdminSecrets(); state.unsubAdminSecrets = null; }
        state.leads = [];
        state.draftConfig = null;
        state.draftProjects = null;
        state.studioBaseConfig = null;
        state.studioBaseProjects = null;
        $("admin-layout-editor")?.replaceChildren();
        closeModal("admin-studio-modal");
        if ($("admin-leads-list")) $("admin-leads-list").replaceChildren();
        if ($("fb-doc-area")) $("fb-doc-area").value = "";
        for (const id of ["new-leads-badge", "tab-leads-count"]) if ($(id)) $(id).hidden = true;
        try { localStorage.removeItem(AI_CFG_KEY); } catch {}
        populateAiSettingsUi();
        if (user && !state.isAdmin) {
          const warn = $("admin-login-warning");
          if (warn) {
            warn.style.display = "block";
            warn.textContent = `לחשבון ${user.email} אין הרשאת ניהול באתר זה.`;
          }
          signOut(auth).catch(() => {});
        }
      }
    });
  } catch (err) {
    firebaseStatus = "unavailable";
    auth = null; db = null;
    setCloudStatus("offline", "חיבור הענן לא זמין");
    console.warn("Firebase unavailable:", err?.code || err?.name);
  }
}

function subscribeToLeads() {
  if (!db || !state.isAdmin) return;
  if (state.unsubLeads) state.unsubLeads();
  const leadsQ = query(collection(db, "leads"), orderBy("createdAt", "desc"));
  state.unsubLeads = onSnapshot(leadsQ, (snap) => {
    if (!state.isAdmin) return;
    state.leads = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const newCount = state.leads.filter((l) => l.status === "new").length;
    ["new-leads-badge", "tab-leads-count"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.textContent = String(newCount);
      el.hidden = newCount === 0;
    });
    if ($("admin-studio-modal")?.classList.contains("open")) renderAdminLeads();
  });
}

function updateAdminUiState() {
  const bar = $("admin-bar");
  if (bar) bar.hidden = !state.isAdmin;
  document.body.classList.toggle("admin-logged-in", state.isAdmin);
  if (!state.isAdmin && $("admin-user-label")) $("admin-user-label").textContent = ''; 
  if (!state.isAdmin && state.liveEditMode) setLiveEditMode(false);
  if (state.isAdmin && state.user && $("admin-user-label")) {
    $("admin-user-label").textContent = `מנהל מחובר: ${state.user.displayName || state.user.email}`;
  }
}

// =========================================================================
// מצב עריכה חי בדף — כפתור עיפרון ליד כל טקסט ותמונה עם תצוגה בזמן אמת
// =========================================================================
function setLiveEditMode(enabled) {
  const next = Boolean(enabled && state.isAdmin);
  const was = state.liveEditMode;
  state.liveEditMode = next;

  if (next && !was) {
    state.liveSessionSnapshot = {
      config: structuredClone(state.config),
      projects: structuredClone(state.projects),
      cloudProjects: structuredClone(state.cloudProjects)
    };
    state.liveSessionDirty = false;
    state.clickTextEditEnabled = true;
  } else if (!next) {
    state.liveSessionSnapshot = null;
    state.liveSessionDirty = false;
    closeCmsContextMenu();
  }

  document.body.classList.toggle("live-edit-mode", state.liveEditMode);
  document.body.classList.toggle("cms-text-edit-mode", state.liveEditMode && state.clickTextEditEnabled);
  if ($("floating-edit-dock")) $("floating-edit-dock").hidden = !state.liveEditMode;
  if ($("dock-click-text-btn")) $("dock-click-text-btn").classList.toggle("is-active", state.clickTextEditEnabled);

  const btn = $("toggle-live-edit-btn");
  if (btn) {
    btn.classList.toggle("is-active", state.liveEditMode);
    btn.textContent = state.liveEditMode ? "✅ שמור וצא מעריכה" : "🪄 מצב עריכה חי בדף";
  }
  if (state.liveEditMode) {
    renderAllPublicSections();
    const status = $("edit-dock-status");
    if (status?.dataset.hint) status.textContent = status.dataset.hint;
  } else {
    closeLiveEditDrawer(true);
    document.querySelectorAll(".live-edit-pencil").forEach((el) => el.remove());
    document.querySelectorAll("[data-live-editable]").forEach((el) => {
      el.removeAttribute("data-live-editable");
      el.classList.remove("live-editing-active");
    });
    clearVisualEditors();
    renderBusinessAndHero();
    restartHeroAutoplay();
  }
}

async function finishLiveEditAndSave() {
  if (!state.isAdmin || !state.liveEditMode) {
    setLiveEditMode(false);
    return;
  }
  const save = $("live-edit-save-btn");
  if (!$("live-edit-drawer")?.hidden && (save?.disabled || !(await save?.onclick?.()))) return;
  setLiveEditMode(false);
  showToast("✅ כל השינויים נשמרו בענן ויצאת ממצב עריכה!", "success");
}

async function discardLiveEditAndExit() {
  if (!state.isAdmin || !state.liveEditMode) {
    setLiveEditMode(false);
    return;
  }
  const snap = state.liveSessionSnapshot;
  const hasDiff = Boolean(snap) && (
    state.liveSessionDirty ||
    !$("live-edit-drawer")?.hidden ||
    JSON.stringify(state.config) !== JSON.stringify(snap.config) ||
    JSON.stringify(state.cloudProjects) !== JSON.stringify(snap.cloudProjects || [])
  );
  if (hasDiff && !confirm("לצאת מעריכה ולבטל את התצוגה המקדימה? שינויים שכבר פורסמו יישארו באתר.")) return;

  closeLiveEditDrawer(true);
  closeCmsContextMenu();
  // Live edits already acknowledged by Firebase stay published. Only the open drawer is a preview.
  renderAllPublicSections();
  setLiveEditMode(false);
  showToast("יצאת מעריכה. שינויים שכבר פורסמו נשארו באתר.");
}

function openDirectTextOverrideDrawer(el, title = "עריכת טקסט ישירה") {
  const key = el?.dataset?.cmsText;
  if (!key) return;
  const cms = ensureCms();
  const linked = (el.tagName === "LABEL" && el.htmlFor) ? $(el.htmlFor) : null;
  const hasPh = Boolean(linked && linked.dataset.cmsPlaceholderKey);

  const fields = [
    {
      label: "טקסט חדש (השאר ריק לאיפוס לברירת המחדל)",
      type: "textarea",
      rows: 2,
      get: () => cms.textOverrides?.[key] ?? el.dataset.cmsDefaultText ?? el.textContent.replace(/✏️/g, "").trim(),
      set: (v) => {
        const c = ensureCms();
        if (v.trim()) c.textOverrides[key] = v.trim();
        else delete c.textOverrides[key];
      }
    }
  ];
  if (hasPh) {
    const phKey = linked.dataset.cmsPlaceholderKey;
    fields.push({
      label: "טקסט רמז (Placeholder) בתוך השדה (ריק = ברירת מחדל)",
      type: "textarea",
      rows: 2,
      get: () => ensureCms().textOverrides?.[phKey] ?? linked.placeholder ?? "",
      set: (v) => {
        const c = ensureCms();
        if (v.trim()) c.textOverrides[phKey] = v.trim();
        else delete c.textOverrides[phKey];
      }
    });
  }
  openLiveEditDrawer({ el, title, type: "config", fields });
}

let activeInspectedEl = null;

function closeCmsContextMenu() {
  if ($("cms-ctx-backdrop")) $("cms-ctx-backdrop").hidden = true;
  if (activeInspectedEl) {
    activeInspectedEl.classList.remove("cms-inspected-target");
    activeInspectedEl = null;
  }
}

async function quickSaveConfigNow(msg = "✅ השינוי נשמר ופורסם!") {
  state.liveSessionDirty = true;
  renderAllPublicSections();
  if (db && state.isAdmin) {
    if (new Blob([JSON.stringify(state.config)]).size > 980000) {
      showToast("⚠️ הנתונים חורגים ממגבלת 1MB בענן — הקטן תמונות לפני שמירה.", "error");
      return;
    }
    try {
      await setDoc(doc(db, "siteConfig", "main"), state.config);
      setCloudStatus("online", "מסונכרן לענן ✓");
      showToast(msg, "success");
    } catch (err) {
      showToast(`❌ שגיאת שמירה בענן: ${err.message}`, "error");
    }
  }
}

function resolveLiveObjectMenu(rawEl) {
  if (!rawEl || rawEl.closest(".modal-backdrop, #cms-ctx-backdrop, #floating-edit-dock, #live-edit-drawer, #admin-bar, #toast-container, #scroll-dock, #lightbox")) {
    return null;
  }
  const cms = ensureCms();
  const triggerPencil = (el) => () => el?.querySelector(":scope > .live-edit-pencil")?.click();

  // 1. לוגו האתר
  const brand = rawEl.closest(".brand-logo");
  if (brand) {
    return {
      el: brand,
      title: "🏷️ לוגו ושם האתר",
      sub: `${state.config.business.brandKicker || "HADAD-360"} – ${state.config.business.brandFirst} ${state.config.business.brandLast}`,
      actions: [
        { icon: "📷", label: "החלף תמונת לוגו (מהמכשיר)", primary: true, run: () => $("cms-brand-icon-input")?.click() },
        { icon: "✏️", label: "ערוך שם, מותג ותת-כותרת", run: triggerPencil(brand) },
        { icon: "🎨", label: "ערוך צבעים ועיצוב האתר", run: () => { openAdminStudio(); switchAdminTab("panel-design"); } }
      ]
    };
  }

  // 1.5 כפתור וואטסאפ צף בפינה השמאלית התחתונה
  const floatingWa = rawEl.closest("#floating-wa");
  if (floatingWa) {
    return {
      el: floatingWa,
      title: "💬 אייקון וואטסאפ צף",
      sub: "מספר, הודעה מוכנה, צבע, אייקון והצגה/הסתרה",
      actions: [
        { icon: "✏️", label: "ערוך הגדרות, צבע ואייקון הוואטסאפ", primary: true, run: () => openFloatingWaLiveEdit(floatingWa) },
        {
          icon: "↩️", label: "החזר לעיצוב ואייקון וואטסאפ המקורי",
          run: () => {
            ensureCms().floatingWa = { bgColor: "#25D366", label: "שלח הודעה בוואטסאפ לאבי חדד", customIcon: "" };
            quickSaveConfigNow("↩️ כפתור הוואטסאפ הוחזר לברירת המחדל");
          }
        },
        { sep: true },
        {
          icon: "👁️", label: "הסתר אייקון וואטסאפ צף", danger: true,
          run: () => { ensureCms().visibility.showFloatingWa = false; quickSaveConfigNow("👁️ כפתור הוואטסאפ הצף הוסתר (ניתן להחזיר בסטודיו ← עיצוב)"); }
        }
      ]
    };
  }

  // 1.6 כפתורי טלפון ווואטסאפ בסרגל העליון
  const hdrPhone = rawEl.closest("#header-phone-btn");
  if (hdrPhone) {
    return {
      el: hdrPhone,
      title: "📞 כפתור חיוג בסרגל העליון",
      sub: state.config.business.phoneDisplay || "",
      actions: [{ icon: "✏️", label: "ערוך טקסט ומספר טלפון", primary: true, run: triggerPencil(hdrPhone) }]
    };
  }
  const hdrWa = rawEl.closest("#header-wa-btn");
  if (hdrWa) {
    return {
      el: hdrWa,
      title: "💬 כפתור וואטסאפ בסרגל העליון",
      sub: state.config.business.whatsappNumber || "",
      actions: [{ icon: "✏️", label: "ערוך כיתוב, מספר והודעה מוכנה", primary: true, run: triggerPencil(hdrWa) }]
    };
  }

  // 2. פריט בתפריט הניווט או כל התפריט העליון
  const navLink = rawEl.closest(".main-nav a[href^='#'], .footer-links a[href^='#']");
  if (navLink) {
    const secKey = navLink.getAttribute("href").slice(1);
    const cur = cms.navLinks?.[secKey] || { label: navLink.textContent.trim(), visible: true };
    return {
      el: navLink,
      title: `🧭 קישור תפריט: ${cur.label}`,
      sub: "עריכת שם, הסתרה או עריכת כל התפריט",
      actions: [
        {
          icon: "✏️", label: "ערוך שם הקישור בתפריט", primary: true,
          run: () => openLiveEditDrawer({
            el: navLink, title: `עריכת קישור: ${cur.label}`, type: "config",
            fields: [{ label: "שם בתפריט", get: () => ensureCms().navLinks[secKey].label, set: (v) => ensureCms().navLinks[secKey].label = v }]
          })
        },
        { icon: "🧭", label: "ערוך את כל התפריט העליון בבת אחת", run: () => openTopNavLiveEdit($("main-nav")) },
        {
          icon: "👁️", label: "הסתר קישור זה מהתפריט", danger: true,
          run: () => { ensureCms().navLinks[secKey].visible = false; quickSaveConfigNow("👁️ הקישור הוסתר מהתפריט (ניתן להחזיר בלשונית עיצוב)"); }
        }
      ]
    };
  }
  const mainNav = rawEl.closest("#main-nav");
  if (mainNav) {
    return {
      el: mainNav,
      title: "🧭 תפריט הניווט העליון",
      sub: "שמות והצגה/הסתרה של כל הקישורים",
      actions: [{ icon: "✏️", label: "ערוך את כל פריטי התפריט", primary: true, run: () => openTopNavLiveEdit(mainNav) }]
    };
  }

  // 3. פס הודעה עליון / HTML מותאם
  const ann = rawEl.closest("#site-announcement-bar");
  if (ann) {
    return {
      el: ann, title: "📢 פס הודעה עליון", sub: "הודעה לכל מבקרי האתר",
      actions: [
        { icon: "✏️", label: "ערוך נוסח וצבע הודעה", primary: true, run: () => { openAdminStudio(); switchAdminTab("panel-design"); } },
        { icon: "👁️", label: "הסתר פס הודעה", danger: true, run: () => { ensureCms().announcement.enabled = false; quickSaveConfigNow("פס ההודעה הוסתר"); } }
      ]
    };
  }
  const cHtml = rawEl.closest("#cms-custom-html-top, #cms-custom-html-bottom");
  if (cHtml) {
    return {
      el: cHtml, title: "⚡ קוד HTML מותאם (Firebase)", sub: "נשמר ורץ ישירות מהענן",
      actions: [{ icon: "🔥", label: "ערוך HTML / JS בלשונית Firebase", primary: true, run: () => { openAdminStudio(); switchAdminTab("panel-firebase"); } }]
    };
  }

  // 4. רשימות כרטיסים (סטטיסטיקות, שירותים, עבודות, שלבים, יתרונות, המלצות, שאלות)
  const makeArrayMenu = (card, arr, idx, label, icon, addFactory, visKey = null) => {
    const move = (dir) => {
      const t = idx + dir;
      if (t < 0 || t >= arr.length) return;
      [arr[idx], arr[t]] = [arr[t], arr[idx]];
      quickSaveConfigNow("✅ הסדר עודכן ונשמר!");
    };
    return {
      el: card,
      title: `${icon} ${label} #${idx + 1}`,
      sub: (arr[idx]?.title || arr[idx]?.value || arr[idx]?.name || arr[idx]?.question || "").trim(),
      actions: [
        { icon: "✏️", label: `ערוך ${label} בזמן אמת`, primary: true, run: triggerPencil(card) },
        { icon: "↑", label: "הזז קדימה", run: () => move(-1) },
        { icon: "↓", label: "הזז אחורה", run: () => move(1) },
        { icon: "📑", label: `שכפל ${label}`, run: () => { const c = structuredClone(arr[idx]); if (c.id) c.id = `item-${Date.now()}`; arr.splice(idx + 1, 0, c); quickSaveConfigNow("📑 שוכפל ונשמר!"); } },
        { sep: true },
        { icon: "➕", label: `הוסף ${label} חדש`, run: () => { arr.push(addFactory()); quickSaveConfigNow(`➕ נוסף ${label} חדש!`); } },
        { icon: "🗑️", label: `מחק ${label}`, danger: true, run: () => { if (!confirm(`למחוק את ${label} #${idx + 1}?`)) return; arr.splice(idx, 1); quickSaveConfigNow("🗑️ נמחק ונשמר!"); } },
        ...(visKey ? [{ icon: "👁️", label: "הסתר סקציה זו לגמרי", danger: true, run: () => { ensureCms().visibility[visKey] = false; quickSaveConfigNow("👁️ הסקציה הוסתרה (ניתן להחזיר בלשונית עיצוב)"); } }] : [])
      ]
    };
  };

  const statCard = rawEl.closest("#stats-grid .stat-item");
  if (statCard) {
    const i = Number(statCard.dataset.configIndex);
    if (i >= 0) return makeArrayMenu(statCard, state.config.stats, i, "נתון אמון", "📊", () => ({ value: "נתון חדש", label: "תיאור קצר" }), "showStats");
  }
  const srvCard = rawEl.closest("#services-grid .service-card");
  if (srvCard) {
    const i = Array.from(document.querySelectorAll("#services-grid .service-card")).indexOf(srvCard);
    if (i >= 0) {
      const m = makeArrayMenu(srvCard, state.config.services, i, "שירות", "🔧", () => ({ id: `srv-${Date.now()}`, icon: "wrench", title: "שירות חדש", description: "תיאור השירות..." }), "showServices");
      m.actions.splice(1, 0, {
        icon: "🔗", label: "ערוך טקסט קישור ('בקשו הצעת מחיר')",
        run: () => openLiveEditDrawer({
          el: srvCard, title: "עריכת טקסט קישור בשירותים", type: "config",
          fields: [{ label: "טקסט הקישור", get: () => ensureCms().serviceLinkText, set: (v) => ensureCms().serviceLinkText = v }]
        })
      });
      return m;
    }
  }
  const filterBtn = rawEl.closest("#project-filters .filter-btn");
  if (filterBtn) {
    const catKey = filterBtn.dataset.cat;
    if (catKey === "__ALL__") {
      return {
        el: filterBtn,
        title: `🏷️ כפתור סינון: ${ensureCms().allCategoryLabel || "הכל"}`,
        sub: "כפתור הצגת כל העבודות בגלריה",
        actions: [
          { icon: "✏️", label: "ערוך כיתוב כפתור זה", primary: true, run: () => openAllCategoryLiveEdit(filterBtn) },
          { icon: "🏷️", label: "ערוך את כל הקטגוריות בבת אחת", run: () => openAllCategoriesManagerLiveEdit($("project-filters")) },
          { sep: true },
          { icon: "👁️", label: "הסתר סרגל סינון קטגוריות", danger: true, run: () => { ensureCms().visibility.showProjectFilters = false; quickSaveConfigNow("👁️ סרגל הסינון הוסתר (ניתן להחזיר בסטודיו ← עיצוב)"); } }
        ]
      };
    }
    return {
      el: filterBtn,
      title: `🏷️ קטגוריה: ${catKey}`,
      sub: "שינוי השם מעדכן אוטומטית את כל העבודות בקטגוריה זו",
      actions: [
        { icon: "✏️", label: `שנה שם קטגוריה "${catKey}"`, primary: true, run: () => openCategoryLiveEdit(filterBtn, catKey) },
        { icon: "→", label: "הזז ימינה", run: () => moveProjectCategory(catKey, -1) },
        { icon: "←", label: "הזז שמאלה", run: () => moveProjectCategory(catKey, 1) },
        { sep: true },
        { icon: "🏷️", label: "ערוך את כל הקטגוריות בבת אחת", run: () => openAllCategoriesManagerLiveEdit($("project-filters")) },
        { icon: "👁️", label: "הסתר סרגל סינון קטגוריות", danger: true, run: () => { ensureCms().visibility.showProjectFilters = false; quickSaveConfigNow("👁️ סרגל הסינון הוסתר (ניתן להחזיר בסטודיו ← עיצוב)"); } }
      ]
    };
  }

  const projCard = rawEl.closest("#projects-grid .project-card");
  if (projCard) {
    const pid = projCard.dataset.projectId;
    const proj = state.projects.find((p) => String(p.id) === String(pid));
    if (proj) {
      return {
        el: projCard,
        title: `🖼️ עבודה: ${proj.title || "ללא כותרת"}`,
        sub: proj.category || "תיק עבודות",
        actions: [
          { icon: "✏️", label: "ערוך עבודה, תמונה ותיאור AI", primary: true, run: () => openProjectLiveEdit(projCard, proj) },
          { icon: "➕", label: "הוסף עבודה חדשה לגלריה", run: () => { openAdminStudio(); switchAdminTab("panel-projects"); $("admin-add-project-btn")?.click(); } },
          { icon: "⚙️", label: "נהל את כל תמונות העבודה בסטודיו", run: () => { openAdminStudio(); switchAdminTab("panel-projects"); } },
          { sep: true },
          {
            icon: "🗑️", label: "מחק עבודה מהאתר", danger: true,
            run: async () => {
              if (!confirm(`למחוק את העבודה "${proj.title}"?`)) return;
              state.liveSessionDirty = true;
              if (String(proj.id).startsWith("auto-img-")) {
                await setDoc(doc(db, "projects", String(proj.id)), { title: "[הוסתר]", category: "", location: "", description: "", image: "", images: [], order: 9999, hidden: true });
              } else {
                await deleteDoc(doc(db, "projects", String(proj.id)));
              }
              showToast("🗑️ העבודה הוסרה מהאתר", "success");
            }
          }
        ]
      };
    }
  }
  const procCard = rawEl.closest("#process-grid .process-card");
  if (procCard) {
    const i = Array.from(document.querySelectorAll("#process-grid .process-card")).indexOf(procCard);
    if (i >= 0) return makeArrayMenu(procCard, state.config.process, i, "שלב עבודה", "📋", () => ({ step: String(state.config.process.length + 1).padStart(2, "0"), title: "שלב חדש", description: "" }), "showProcess");
  }
  const whyCard = rawEl.closest("#why-grid .why-card");
  if (whyCard) {
    const i = Array.from(document.querySelectorAll("#why-grid .why-card")).indexOf(whyCard);
    if (i >= 0) return makeArrayMenu(whyCard, state.config.whyUs, i, "יתרון", "💎", () => ({ title: "יתרון חדש", description: "" }), "showWhyUs");
  }
  const testCard = rawEl.closest("#testimonials-grid .testimonial-card");
  if (testCard) {
    const i = Number(testCard.dataset.configIndex);
    if (i >= 0) return makeArrayMenu(testCard, state.config.testimonials, i, "המלצת לקוח", "⭐", () => ({ name: "שם הלקוח", location: "", project: "", quote: "" }), "showTestimonials");
  }
  const faqCard = rawEl.closest("#faq-list .faq-item");
  if (faqCard) {
    const i = Number(faqCard.dataset.configIndex);
    if (i >= 0) return makeArrayMenu(faqCard, state.config.faqs, i, "שאלה נפוצה", "❓", () => ({ question: "שאלה חדשה?", answer: "" }), "showFaq");
  }

  // 5. כותרת סקציה + הסתרת סקציה שלמה
  const secHdr = rawEl.closest(".section-header");
  if (secHdr) {
    const sec = secHdr.closest("section");
    const visMap = { services: "showServices", projects: "showProjects", process: "showProcess", testimonials: "showTestimonials", faq: "showFaq", contact: "showContact" };
    const visKey = sec?.id ? visMap[sec.id] : (sec?.querySelector("#why-grid") ? "showWhyUs" : null);
    return {
      el: secHdr,
      title: `📝 כותרת סקציה`,
      sub: secHdr.querySelector("h2")?.textContent?.trim() || "",
      actions: [
        { icon: "✏️", label: "ערוך כותרת ותיאור הסקציה", primary: true, run: triggerPencil(secHdr) },
        ...(visKey ? [{ icon: "👁️", label: "הסתר סקציה זו מהאתר", danger: true, run: () => { ensureCms().visibility[visKey] = false; quickSaveConfigNow("👁️ הסקציה הוסתרה (ניתן להחזיר בלשונית עיצוב)"); } }] : [])
      ]
    };
  }

  // 6. כל אלמנט עם עיפרון עריכה חי
  const liveEl = rawEl.closest("[data-live-editable]");
  if (liveEl) {
    const pen = liveEl.querySelector(":scope > .live-edit-pencil");
    return {
      el: liveEl,
      title: "✏️ אובייקט ניתן לעריכה",
      sub: (pen?.title || "").replace(/^ערוך:\s*/, ""),
      actions: [
        { icon: "✏️", label: pen?.title || "ערוך אלמנט זה", primary: true, run: () => pen?.click() },
        { icon: "⚙️", label: "פתח ניהול אתר מלא", run: () => openAdminStudio() }
      ]
    };
  }

  // 7. כל טקסט חופשי סרוק ([data-cms-text])
  const txtEl = rawEl.closest("[data-cms-text]");
  if (txtEl) {
    return {
      el: txtEl,
      title: "🎯 טקסט / תווית / כפתור",
      sub: txtEl.textContent.trim(),
      actions: [
        { icon: "✏️", label: "ערוך טקסט זה", primary: true, run: () => openDirectTextOverrideDrawer(txtEl) },
        { icon: "⚙️", label: "פתח ניהול אתר מלא", run: () => openAdminStudio() }
      ]
    };
  }

  return {
    el: null,
    title: "🛠️ ניהול HADAD-360",
    sub: "שליטה מלאה בכל חלקי האתר",
    actions: [
      { icon: "🎨", label: "עיצוב, לוגו, צבעים ו-CSS חי", primary: true, run: () => { openAdminStudio(); switchAdminTab("panel-design"); } },
      { icon: "🔥", label: "עורך Firebase וקוד חי", run: () => { openAdminStudio(); switchAdminTab("panel-firebase"); } },
      { icon: "⚙️", label: "פתח מערכת ניהול מלאה", run: () => openAdminStudio() }
    ]
  };
}

function openCmsContextMenu(targetEl, clientX, clientY) {
  if (!state.isAdmin || !state.liveEditMode) return;
  const hit = visualTarget(targetEl);
  const registered = hit && visualEditors.get(hit);
  const resolved = registered ? {el: hit, title: registered.label, sub: "", actions: [
    {icon: "✏️", label: "ערוך אובייקט זה", primary: true, run: registered.edit},
    {icon: "⚙️", label: "ניהול מלא", run: () => openAdminStudio()}
  ]} : resolveLiveObjectMenu(targetEl);
  if (!resolved || !resolved.actions?.length) return;

  const exactTxt = targetEl?.closest?.("[data-cms-text]");
  if (exactTxt && exactTxt !== resolved.el) {
    const rawTxt = exactTxt.textContent.trim();
    const copy = resolved.actions.map((a) => ({ ...a, primary: false }));
    copy.unshift(
      { icon: "✏️", label: `ערוך טקסט זה: "${rawTxt}"`, primary: true, run: () => openDirectTextOverrideDrawer(exactTxt) },
      { sep: true }
    );
    resolved.actions = copy;
    resolved.el = exactTxt;
  }

  closeCmsContextMenu();
  const backdrop = $("cms-ctx-backdrop");
  const menu = $("cms-ctx-menu");
  const list = $("cms-ctx-actions");
  if (!backdrop || !menu || !list) return;

  if (resolved.el) {
    activeInspectedEl = resolved.el;
    activeInspectedEl.classList.add("cms-inspected-target");
  }
  $("cms-ctx-title").textContent = resolved.title;
  $("cms-ctx-sub").textContent = resolved.sub || "";
  list.innerHTML = "";

  resolved.actions.forEach((act) => {
    if (act.sep) {
      const sep = document.createElement("div");
      sep.className = "cms-ctx-sep";
      list.appendChild(sep);
      return;
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `cms-ctx-btn ${act.primary ? "is-primary" : ""} ${act.danger ? "is-danger" : ""}`;
    btn.innerHTML = `<span style="font-size:1.05rem;width:22px;text-align:center;">${escapeHtml(act.icon || "•")}</span><span>${escapeHtml(act.label)}</span>`;
    btn.onclick = () => { closeCmsContextMenu(); act.run?.(); };
    list.appendChild(btn);
  });

  backdrop.hidden = false;
  list.querySelector("button")?.focus({ preventScroll: true });
  if (window.innerWidth > 768) {
    const mw = menu.offsetWidth || 310;
    const mh = menu.offsetHeight || 260;
    menu.style.left = `${Math.max(12, Math.min(window.innerWidth - mw - 12, clientX))}px`;
    menu.style.top = `${Math.max(12, Math.min(window.innerHeight - mh - 12, clientY))}px`;
    menu.style.right = "auto";
    menu.style.bottom = "auto";
  }
}

function initUniversalObjectEditor() {
  const backdrop = $("cms-ctx-backdrop");
  const ring = $("cms-hold-ring");
  if (!backdrop) return;

  $("cms-ctx-close-btn")?.addEventListener("click", closeCmsContextMenu);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeCmsContextMenu(); });

  let holdTimer = null, ringTimer = null, startX = 0, startY = 0, swallowClickUntil = 0;
  const cancelHold = () => {
    clearTimeout(holdTimer); clearTimeout(ringTimer);
    holdTimer = null; ringTimer = null;
    if (ring) ring.hidden = true;
  };

  document.addEventListener("pointerdown", (e) => {
    if (!state.liveEditMode) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target.closest(".modal-backdrop, #cms-ctx-backdrop, #floating-edit-dock, #live-edit-drawer, #admin-bar, #toast-container, .live-edit-pencil")) return;
    if (!visualTarget(e.target) && !e.target.closest("[data-live-editable], [data-cms-text]")) return;

    cancelHold();
    startX = e.clientX; startY = e.clientY;
    const pressed = e.target;
    ringTimer = setTimeout(() => {
      if (!ring) return;
      ring.style.left = `${startX}px`; ring.style.top = `${startY}px`; ring.hidden = false;
    }, 120);
    holdTimer = setTimeout(() => {
      cancelHold();
      swallowClickUntil = Date.now() + 450;
      navigator.vibrate?.(22);
      openCmsContextMenu(pressed, startX, startY);
    }, 450);
  }, { passive: true });

  document.addEventListener("pointermove", (e) => {
    if ((holdTimer || ringTimer) && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancelHold();
  }, { passive: true });
  document.addEventListener("pointerup", cancelHold, { passive: true });
  document.addEventListener("pointercancel", cancelHold, { passive: true });
  window.addEventListener("scroll", cancelHold, { passive: true });

  document.addEventListener("click", (e) => {
    if (Date.now() < swallowClickUntil && !e.target.closest("#cms-ctx-backdrop")) {
      e.preventDefault(); e.stopPropagation();
      return;
    }
    if (!state.liveEditMode) return;
    if (e.target.closest(".modal-backdrop:not(#share-modal), #cms-ctx-backdrop, #floating-edit-dock, #live-edit-drawer, #admin-bar, .live-edit-pencil")) return;
    const hit = visualTarget(e.target);
    const item = hit && visualEditors.get(hit);
    if (item && !item.inspectOnly && state.clickTextEditEnabled) {
      e.preventDefault(); e.stopPropagation(); item.edit(); return;
    }
    if (item?.inspectOnly || e.target.closest(".filter-btn, .hero-slide-nav, .hero-dot, .faq-question")) return;
    const pencil = state.clickTextEditEnabled && hit?.querySelector(':scope > .live-edit-pencil');
    if (pencil) { e.preventDefault(); e.stopPropagation(); pencil.click(); return; }

    // עריכה ישירה בלחיצה על כל טקסט מסומן
    const txtTarget = state.clickTextEditEnabled ? e.target.closest("[data-cms-text]") : null;
    if (txtTarget) {
      e.preventDefault(); e.stopPropagation();
      openDirectTextOverrideDrawer(txtTarget);
      return;
    }
    // מונע פתיחה מקרית של טלפון/מייל/וואטסאפ בזמן עריכה, אך מאפשר גלילה לקישורי עוגן פנימיים (#)
    const anchor = e.target.closest("a[href]");
    if (anchor) {
      const href = anchor.getAttribute("href") || "";
      if (!href.startsWith("#")) e.preventDefault();
    }
  }, true);

  document.addEventListener("contextmenu", (e) => {
    if (!state.liveEditMode) return;
    if (e.target.closest("#share-modal")) {
      const editor = visualEditors.get(visualTarget(e.target));
      if (editor) { e.preventDefault(); editor.edit(); }
      return;
    }
    if (e.target.closest(".modal-backdrop, #cms-ctx-backdrop, #floating-edit-dock, #live-edit-drawer, #admin-bar, .live-edit-pencil")) return;
    if (!visualTarget(e.target) && !e.target.closest("[data-live-editable], [data-cms-text]")) return;
    e.preventDefault();
    cancelHold();
    openCmsContextMenu(e.target, e.clientX, e.clientY);
  });
  document.addEventListener("keydown", e => {
    if (!state.isAdmin || !state.liveEditMode) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-visual-tab]')) {
      e.preventDefault(); visualEditors.get(e.target)?.edit(); return;
    }
    if (!(e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))) return;
    const hit = visualTarget(e.target);
    if (!hit) return;
    e.preventDefault();
    if (hit.closest('#share-modal')) { visualEditors.get(hit)?.edit(); return; }
    const box = hit.getBoundingClientRect();
    openCmsContextMenu(hit, box.left, box.bottom);
  });
}

function attachLivePencil(el, label, onClick) {
  if (!el) return;
  el.setAttribute("data-live-editable", "1");
  el.querySelector(":scope > .live-edit-pencil")?.remove();
  const pen = document.createElement("span");
  pen.className = "live-edit-pencil";
  pen.setAttribute("role", "button");
  pen.setAttribute("tabindex", "0");
  pen.title = `ערוך: ${label}`;
  pen.setAttribute("aria-label", `ערוך ${label}`);
  pen.textContent = "✏️";
  const trigger = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick(el);
  };
  pen.addEventListener("click", trigger);
  pen.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") trigger(e); });
  el.appendChild(pen);
}

function ensureConfigReady() {
  state.config.business = { ...DEFAULT_SITE_CONFIG.business, ...(state.config.business || {}) };
  state.config.hero = { ...DEFAULT_SITE_CONFIG.hero, ...(state.config.hero || {}) };
  state.config.sections = { ...DEFAULT_SECTIONS, ...(state.config.sections || {}) };
}

function mountLiveEditPencils() {
  if (!state.liveEditMode || !state.isAdmin) return;
  ensureConfigReady();

  // 1. לוגו וכותרת האתר
  attachLivePencil(document.querySelector(".brand-logo"), "לוגו ושם האתר", (el) => openLiveEditDrawer({
    el, title: "עריכת לוגו ושם האתר", type: "config",
    fields: [
      { label: "שם עליון (HADAD-360)", dir: "ltr", get: () => state.config.business.brandKicker || "HADAD-360", set: (v) => state.config.business.brandKicker = v },
      { label: "שם פרטי", get: () => state.config.business.brandFirst, set: (v) => state.config.business.brandFirst = v },
      { label: "שם משפחה (זהב)", get: () => state.config.business.brandLast, set: (v) => state.config.business.brandLast = v },
      { label: "תת-כותרת", get: () => state.config.business.subtitle, set: (v) => state.config.business.subtitle = v }
    ]
  }));

  // 1.2 תפריט הניווט העליון + כפתורי הסרגל העליון + אייקון וואטסאפ צף
  attachLivePencil($("main-nav"), "תפריט ניווט עליון", (el) => openTopNavLiveEdit(el));
  attachLivePencil($("header-phone-btn"), "כפתור חיוג עליון", (el) => openLiveEditDrawer({
    el, title: "עריכת כפתור חיוג בסרגל העליון", type: "config",
    fields: [
      {
        label: "מילה לפני המספר (לדוגמה: חייגו)",
        get: () => ensureCms().textOverrides?.hdrPhoneLabel ?? "חייגו",
        set: (v) => { const c = ensureCms(); if (v.trim()) c.textOverrides.hdrPhoneLabel = v.trim(); else delete c.textOverrides.hdrPhoneLabel; }
      },
      {
        label: "מספר טלפון", dir: "ltr",
        get: () => state.config.business.phoneDisplay,
        set: (v) => { state.config.business.phoneDisplay = v; state.config.business.phoneClean = v.replace(/\D/g, ""); }
      }
    ]
  }));
  attachLivePencil($("header-wa-btn"), "כפתור וואטסאפ עליון", (el) => openLiveEditDrawer({
    el, title: "עריכת כפתור וואטסאפ בסרגל העליון", type: "config",
    fields: [
      {
        label: "כיתוב הכפתור",
        get: () => ensureCms().textOverrides?.hdrWaText ?? "וואטסאפ",
        set: (v) => { const c = ensureCms(); if (v.trim()) c.textOverrides.hdrWaText = v.trim(); else delete c.textOverrides.hdrWaText; }
      },
      {
        label: "מספר וואטסאפ (972 בלי +)", dir: "ltr",
        get: () => state.config.business.whatsappNumber,
        set: (v) => state.config.business.whatsappNumber = v.replace(/\D/g, "")
      },
      {
        label: "הודעה מוכנה שנפתחת ללקוח", type: "textarea", rows: 2,
        get: () => state.config.business.whatsappDefaultMsg || "",
        set: (v) => state.config.business.whatsappDefaultMsg = v
      }
    ]
  }));
  attachLivePencil($("floating-wa"), "אייקון וואטסאפ צף", (el) => openFloatingWaLiveEdit(el));

  // 2. אזור פתיחה עליון (Hero)
  attachLivePencil($("hero-badge"), "תגית עליונה", (el) => openLiveEditDrawer({
    el, title: "עריכת תגית עליונה", type: "config",
    fields: [{ label: "טקסט התגית", get: () => state.config.hero.badge, set: (v) => state.config.hero.badge = v }]
  }));
  attachLivePencil($("hero-headline"), "כותרת ראשית", (el) => openLiveEditDrawer({
    el, title: "עריכת כותרת ראשית", type: "config",
    fields: [{ label: "כותרת ראשית", type: "textarea", rows: 2, get: () => state.config.hero.headline, set: (v) => state.config.hero.headline = v }],
    aiPrompt: () => `כתוב כותרת פתיחה טבעית, חדה ואמינה (עד 10 מילים) לראש האתר של אבי חדד שיפוצים שמושכת לקוחות בלי הגזמות. טיוטה נוכחית: "${state.config.hero.headline}"`,
    aiTargetIdx: 0
  }));
  attachLivePencil($("hero-description"), "תיאור פתיחה", (el) => openLiveEditDrawer({
    el, title: "עריכת תיאור פתיחה", type: "config",
    fields: [{ label: "תיאור", type: "textarea", rows: 3, get: () => state.config.hero.description, set: (v) => state.config.hero.description = v }],
    aiPrompt: () => `כתוב תיאור פתיחה טבעי ואמין בעברית (2 משפטים קצרים) לאתר של אבי חדד שיפוצים שמושך לקוחות בלי לשקר או להגזים. טיוטה נוכחית: "${state.config.hero.description}"`,
    aiTargetIdx: 0
  }));
  attachLivePencil(document.querySelector(".hero-promise"), "שורת הבטחה", (el) => openLiveEditDrawer({
    el, title: "עריכת שורת הבטחה", type: "config",
    fields: [{ label: "שורת הבטחה", get: () => state.config.business.promise, set: (v) => state.config.business.promise = v }]
  }));
  attachLivePencil($("hero-wa-cta"), "כפתור וואטסאפ ראשי", (el) => openLiveEditDrawer({
    el, title: "עריכת כפתור ראשי", type: "config",
    fields: [
      { label: "טקסט הכפתור", get: () => state.config.hero.primaryCta, set: (v) => state.config.hero.primaryCta = v },
      { label: "הודעת וואטסאפ מוכנה ללקוח", get: () => state.config.business.whatsappDefaultMsg || "", set: (v) => state.config.business.whatsappDefaultMsg = v }
    ]
  }));
  attachLivePencil($("hero-secondary-cta"), "כפתור משני", (el) => openLiveEditDrawer({
    el, title: "עריכת כפתור משני", type: "config",
    fields: [{ label: "טקסט הכפתור", get: () => state.config.hero.secondaryCta, set: (v) => state.config.hero.secondaryCta = v }]
  }));
  attachLivePencil($("hero-phone-link"), "שורת חיוג", (el) => openLiveEditDrawer({
    el, title: "עריכת שורת חיוג וטלפון", type: "config",
    fields: [
      { label: "טקסט לפני המספר", get: () => state.config.hero.phonePrompt || "מעדיפים לדבר ישירות? חייגו לאבי:", set: (v) => state.config.hero.phonePrompt = v },
      { label: "טלפון לתצוגה", dir: "ltr", get: () => state.config.business.phoneDisplay, set: (v) => { state.config.business.phoneDisplay = v; state.config.business.phoneClean = v.replace(/\D/g, ""); } }
    ]
  }));

  // 3. תמונת המצגת הראשית (עורך את העבודה שמוצגת כרגע על המסך!)
  attachLivePencil($("hero-showcase"), "תמונה ופרטי עבודה במצגת", (el) => {
    const slide = state.heroSlides[state.heroSlideIndex];
    const proj = slide?.projectId ? state.projects.find((p) => String(p.id) === String(slide.projectId)) : null;
    if (proj) {
      openProjectLiveEdit(el, proj);
    } else {
      openLiveEditDrawer({
        el, title: "עריכת תמונה ראשית", type: "config",
        fields: [
          { label: "תמונה", type: "image", get: () => state.config.hero.featuredImage, set: (v) => state.config.hero.featuredImage = v },
          { label: "כיתוב על התמונה", get: () => state.config.hero.featuredCaption, set: (v) => state.config.hero.featuredCaption = v },
          { label: "מהירות החלפה (בשניות)", dir: "ltr", get: () => state.config.hero.slideInterval ?? 4.5, set: (v) => state.config.hero.slideInterval = Number(v) || 4.5 }
        ]
      });
    }
  });

  // 4. קוביות אמון (Stats)
  document.querySelectorAll("#stats-grid .stat-item").forEach((card) => {
    const i = Number(card.dataset.configIndex);
    if (!state.config.stats?.[i]) return;
    attachLivePencil(card, `נתון #${i + 1}`, (el) => openLiveEditDrawer({
      el, title: `עריכת נתון #${i + 1}`, type: "config",
      fields: [
        { label: "ערך מובלט", get: () => state.config.stats[i].value, set: (v) => state.config.stats[i].value = v },
        { label: "תיאור מתחת", get: () => state.config.stats[i].label, set: (v) => state.config.stats[i].label = v }
      ]
    }));
  });

  // 5. כותרות כל הסקציות
  const secDefs = [
    ["#services .section-header", "servicesEyebrow", "servicesTitle", "servicesDesc", "כותרת שירותים"],
    ["#projects .section-header", "projectsEyebrow", "projectsTitle", "projectsDesc", "כותרת עבודות"],
    ["#process .section-header", "processEyebrow", "processTitle", "processDesc", "כותרת תהליך עבודה"],
    ["#testimonials .section-header", "testimonialsEyebrow", "testimonialsTitle", "testimonialsDesc", "כותרת המלצות"],
    ["#faq .section-header", "faqEyebrow", "faqTitle", "faqDesc", "כותרת שאלות נפוצות"],
    ["#contact .section-header", "contactEyebrow", "contactTitle", "contactDesc", "כותרת יצירת קשר"]
  ];
  secDefs.forEach(([sel, eyK, tiK, deK, lbl]) => {
    attachLivePencil(document.querySelector(sel), lbl, (el) => openLiveEditDrawer({
      el, title: `עריכת ${lbl}`, type: "config",
      fields: [
        { label: "תגית עליונה", get: () => state.config.sections[eyK], set: (v) => state.config.sections[eyK] = v },
        { label: "כותרת", get: () => state.config.sections[tiK], set: (v) => state.config.sections[tiK] = v },
        { label: "תיאור", type: "textarea", rows: 2, get: () => state.config.sections[deK], set: (v) => state.config.sections[deK] = v }
      ]
    }));
  });
  const whyHdr = $("why-slogan")?.closest(".section-header");
  attachLivePencil(whyHdr, "כותרת יתרונות", (el) => openLiveEditDrawer({
    el, title: "עריכת כותרת יתרונות", type: "config",
    fields: [
      { label: "תגית עליונה", get: () => state.config.sections.whyEyebrow, set: (v) => state.config.sections.whyEyebrow = v },
      { label: "כותרת", get: () => state.config.sections.whyTitle, set: (v) => state.config.sections.whyTitle = v },
      { label: "סלוגן / תת-כותרת", get: () => state.config.sections.whyDesc || state.config.business.slogan, set: (v) => { state.config.sections.whyDesc = v; state.config.business.slogan = v; } }
    ]
  }));

  // 6. כרטיסי שירותים
  document.querySelectorAll("#services-grid .service-card").forEach((card, i) => {
    if (!state.config.services?.[i]) return;
    attachLivePencil(card, `שירות: ${state.config.services[i].title}`, (el) => openLiveEditDrawer({
      el, title: `עריכת שירות #${i + 1}`, type: "config",
      fields: [
        { label: "שם השירות", get: () => state.config.services[i].title, set: (v) => state.config.services[i].title = v },
        { label: "תיאור השירות", type: "textarea", rows: 3, get: () => state.config.services[i].description, set: (v) => state.config.services[i].description = v }
      ],
      aiPrompt: () => `כתוב תיאור טבעי ואמין (1-2 משפטים קצרים) לשירות "${state.config.services[i].title}" שמושך לקוחות לפנות, בלי קלישאות ובלי להמציא פרטים. טיוטה נוכחית: "${state.config.services[i].description || ""}"`,
      aiTargetIdx: 1
    }));
  });

  // 6.5 כפתורי קטגוריות סינון העבודות ("הכל", "שיפוצים ובנייה", "עבודות מהשטח" וכו')
  document.querySelectorAll("#project-filters .filter-btn").forEach((btn) => {
    const catKey = btn.dataset.cat;
    if (catKey === "__ALL__") {
      attachLivePencil(btn, `כפתור "${ensureCms().allCategoryLabel || "הכל"}"`, (el) => openAllCategoryLiveEdit(el));
    } else {
      attachLivePencil(btn, `קטגוריה: ${catKey}`, (el) => openCategoryLiveEdit(el, catKey));
    }
  });

  // 7. כרטיסי עבודות ותמונות בגלריה
  document.querySelectorAll("#projects-grid .project-card").forEach((card) => {
    const pid = card.dataset.projectId;
    const proj = state.projects.find((p) => String(p.id) === String(pid));
    if (!proj) return;
    attachLivePencil(card, `עבודה: ${proj.title}`, (el) => openProjectLiveEdit(el, proj));
  });

  // 8. שלבי עבודה (Process)
  document.querySelectorAll("#process-grid .process-card").forEach((card, i) => {
    if (!state.config.process?.[i]) return;
    attachLivePencil(card, `שלב #${i + 1}`, (el) => openLiveEditDrawer({
      el, title: `עריכת שלב #${i + 1}`, type: "config",
      fields: [
        { label: "מספר שלב", dir: "ltr", get: () => state.config.process[i].step, set: (v) => state.config.process[i].step = v },
        { label: "כותרת השלב", get: () => state.config.process[i].title, set: (v) => state.config.process[i].title = v },
        { label: "תיאור", type: "textarea", rows: 2, get: () => state.config.process[i].description, set: (v) => state.config.process[i].description = v }
      ]
    }));
  });

  // 9. יתרונות (Why Us)
  document.querySelectorAll("#why-grid .why-card").forEach((card, i) => {
    if (!state.config.whyUs?.[i]) return;
    attachLivePencil(card, `יתרון #${i + 1}`, (el) => openLiveEditDrawer({
      el, title: `עריכת יתרון #${i + 1}`, type: "config",
      fields: [
        { label: "כותרת", get: () => state.config.whyUs[i].title, set: (v) => state.config.whyUs[i].title = v },
        { label: "תיאור", type: "textarea", rows: 2, get: () => state.config.whyUs[i].description, set: (v) => state.config.whyUs[i].description = v }
      ],
      aiPrompt: () => `נסח בצורה טבעית, חמה ומשכנעת (משפט-שניים) את היתרון "${state.config.whyUs[i].title}" עבור לקוחות של אבי חדד שיפוצים, בלי הגזמות. טיוטה: "${state.config.whyUs[i].description || ""}"`,
      aiTargetIdx: 1
    }));
  });

  // 10. המלצות לקוחות
  document.querySelectorAll("#testimonials-grid .testimonial-card").forEach((card) => {
    const i = Number(card.dataset.configIndex);
    if (!state.config.testimonials?.[i]) return;
    attachLivePencil(card, `המלצה #${i + 1}`, (el) => openLiveEditDrawer({
      el, title: `עריכת המלצה #${i + 1}`, type: "config",
      fields: [
        { label: "שם הלקוח", get: () => state.config.testimonials[i].name, set: (v) => state.config.testimonials[i].name = v },
        { label: "יישוב", get: () => state.config.testimonials[i].location, set: (v) => state.config.testimonials[i].location = v },
        { label: "סוג העבודה", get: () => state.config.testimonials[i].project, set: (v) => state.config.testimonials[i].project = v },
        { label: "תוכן ההמלצה", type: "textarea", rows: 3, get: () => state.config.testimonials[i].quote, set: (v) => state.config.testimonials[i].quote = v }
      ],
      aiPrompt: () => `כתוב מחדש את המלצת הלקוח הזו בעברית טבעית וזורמת של דיבור אמיתי (2-3 משפטים, בלי מילים מלאכותיות ובלי להמציא עובדות שלא נאמרו). עבודה: "${state.config.testimonials[i].project || ""}", יישוב: "${state.config.testimonials[i].location || ""}", מידע מהלקוח: "${state.config.testimonials[i].quote || ""}"`,
      aiTargetIdx: 3
    }));
  });

  // 11. שאלות נפוצות
  document.querySelectorAll("#faq-list .faq-item").forEach((card) => {
    const i = Number(card.dataset.configIndex);
    if (!state.config.faqs?.[i]) return;
    attachLivePencil(card, `שאלה #${i + 1}`, (el) => openLiveEditDrawer({
      el, title: `עריכת שאלה נפוצה #${i + 1}`, type: "config",
      fields: [
        { label: "השאלה", get: () => state.config.faqs[i].question, set: (v) => state.config.faqs[i].question = v },
        { label: "התשובה", type: "textarea", rows: 3, get: () => state.config.faqs[i].answer, set: (v) => state.config.faqs[i].answer = v }
      ],
      aiPrompt: () => `כתוב תשובה טבעית, ברורה ומרגיעה (2-3 משפטים) שגורמת ללקוח להרגיש בידיים טובות בלי לשקר, לשאלה: "${state.config.faqs[i].question}". טיוטה: "${state.config.faqs[i].answer || ""}"`,
      aiTargetIdx: 1
    }));
  });

  // 12. כרטיס פרטי קשר + כרטיס טופס + שורה תחתונה
  attachLivePencil(document.querySelector(".contact-info-card"), "פרטי התקשרות", (el) => openLiveEditDrawer({
    el, title: "עריכת פרטי התקשרות", type: "config",
    fields: [
      { label: "כותרת הכרטיס", get: () => state.config.sections.contactCardTitle, set: (v) => state.config.sections.contactCardTitle = v },
      { label: "תת-כותרת", get: () => state.config.sections.contactCardDesc, set: (v) => state.config.sections.contactCardDesc = v },
      { label: "טלפון", dir: "ltr", get: () => state.config.business.phoneDisplay, set: (v) => { state.config.business.phoneDisplay = v; state.config.business.phoneClean = v.replace(/\D/g, ""); } },
      { label: "דוא\"ל", dir: "ltr", get: () => state.config.business.email, set: (v) => state.config.business.email = v.trim() },
      { label: "אזור שירות", get: () => state.config.business.serviceArea, set: (v) => state.config.business.serviceArea = v },
      { label: "שעות פעילות", get: () => state.config.business.workingHours, set: (v) => state.config.business.workingHours = v }
    ]
  }));

  attachLivePencil(document.querySelector(".contact-form-card"), "טופס הצעת מחיר", (el) => openLiveEditDrawer({
    el, title: "עריכת כותרות טופס", type: "config",
    fields: [
      { label: "כותרת הטופס", get: () => state.config.sections.formCardTitle, set: (v) => state.config.sections.formCardTitle = v },
      { label: "תיאור הטופס", get: () => state.config.sections.formCardDesc, set: (v) => state.config.sections.formCardDesc = v },
      { label: "טקסט כפתור וואטסאפ", get: () => state.config.sections.formWaBtnText, set: (v) => state.config.sections.formWaBtnText = v },
      { label: "טקסט כפתור שליחה", get: () => state.config.sections.formSubmitBtnText, set: (v) => state.config.sections.formSubmitBtnText = v }
    ]
  }));

  attachLivePencil(document.querySelector(".site-footer .footer-inner"), "שורה תחתונה", (el) => openLiveEditDrawer({
    el, title: "עריכת שורה תחתונה ושיתוף", type: "config",
    fields: [
      { label: "טקסט זכויות יוצרים", get: () => state.config.business.footerText || "כל הזכויות שמורות", set: (v) => state.config.business.footerText = v },
      { label: "כותרת שיתוף האתר", get: () => state.config.business.shareTitle || "", set: (v) => state.config.business.shareTitle = v },
      { label: "טקסט שיתוף האתר", get: () => state.config.business.shareText || "", set: (v) => state.config.business.shareText = v }
    ]
  }));
  mountVisualEditors();
}

function openTopNavLiveEdit(el) {
  const navOrder = [
    ["services", "קישור 1 (שירותים)"],
    ["projects", "קישור 2 (עבודות)"],
    ["process", "קישור 3 (איך עובדים)"],
    ["testimonials", "קישור 4 (המלצות)"],
    ["faq", "קישור 5 (שאלות נפוצות)"],
    ["contact", "קישור 6 (יצירת קשר)"]
  ];
  openLiveEditDrawer({
    el,
    title: "עריכת תפריט הניווט העליון",
    type: "config",
    fields: navOrder.map(([k, lbl]) => ({
      type: "toggle-text",
      label: lbl,
      getChecked: () => ensureCms().navLinks?.[k]?.visible !== false,
      setChecked: (checked) => { ensureCms().navLinks[k].visible = checked; },
      get: () => ensureCms().navLinks?.[k]?.label || "",
      set: (val) => { ensureCms().navLinks[k].label = val; }
    }))
  });
}

function openFloatingWaLiveEdit(el) {
  openLiveEditDrawer({
    el,
    title: "עריכת אייקון הוואטסאפ הצף (פינה שמאלית למטה)",
    type: "config",
    fields: [
      {
        type: "checkbox",
        label: "הצג כפתור וואטסאפ צף באתר",
        get: () => ensureCms().visibility?.showFloatingWa !== false,
        set: (v) => { ensureCms().visibility.showFloatingWa = Boolean(v); }
      },
      {
        label: "מספר וואטסאפ (972 בלי +)", dir: "ltr",
        get: () => state.config.business.whatsappNumber,
        set: (v) => { state.config.business.whatsappNumber = v.replace(/\D/g, ""); }
      },
      {
        label: "הודעה מוכנה שנפתחת ללקוח בלחיצה", type: "textarea", rows: 2,
        get: () => state.config.business.whatsappDefaultMsg || "",
        set: (v) => { state.config.business.whatsappDefaultMsg = v; }
      },
      {
        label: "כיתוב מרחף (Tooltip) על האייקון",
        get: () => ensureCms().floatingWa?.label || "שלח הודעה בוואטסאפ לאבי חדד",
        set: (v) => { ensureCms().floatingWa.label = v; }
      },
      {
        type: "color",
        label: "צבע רקע הכפתור",
        get: () => ensureCms().floatingWa?.bgColor || "#25D366",
        set: (v) => { ensureCms().floatingWa.bgColor = v; }
      },
      {
        type: "image",
        allowReset: true,
        resetLabel: "↩️ אייקון וואטסאפ מקורי",
        label: "תמונת אייקון מותאמת (אופציונלי — ריק = אייקון וואטסאפ המקורי)",
        get: () => ensureCms().floatingWa?.customIcon || "",
        set: (v) => { ensureCms().floatingWa.customIcon = v; }
      }
    ]
  });
}

function moveProjectCategory(catName, dir) {
  const cats = getOrderedProjectCategories();
  const i = cats.indexOf(catName);
  const t = i + dir;
  if (i === -1 || t < 0 || t >= cats.length) return;
  [cats[i], cats[t]] = [cats[t], cats[i]];
  ensureCms().categoryOrder = cats;
  quickSaveConfigNow("✅ סדר הקטגוריות עודכן ונשמר!");
}

function openAllCategoryLiveEdit(el) {
  openLiveEditDrawer({
    el,
    title: 'עריכת כפתור "הכל" בסינון העבודות',
    type: "config",
    fields: [
      {
        label: "כיתוב הכפתור (ברירת מחדל: הכל)",
        get: () => ensureCms().allCategoryLabel || "הכל",
        set: (v) => { ensureCms().allCategoryLabel = v.trim() || "הכל"; }
      },
      {
        type: "checkbox",
        label: "הצג את סרגל סינון הקטגוריות",
        get: () => ensureCms().visibility?.showProjectFilters !== false,
        set: (v) => { ensureCms().visibility.showProjectFilters = Boolean(v); }
      }
    ]
  });
}

function openCategoryLiveEdit(el, originalCatName) {
  const matchedProjects = state.projects.filter((p) => String(p.category || "").trim() === originalCatName);
  const wasDefaultAuto = (ensureCms().defaultAutoCategory || "עבודות מהשטח") === originalCatName;
  let currentName = originalCatName;

  openLiveEditDrawer({
    el,
    title: `עריכת קטגוריה: ${originalCatName} (${matchedProjects.length} עבודות)`,
    type: "custom",
    fields: [
      {
        label: "שם הקטגוריה החדש (מתעדכן בכל העבודות שלה בזמן אמת)",
        get: () => currentName,
        set: (v) => {
          const clean = v.trim() || originalCatName;
          const cms = ensureCms();
          matchedProjects.forEach((p) => { p.category = clean; p._dirty = true; });
          if (Array.isArray(cms.categoryOrder)) {
            const idx = cms.categoryOrder.indexOf(currentName);
            if (idx >= 0) cms.categoryOrder[idx] = clean;
          }
          if (wasDefaultAuto) cms.defaultAutoCategory = clean;
          if (state.activeCategory === currentName) state.activeCategory = clean;
          currentName = clean;
        }
      }
    ],
    onSave: async () => {
      await setDoc(doc(db, "siteConfig", "main"), state.config);
      for (const proj of matchedProjects) {
        const idx = state.projects.findIndex((p) => String(p.id) === String(proj.id));
        await persistSingleProject(proj, idx >= 0 ? idx + 1 : 1);
      }
    }
  });
}

function openAllCategoriesManagerLiveEdit(el) {
  const realCats = getOrderedProjectCategories();
  const catState = realCats.map((orig) => ({
    orig,
    current: orig,
    wasDefaultAuto: (ensureCms().defaultAutoCategory || "עבודות מהשטח") === orig,
    projects: state.projects.filter((p) => String(p.category || "").trim() === orig)
  }));

  openLiveEditDrawer({
    el,
    title: "עריכת כל כותרות הסינון והקטגוריות",
    type: "custom",
    fields: [
      {
        type: "checkbox",
        label: "הצג סרגל סינון קטגוריות",
        get: () => ensureCms().visibility?.showProjectFilters !== false,
        set: (v) => { ensureCms().visibility.showProjectFilters = Boolean(v); }
      },
      {
        label: 'כפתור הצגת הכל (ברירת מחדל: "הכל")',
        get: () => ensureCms().allCategoryLabel || "הכל",
        set: (v) => { ensureCms().allCategoryLabel = v.trim() || "הכל"; }
      },
      ...catState.map((entry, idx) => ({
        label: `קטגוריה #${idx + 1} (${entry.projects.length} עבודות)`,
        get: () => entry.current,
        set: (v) => {
          const clean = v.trim() || entry.orig;
          const cms = ensureCms();
          entry.projects.forEach((p) => { p.category = clean; p._dirty = true; });
          if (Array.isArray(cms.categoryOrder)) {
            const ci = cms.categoryOrder.indexOf(entry.current);
            if (ci >= 0) cms.categoryOrder[ci] = clean;
          }
          if (entry.wasDefaultAuto) cms.defaultAutoCategory = clean;
          if (state.activeCategory === entry.current) state.activeCategory = clean;
          entry.current = clean;
        }
      }))
    ],
    onSave: async () => {
      await setDoc(doc(db, "siteConfig", "main"), state.config);
      const changed = new Set();
      catState.forEach((entry) => {
        if (entry.current !== entry.orig) entry.projects.forEach((p) => changed.add(p));
      });
      for (const proj of changed) {
        const idx = state.projects.findIndex((p) => String(p.id) === String(proj.id));
        await persistSingleProject(proj, idx >= 0 ? idx + 1 : 1);
      }
    }
  });
}

function openProjectLiveEdit(el, proj) {
  openLiveEditDrawer({
    el,
    title: `עריכת עבודה: ${proj.title || "ללא כותרת"}`,
    type: "project",
    project: proj,
    fields: [
      {
        label: "תמונת העבודה (החלפה חיה)", type: "image",
        get: () => getProjectImages(proj)[0],
        set: (v) => {
          proj.image = v;
          const rest = (proj.images || []).slice(1);
          proj.images = [v, ...rest];
          proj._dirty = true;
        }
      },
      { label: "כותרת העבודה", get: () => proj.title, set: (v) => { proj.title = v; proj._dirty = true; } },
      { label: "קטגוריה", get: () => proj.category, set: (v) => { proj.category = v; proj._dirty = true; } },
      { label: "עיר / יישוב", get: () => proj.location, set: (v) => { proj.location = v; proj._dirty = true; } },
      { label: "תיאור העבודה", type: "textarea", rows: 3, get: () => proj.description, set: (v) => { proj.description = v; proj._dirty = true; } }
    ],
    aiCustom: async (inputs) => {
      const prompt = `כתוב כותרת קצרה, קטגוריה מתאימה ותיאור טבעי ומושך (1-2 משפטים בעברית מדוברת ואמינה, בלי לשקר ובלי קלישאות) לעבודת השיפוץ/בנייה שבתמונה. מידע נוכחי: כותרת="${proj.title || ""}", קטגוריה="${proj.category || ""}", מיקום="${proj.location || ""}", פרטים="${proj.description || ""}". החזר JSON בלבד: {"title":"...","category":"...","description":"..."}`;
      const { text, engine } = await runFreeAI(prompt, { imageSrc: getProjectImages(proj)[0], expectJson: true });
      const parsed = extractJsonObject(text);
      if (parsed.title) { proj.title = parsed.title; if (inputs[1]) inputs[1].value = parsed.title; }
      if (parsed.category) { proj.category = parsed.category; if (inputs[2]) inputs[2].value = parsed.category; }
      if (parsed.description) { proj.description = parsed.description; if (inputs[4]) inputs[4].value = parsed.description; }
      proj._dirty = true;
      renderAllPublicSections();
      showToast(`✨ התיאור עודכן בתצוגה החיה (${engine}) — לחץ 'שמור ופרסם'`, "success");
    }
  });
}

function openLiveEditDrawer(spec) {
  if (!state.isAdmin || !state.liveEditMode || $("live-edit-save-btn")?.disabled) return;
  if (state.liveEditSession) closeLiveEditDrawer(true);
  document.querySelectorAll(".live-editing-active").forEach((x) => x.classList.remove("live-editing-active"));
  spec.el?.classList.add("live-editing-active");
  // Do not scroll header/navigation controls away while editing an open menu.
  if (!spec.el?.closest('.site-header')) spec.el?.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "center" });

  state.liveEditSession = {
    spec,
    snapshotConfig: structuredClone(state.config),
    snapshotProjects: structuredClone(state.projects),
    focusOrigin: document.activeElement
  };

  $("live-edit-title").textContent = `✏️ ${spec.title}`;
  const host = $("live-edit-fields");
  host.innerHTML = "";
  const inputRefs = [];

  spec.fields.forEach((f, idx) => {
    const group = document.createElement("div");
    group.className = "form-group";
    if (f.type === "image") {
      const curSrc = f.get() || "";
      group.innerHTML = `
        <label>${escapeHtml(f.label)}</label>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <img class="editor-thumb" style="width:84px;height:64px;${curSrc ? "" : "opacity:0.45;"}" src="${escapeHtml(curSrc || "./icon.svg")}" alt="" onerror="this.onerror=null;this.src='./icon.svg'">
          <label class="btn btn-outline btn-xs">
            📸 בחר תמונה מהמכשיר
            <input type="file" accept="image/*" hidden>
          </label>
          ${f.allowReset ? `<button type="button" class="btn btn-outline btn-xs" data-reset-img>${escapeHtml(f.resetLabel || "↩️ איפוס למקורי")}</button>` : ""}
        </div>`;
      const thumb = group.querySelector("img");
      const fileInp = group.querySelector('input[type="file"]');
      fileInp.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const compressed = await compressImageForFirestore(file, 1100, 480000);
          f.set(compressed);
          thumb.src = compressed;
          thumb.style.opacity = "1";
          renderAllPublicSections();
          showToast("👁️ התמונה עודכנה בתצוגה החיה — לחץ 'שמור ופרסם לענן'", "success");
        } catch {
          showToast("❌ שגיאה בעיבוד התמונה", "error");
        }
      };
      group.querySelector("[data-reset-img]")?.addEventListener("click", () => {
        f.set("");
        thumb.src = "./icon.svg";
        thumb.style.opacity = "0.45";
        renderAllPublicSections();
      });
      inputRefs[idx] = fileInp;
    } else if (f.type === "checkbox") {
      group.innerHTML = `<label class="studio-check-label"><input type="checkbox"> <span>${escapeHtml(f.label)}</span></label>`;
      const cb = group.querySelector('input[type="checkbox"]');
      cb.checked = Boolean(f.get());
      cb.onchange = () => { f.set(cb.checked); renderAllPublicSections(); };
      inputRefs[idx] = cb;
    } else if (f.type === "color") {
      group.innerHTML = `<label class="studio-color-box"><span>${escapeHtml(f.label)}</span><input type="color"></label>`;
      const col = group.querySelector('input[type="color"]');
      col.value = f.get() || "#25D366";
      col.oninput = () => { f.set(col.value); renderAllPublicSections(); };
      inputRefs[idx] = col;
    } else if (f.type === "select") {
      const label = document.createElement("label");
      const input = document.createElement("select");
      input.id = `live-field-${idx}`;
      label.htmlFor = input.id;
      label.textContent = f.label;
      f.options.forEach(([value, text]) => input.add(new Option(text, value)));
      input.value = f.get() ?? "";
      input.onchange = () => { f.set(input.value); renderAllPublicSections(); };
      inputRefs[idx] = input;
      group.append(label, input);
    } else if (f.type === "toggle-text") {
      group.innerHTML = `
        <label>${escapeHtml(f.label)}</label>
        <div class="live-toggle-text-row">
          <label><input type="checkbox"> הצג</label>
          <input type="text">
        </div>`;
      const cb = group.querySelector('input[type="checkbox"]');
      const inp = group.querySelector('input[type="text"]');
      cb.checked = Boolean(f.getChecked());
      inp.value = f.get() ?? "";
      cb.onchange = () => { f.setChecked(cb.checked); renderAllPublicSections(); };
      inp.oninput = () => { f.set(inp.value); renderAllPublicSections(); };
      inputRefs[idx] = inp;
    } else {
      const tag = f.type === "textarea" ? `<textarea rows="${f.rows || 2}"></textarea>` : `<input type="text">`;
      group.innerHTML = `<label>${escapeHtml(f.label)}</label>${tag}`;
      const inp = group.querySelector("input, textarea");
      if (f.dir) inp.dir = f.dir;
      inp.value = f.get() ?? "";
      inp.oninput = () => {
        f.set(inp.value);
        renderAllPublicSections();
      };
      inputRefs[idx] = inp;
    }
    const input = inputRefs[idx];
    const label = group.querySelector("label");
    if (input && label && !label.contains(input) && !label.htmlFor) {
      input.id = `live-field-${idx}`;
      label.htmlFor = input.id;
    }
    host.appendChild(group);
  });

  const aiBtn = $("live-edit-ai-btn");
  const hasAi = Boolean(spec.aiCustom || spec.aiPrompt);
  aiBtn.hidden = !hasAi;
  aiBtn.onclick = hasAi ? async () => {
    aiBtn.disabled = true;
    aiBtn.textContent = "✨ מנסח...";
    try {
      if (spec.aiCustom) {
        await spec.aiCustom(inputRefs);
      } else {
        const { text, engine } = await runFreeAI(spec.aiPrompt());
        const clean = text.replace(/^["״]|["״]$/g, "");
        const target = spec.fields[spec.aiTargetIdx ?? 0];
        target.set(clean);
        if (inputRefs[spec.aiTargetIdx ?? 0]) inputRefs[spec.aiTargetIdx ?? 0].value = clean;
        renderAllPublicSections();
        showToast(`✨ נוצר ניסוח חדש (${engine}) — לחץ 'שמור ופרסם'`, "success");
      }
    } catch (err) {
      showToast(`❌ ${err.message}`, "error");
    } finally {
      aiBtn.disabled = false;
      aiBtn.textContent = "✨ נסח עם AI";
    }
  } : null;

  $("live-edit-save-btn").onclick = async () => {
    if (!state.isAdmin || !state.liveEditMode || !state.liveEditSession) return false;
    const session = state.liveEditSession;
    const saveBtn = $("live-edit-save-btn");
    saveBtn.disabled = true;
    saveBtn.textContent = "שומר...";
    try {
      if (typeof spec.onSave === "function") {
        await spec.onSave();
      } else if (spec.type === "project" && spec.project) {
        const idx = state.projects.findIndex((p) => String(p.id) === String(spec.project.id));
        await persistSingleProject(spec.project, idx >= 0 ? idx + 1 : 1);
      } else {
        await publishLiveConfig(session.snapshotConfig);
      }
      state.liveSessionDirty = true;
      closeLiveEditDrawer(false);
      showToast("✅ השינוי נשמר ופורסם באתר!", "success");
      return true;
    } catch (err) {
      showToast(`❌ השמירה נכשלה: ${err.message}`, "error");
      return false;
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "💾 שמור ופרסם לענן";
    }
  };

  $("live-edit-feedback").textContent = "";
  $("live-edit-drawer").hidden = false;
  $("live-edit-cancel-x")?.focus({ preventScroll: true });
}

async function publishLiveConfig(base) {
  if (!db || !state.isAdmin || !state.studioCloudReady || !navigator.onLine) {
    throw new Error("אין סנכרון עדכני לענן. העריכה עדיין פתוחה ואפשר לנסות שוב.");
  }
  const uid = state.user?.uid;
  const next = structuredClone(state.config);
  if (new Blob([JSON.stringify(next)]).size > 980000) throw new Error("הגדרות האתר גדולות מדי לשמירה בענן.");
  const expected = canonicalContent(mergeSiteConfig(base));
  if (canonicalContent(mergeSiteConfig(next)) === expected) return;
  const ref = doc(db, "siteConfig", "main");
  await runTransaction(db, async tx => {
    const latest = await tx.get(ref);
    if (!state.isAdmin || state.user?.uid !== uid) throw new Error("חשבון הניהול השתנה.");
    if (canonicalContent(mergeSiteConfig(latest.exists() ? latest.data() : {})) !== expected) {
      throw new Error("האתר השתנה בענן. העתקו את העריכה, רעננו ונסו שוב.");
    }
    tx.set(ref, next);
  });
  if (!state.isAdmin || state.user?.uid !== uid) return;
  fastCache.set("config", next);
}

function closeLiveEditDrawer(revert = false) {
  const focusOrigin = state.liveEditSession?.focusOrigin;
  const shouldRestore = $("live-edit-drawer")?.contains(document.activeElement);
  if (revert && state.liveEditSession) {
    state.config = state.liveEditSession.snapshotConfig;
    state.projects = state.liveEditSession.snapshotProjects;
    renderAllPublicSections();
  }
  state.liveEditSession = null;
  document.querySelectorAll(".live-editing-active").forEach((x) => x.classList.remove("live-editing-active"));
  if ($("live-edit-drawer")) $("live-edit-drawer").hidden = true;
  if (shouldRestore) (focusOrigin?.isConnected ? focusOrigin : $("toggle-live-edit-btn"))?.focus({ preventScroll: true });
}

async function handleGoogleAdminLogin() {
  const warn = $("admin-login-warning");
  if (!isFirebaseConfigured() || !auth) {
    if (warn) {
      warn.style.display = "block";
      warn.textContent = firebaseStatus === "loading" ? "החיבור לענן נטען, נסו שוב בעוד רגע."
        : firebaseStatus === "unavailable" ? "שירות ההתחברות לא זמין כרגע. בדקו את החיבור ונסו לרענן."
        : "יש להשלים קודם את פרטי ה-Firebase בקובץ firebase-config.js.";
    }
    return;
  }
  if (warn) warn.style.display = "none";
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
 try {
    const result = await signInWithPopup(auth, provider);
    if (result.user?.emailVerified && isAdminEmail(result.user.email)) showToast("✅ התחברת בהצלחה כמנהל", "success");
  } catch (err) {
    if (err.code === "auth/popup-closed-by-user") return;
    if (
      err.code === "auth/popup-blocked" ||
      err.code === "auth/cancelled-popup-request" ||
      err.code === "auth/operation-not-supported-in-this-environment"
    ) {
      showToast("🔄 מעביר למסך התחברות Google...");
      try {
        await signInWithRedirect(auth, provider);
      } catch (reErr) {
        if (warn) { warn.style.display = "block"; warn.textContent = `שגיאת התחברות: ${reErr?.message || err.message}`; }
      }
      return;
    }
    if (warn) {
      warn.style.display = "block";
      warn.textContent = err.code === "auth/unauthorized-domain"
        ? `הדומיין ${location.hostname} אינו מורשה ב-Firebase Console (Authentication ← Settings ← Authorized domains).`
        : `שגיאת התחברות: ${err.message}`;
    }
  }
}

// =========================================================================
// Admin Studio (Full CMS)
// =========================================================================
function switchAdminTab(tabId) {
  document.querySelectorAll(".admin-tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.adminTab === tabId);
  });
  document.querySelectorAll(".admin-panel").forEach((p) => {
    p.classList.toggle("active", p.id === tabId);
  });
  if (tabId === "panel-json") renderAdminJsonEditor();
  if (tabId === "panel-layout") {
    renderAdminLayoutEditor();
    $("layout-editor-heading")?.focus();
  }
}

function markStudioDirty(dirty = true) {
  state.studioHasUnsaved = dirty;
  const st = $("studio-save-status");
  if (!st) return;
  st.textContent = dirty ? "🟡 יש שינויים שטרם פורסמו לענן" : "☁️ הכל מעודכן בענן ✓";
  st.style.color = dirty ? "var(--gold)" : "var(--text-muted)";
}

function openAdminStudio() {
  if (!state.isAdmin) { openModal("admin-login-modal"); return; }
  if (state.liveEditMode) setLiveEditMode(false);
  state.draftConfig = mergeSiteConfig(structuredClone(state.config));
  state.draftConfig.process = state.draftConfig.process || structuredClone(DEFAULT_SITE_CONFIG.process);
  state.draftConfig.whyUs = state.draftConfig.whyUs || structuredClone(DEFAULT_SITE_CONFIG.whyUs);
  state.studioBaseConfig = canonicalContent(mergeSiteConfig(state.config));
  captureStudioProjects();
  markStudioDirty(false);
  populateBusinessForm();
  populateAiSettingsUi();
  renderAdminSectionsEditor();
  renderAdminProjectsEditor();
  renderAdminServicesAndStats();
  renderAdminTrustEditor();
  renderAdminDesignEditor();
  renderAdminFirebaseEditor();
  renderAdminJsonEditor();
  renderAdminLeads();
  if ($("panel-layout")?.classList.contains("active")) renderAdminLayoutEditor();
  openModal("admin-studio-modal");
}
function canonicalContent(value) {
  return JSON.stringify(value, (_key, item) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      return Object.fromEntries(Object.keys(item).sort().map(key => [key,item[key]]));
    }
    return item;
  });
}
function captureStudioProjects() {
  const cloud = state.cloudProjects;
  state.studioBaseProjects = new Map(cloud.map(p => {
    const {id, ...data} = p;
    return [String(id),canonicalContent(data)];
  }));
  state.draftProjects = structuredClone([...state.projects,...cloud.filter(p => p.hidden)]
    .sort((a,b) => (a.order ?? 999) - (b.order ?? 999)));
}
function stageProject(project) { project._dirty = true; markStudioDirty(true); }
function newDraftProject(fields = {}) {
  const list = state.draftProjects;
  const id = `proj-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
  const order = Math.max(0,...list.map(p => Number(p.order) || 0)) + 1;
  const project = {id,title:'עבודה חדשה',category:'שיפוצים',location:'',description:'',image:'./icon.svg',images:[],order,hidden:false,...fields};
  list.push(project);
  stageProject(project);
}
function bindDraftInput(id, getter, setter) {
  const el = $(id);
  if (!el) return;
  el.value = getter() || "";
  el.oninput = () => setter(el.value);
}

function populateBusinessForm() {
  const b = state.draftConfig.business;
  const h = state.draftConfig.hero;

  bindDraftInput("ed-brandKicker", () => b.brandKicker || "HADAD-360", (v) => b.brandKicker = v);
  bindDraftInput("ed-brandFirst", () => b.brandFirst, (v) => b.brandFirst = v);
  bindDraftInput("ed-brandLast", () => b.brandLast, (v) => b.brandLast = v);
  bindDraftInput("ed-subtitle", () => b.subtitle, (v) => b.subtitle = v);
  bindDraftInput("ed-ownerName", () => b.ownerName, (v) => b.ownerName = v);
  bindDraftInput("ed-phoneDisplay", () => b.phoneDisplay, (v) => {
    b.phoneDisplay = v;
    b.phoneClean = v.replace(/\D/g, "");
  });
  bindDraftInput("ed-whatsappNumber", () => b.whatsappNumber, (v) => b.whatsappNumber = v.replace(/\D/g, ""));
  bindDraftInput("ed-email", () => b.email, (v) => b.email = v.trim());
  bindDraftInput("ed-slogan", () => b.slogan, (v) => b.slogan = v);
  bindDraftInput("ed-promise", () => b.promise, (v) => b.promise = v);
  bindDraftInput("ed-serviceArea", () => b.serviceArea, (v) => b.serviceArea = v);
  bindDraftInput("ed-workingHours", () => b.workingHours, (v) => b.workingHours = v);
  bindDraftInput("ed-facebookUrl", () => b.facebookUrl, (v) => b.facebookUrl = v.trim());
  bindDraftInput("ed-instagramUrl", () => b.instagramUrl, (v) => b.instagramUrl = v.trim());
  bindDraftInput("ed-siteTitle", () => b.siteTitle || "HADAD-360", (v) => b.siteTitle = v);
  bindDraftInput("ed-footerText", () => b.footerText || "כל הזכויות שמורות", (v) => b.footerText = v);
  bindDraftInput("ed-whatsappDefaultMsg", () => b.whatsappDefaultMsg || "", (v) => b.whatsappDefaultMsg = v);
  bindDraftInput("ed-shareTitle", () => b.shareTitle || "", (v) => b.shareTitle = v);
  bindDraftInput("ed-shareText", () => b.shareText || "", (v) => b.shareText = v);
  bindDraftInput("ed-formspreeEndpoint", () => b.formspreeEndpoint, (v) => b.formspreeEndpoint = v.trim());

  bindDraftInput("ed-hero-phonePrompt", () => h.phonePrompt || "מעדיפים לדבר ישירות? חייגו לאבי:", (v) => h.phonePrompt = v);
  bindDraftInput("ed-hero-badge", () => h.badge, (v) => h.badge = v);
  bindDraftInput("ed-hero-headline", () => h.headline, (v) => h.headline = v);
  bindDraftInput("ed-hero-description", () => h.description, (v) => h.description = v);
  bindDraftInput("ed-hero-primaryCta", () => h.primaryCta, (v) => h.primaryCta = v);
  bindDraftInput("ed-hero-secondaryCta", () => h.secondaryCta, (v) => h.secondaryCta = v);
  bindDraftInput("ed-hero-featuredCaption", () => h.featuredCaption, (v) => h.featuredCaption = v);
  bindDraftInput("ed-hero-slideInterval", () => h.slideInterval ?? 4.5, (v) => h.slideInterval = Number(v) || 4.5);
  bindDraftInput("ed-hero-featuredImage", () => h.featuredImage, (v) => {
    h.featuredImage = v;
    if ($("ed-hero-img-preview")) $("ed-hero-img-preview").src = v;
  });
  if ($("ed-hero-img-preview")) $("ed-hero-img-preview").src = h.featuredImage || "./icon.svg";

  if ($("ed-hero-img-file")) {
    $("ed-hero-img-file").onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const compressed = await compressImageForFirestore(file, 1200, 420000);
        h.featuredImage = compressed;
        $("ed-hero-featuredImage").value = "(תמונה חדשה מוכנה לשמירה)";
        $("ed-hero-img-preview").src = compressed;
        showToast("📸 התמונה הראשית הועלתה — לחץ 'שמור ופרסם' כדי להחיל.", "success");
      } catch {
        showToast("❌ שגיאה בעיבוד התמונה", "error");
      }
    };
  }
}

function renderAdminSectionsEditor() {
  const host = $("admin-sections-editor");
  if (!host) return;
  const s = state.draftConfig.sections;
  const fields = [
    ["servicesEyebrow", "תגית עליונה – שירותים"], ["servicesTitle", "כותרת – שירותים"], ["servicesDesc", "תיאור – שירותים"],
    ["projectsEyebrow", "תגית עליונה – עבודות"], ["projectsTitle", "כותרת – גלריית עבודות"], ["projectsDesc", "תיאור – גלריית עבודות"],
    ["processEyebrow", "תגית עליונה – איך עובדים"], ["processTitle", "כותרת – איך עובדים"], ["processDesc", "תיאור – איך עובדים"],
    ["whyEyebrow", "תגית עליונה – יתרונות"], ["whyTitle", "כותרת – יתרונות"], ["whyDesc", "תיאור – יתרונות"],
    ["testimonialsEyebrow", "תגית עליונה – המלצות"], ["testimonialsTitle", "כותרת – המלצות"], ["testimonialsDesc", "תיאור – המלצות"],
    ["faqEyebrow", "תגית עליונה – שאלות נפוצות"], ["faqTitle", "כותרת – שאלות נפוצות"], ["faqDesc", "תיאור – שאלות נפוצות"],
    ["contactEyebrow", "תגית עליונה – יצירת קשר"], ["contactTitle", "כותרת – יצירת קשר"], ["contactDesc", "תיאור – יצירת קשר"],
    ["contactCardTitle", "כותרת כרטיס פרטי קשר"], ["contactCardDesc", "תיאור כרטיס פרטי קשר"],
    ["formCardTitle", "כותרת כרטיס טופס הצעת מחיר"], ["formCardDesc", "תיאור כרטיס טופס הצעת מחיר"],
    ["formWaBtnText", "טקסט כפתור וואטסאפ בטופס"], ["formSubmitBtnText", "טקסט כפתור שליחת פנייה בטופס"]
  ];
  host.innerHTML = `<div class="form-row">${fields.map(([k, lbl]) => `
    <div class="form-group"><label>${lbl}</label><input data-sec-k="${k}"></div>
  `).join("")}</div>`;
  host.querySelectorAll("[data-sec-k]").forEach((inp) => {
    inp.value = s[inp.dataset.secK] || "";
    inp.oninput = () => { s[inp.dataset.secK] = inp.value; };
  });
}

async function persistSingleProject(proj, fallbackOrder = 1) {
  if (!db || !state.isAdmin) return;
  await setDoc(doc(db, "projects", String(proj.id)), projectPayload(proj, fallbackOrder), { merge: true });
}

function projectPayload(proj, fallbackOrder) {
  const imgs = getProjectImages(proj).filter((x) => x !== "./icon.svg");
  return {
    title: (proj.title || "עבודה").trim(),
    category: (proj.category || "שיפוצים").trim(),
    location: (proj.location || "").trim(),
    description: (proj.description || "").trim(),
    image: imgs[0] || "./icon.svg",
    images: imgs,
    order: Number(proj.order ?? fallbackOrder),
    hidden: proj.hidden === true
  };
}

function renderAdminProjectsEditor() {
  const host = $("admin-projects-list");
  if (!host) return;
  const list = state.draftProjects || state.projects;
  host.innerHTML = "";

  list.forEach((proj, idx) => {
    const imgs = getProjectImages(proj).filter((x) => x !== "./icon.svg");
    const card = document.createElement("div");
    card.className = "editor-card";
    card.innerHTML = `
      <div class="editor-card-head">
        <strong>עבודה #${idx + 1}: ${escapeHtml(proj.title || "ללא כותרת")} (${imgs.length} תמונות) ${proj.isAutoDetected ? '<span class="badge-pill" style="background:var(--gold);color:var(--navy-deep);margin-right:6px;">🆕 ממתין לעריכה</span>' : ""}</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-ai btn-xs" data-ai-proj>✨ תאר עם AI</button>
          <button type="button" class="btn btn-outline btn-xs" data-move="-1">↑</button>
          <button type="button" class="btn btn-outline btn-xs" data-move="1">↓</button>
          <button type="button" class="btn btn-outline btn-xs" data-toggle-proj>${proj.hidden ? "הצג באתר" : "הסתר מהאתר"}</button>
        </div>
      </div>
      <div class="editor-img-row">
        <div>
          <img class="editor-thumb" src="${escapeHtml(imgs[0] || "./icon.svg")}" alt="" onerror="this.onerror=null;this.src='./icon.svg'">
          <div class="admin-thumbs-strip" data-thumbs></div>
        </div>
        <div style="flex:1;min-width:220px;">
          <div class="form-row">
            <div class="form-group"><label>כותרת העבודה</label><input data-f="title"></div>
            <div class="form-group"><label>קטגוריה</label><input data-f="category" placeholder="עבודות חוץ / גבס / צבע / אינסטלציה"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label>עיר / יישוב (אופציונלי)</label><input data-f="location"></div>
            <div class="form-group">
              <label>הוספת תמונות לעבודה זו (אפשר לבחור כמה)</label>
              <label class="btn btn-outline btn-sm" style="width:100%;">
                📸 הוסף / החלף תמונות
                <input type="file" accept="image/*" multiple hidden data-upload-proj>
              </label>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;"><label>תיאור העבודה</label><textarea rows="2" data-f="description"></textarea></div>
          <div class="form-group cms-layout-field" style="margin-top:8px;">
            <label>הוסף תמונה מכתובת HTTPS<input data-photo-url dir="ltr" maxlength="500" placeholder="https://…"></label>
            <button type="button" class="btn btn-outline btn-xs" data-link-img>הוסף תמונה מהכתובת</button>
          </div>
        </div>
      </div>
    `;

    const thumbsHost = card.querySelector("[data-thumbs]");
    const stagePhotos = (updated, focus) => {
      proj.image = updated[0] || "";
      proj.images = updated;
      stageProject(proj);
      renderAdminProjectsEditor();
      if (focus) host.children[idx]?.querySelector(focus)?.focus();
    };
    imgs.forEach((src, imgIdx) => {
      const wrap = document.createElement("div");
      wrap.className = "studio-photo-item";
      wrap.innerHTML = `<img src="${escapeHtml(src)}" alt="תמונה ${imgIdx+1}" loading="lazy">
        <div class="cms-layout-actions">
          <button type="button" class="btn btn-outline btn-xs" data-photo-prev ${imgIdx === 0 ? "disabled" : ""} aria-label="הקדם תמונה ${imgIdx+1}">↑</button>
          <button type="button" class="btn btn-outline btn-xs" data-photo-next ${imgIdx === imgs.length-1 ? "disabled" : ""} aria-label="הזז תמונה ${imgIdx+1} אחורה">↓</button>
          <button type="button" class="btn btn-outline btn-xs" data-photo-del aria-label="הסר תמונה ${imgIdx+1}">✕</button>
        </div>`;
      const move = (dir) => {
        if (!state.isAdmin) return;
        const next = [...imgs];
        [next[imgIdx],next[imgIdx+dir]] = [next[imgIdx+dir],next[imgIdx]];
        stagePhotos(next, '[data-link-img]');
      };
      wrap.querySelector('[data-photo-prev]').onclick = () => move(-1);
      wrap.querySelector('[data-photo-next]').onclick = () => move(1);
      wrap.querySelector('[data-photo-del]').onclick = () => { if (state.isAdmin) stagePhotos(imgs.filter((_, i) => i !== imgIdx), '[data-link-img]'); };
      wrap.querySelector('img').onerror = (e) => { e.currentTarget.onerror = null; e.currentTarget.src = './icon.svg'; };
      thumbsHost.appendChild(wrap);
    });

    card.querySelectorAll("[data-f]").forEach((inp) => {
      inp.value = proj[inp.dataset.f] || "";
      inp.oninput = () => { if (state.isAdmin) { proj[inp.dataset.f] = inp.value; stageProject(proj); } };
    });
    const photoInput = card.querySelector('[data-photo-url]');
    card.querySelector('[data-link-img]').onclick = () => {
      if (!state.isAdmin) return;
      const address = httpsUrl(photoInput.value.trim());
      if (!address) { showToast('יש להזין כתובת HTTPS תקינה.', 'error'); photoInput.focus(); return; }
      if (!imgs.includes(address)) stagePhotos([...imgs,address], '[data-photo-url]');
    };
    card.querySelector("[data-upload-proj]").onchange = async (e) => {
      const files = [...(e.target.files || [])];
      if (!state.isAdmin || !files.length) return;
      const studioDraft = state.draftProjects;
      try {
        const next = [...imgs];
        for (const file of files) {
          const image = await compressImageForFirestore(file, 1050, (imgs.length + files.length) > 1 ? 180000 : 390000);
          if ([...next,image].reduce((sum,src) => sum + src.length, 0) > 430000) break;
          next.push(image);
        }
        if (!card.isConnected || !state.isAdmin || studioDraft !== state.draftProjects) return;
        if (next.length > imgs.length) stagePhotos(next, '[data-link-img]');
        if (next.length < imgs.length + files.length) showToast('לא כל התמונות נכנסו לטיוטה. העבודה הגיעה למגבלת המשקל.', 'error');
      } catch { showToast('טעינת התמונות נכשלה. ניתן לנסות קובץ אחר.', 'error'); }
      finally { e.target.value = ''; }
    };

    card.querySelector("[data-ai-proj]").onclick = async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = "✨ מנסח...";
      try {
        const hint = `כותרת נוכחית: "${proj.title || ""}", קטגוריה: "${proj.category || ""}", מיקום: "${proj.location || ""}", תיאור/רמז קיים: "${proj.description || ""}".`;
        const prompt = `צור כותרת טבעית ומזמינה, קטגוריה מתאימה ותיאור אנושי קצר (1-2 משפטים בעברית מדוברת ואמינה שמושכים לקוח לפנות, בלי קלישאות ובלי להמציא פרטים) לעבודת שיפוץ/בנייה. אם מצורפת תמונה — תאר בדיוק את מה שרואים בה בלבד. ${hint}\nהחזר JSON בלבד במבנה: {"title":"...","category":"...","description":"..."}`;
        const { text, engine } = await runFreeAI(prompt, { imageSrc: imgs[0] || null, expectJson: true });
        const parsed = extractJsonObject(text);
        if (parsed.title) proj.title = parsed.title;
        if (parsed.category) proj.category = parsed.category;
        if (parsed.description) proj.description = parsed.description;
        if (!card.isConnected || !state.isAdmin || state.draftProjects !== list) return;
        stageProject(proj);
        card.querySelectorAll("[data-f]").forEach((inp) => { inp.value = proj[inp.dataset.f] || ""; });
        showToast(`✨ נוצר תיאור באמצעות ${engine}! לחץ 'שמור ופרסם שינויים לענן' לפרסום.`, "success");
      } catch (err) {
        showToast(`❌ ${err.message}`, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "✨ תאר עם AI";
      }
    };

    card.querySelector('[data-toggle-proj]').onclick = () => {
      if (!state.isAdmin) return;
      proj.hidden = !proj.hidden;
      stageProject(proj);
      renderAdminProjectsEditor();
      host.children[idx]?.querySelector('[data-toggle-proj]')?.focus();
    };
    card.querySelectorAll('[data-move]').forEach(btn => {
      const target = idx + Number(btn.dataset.move);
      btn.disabled = target < 0 || target >= list.length;
      btn.setAttribute('aria-label', target < idx ? 'הקדם עבודה' : 'הזז עבודה אחורה');
      btn.onclick = () => {
        if (!state.isAdmin || btn.disabled) return;
        [list[target],list[idx]] = [list[idx],list[target]];
        list.forEach((p,i) => { if (p.order !== i+1) { p.order = i+1; stageProject(p); } });
        renderAdminProjectsEditor();
        host.children[target]?.querySelector('[data-move]:not([disabled])')?.focus();
      };
    });

    host.appendChild(card);
  });
}

function wireContentOrder(card,list,idx,rerender) {
  const head = card.querySelector('.editor-card-head');
  if (!head) return;
  const actions = document.createElement('div');
  actions.className = 'cms-layout-actions';
  for (const [delta,label] of [[-1,'העבר מעלה'],[1,'העבר מטה']]) {
    const next = idx + delta;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'btn btn-outline btn-xs';
    button.textContent = label; button.disabled = next < 0 || next >= list.length;
    button.onclick = () => {
      if (!state.isAdmin || button.disabled) return;
      [list[next],list[idx]] = [list[idx],list[next]];
      const parent = card.parentElement;
      markStudioDirty(true);
      rerender();
      parent.children[next]?.querySelector('button:not([disabled])')?.focus();
    };
    actions.append(button);
  }
  head.append(actions);
  card.querySelector('[data-del]')?.addEventListener('click', () => markStudioDirty(true), {capture:true});
}

function renderAdminServicesAndStats() {
  const sHost = $("admin-services-list");
  if (sHost) {
    sHost.innerHTML = "";
    state.draftConfig.services.forEach((srv, idx) => {
      const card = document.createElement("div");
      card.className = "editor-card";
      card.innerHTML = `
        <div class="editor-card-head">
          <strong>שירות #${idx + 1}</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-xs" data-mv="-1">↑</button>
            <button type="button" class="btn btn-outline btn-xs" data-mv="1">↓</button>
            <button type="button" class="btn btn-outline btn-xs" data-dup title="שכפל">📑</button>
            <button type="button" class="btn btn-ai btn-xs" data-ai-srv>✨ שפר תיאור AI</button>
            <button type="button" class="btn btn-danger-soft btn-xs" data-del>מחק</button>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>שם השירות</label><input data-f="title"></div>
          <div class="form-group">
            <label>אייקון</label>
            <select data-f="icon">
              <option value="layers">גבס / שכבות</option>
              <option value="paint">צבע</option>
              <option value="wrench">אינסטלציה</option>
              <option value="building">השבחת מבנים</option>
              <option value="shield">אחזקת מבנים</option>
              <option value="sun">עבודות חוץ ודקים</option>
            </select>
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0;"><label>תיאור</label><textarea rows="2" data-f="description"></textarea></div>
      `;
      card.querySelectorAll("[data-f]").forEach((inp) => {
        inp.value = srv[inp.dataset.f] || "";
        inp.oninput = () => { srv[inp.dataset.f] = inp.value; };
      });
      card.querySelector("[data-ai-srv]").onclick = async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true; btn.textContent = "✨ מנסח...";
        try {
          const { text, engine } = await runFreeAI(
            `נסח תיאור שירות מקצועי ומשכנע (משפט-שניים, עד 25 מילים) עבור השירות "${srv.title}" באתר של אבי חדד שיפוצים. טיוטה קיימת: "${srv.description || ""}".`
          );
          srv.description = text;
          card.querySelector('[data-f="description"]').value = text;
          showToast(`✨ התיאור שופר (${engine})`, "success");
        } catch (err) {
          showToast(`❌ ${err.message}`, "error");
        } finally {
          btn.disabled = false; btn.textContent = "✨ שפר תיאור AI";
        }
      };
      card.querySelectorAll("[data-mv]").forEach((b) => {
        b.onclick = () => {
          const t = idx + Number(b.dataset.mv);
          if (t < 0 || t >= state.draftConfig.services.length) return;
          [state.draftConfig.services[idx], state.draftConfig.services[t]] = [state.draftConfig.services[t], state.draftConfig.services[idx]];
          markStudioDirty(true); renderAdminServicesAndStats();
        };
      });
      card.querySelector("[data-dup]").onclick = () => {
        const copy = structuredClone(srv); copy.id = `srv-${Date.now()}`; copy.title += " (עותק)";
        state.draftConfig.services.splice(idx + 1, 0, copy);
        markStudioDirty(true); renderAdminServicesAndStats();
      };
      card.querySelector("[data-del]").onclick = () => {
        state.draftConfig.services.splice(idx, 1);
        markStudioDirty(true); renderAdminServicesAndStats();
      };
      wireContentOrder(card,state.draftConfig.services,idx,renderAdminServicesAndStats);
      sHost.appendChild(card);
    });
  }

  const stHost = $("admin-stats-list");
  if (stHost) {
    stHost.innerHTML = "";
    state.draftConfig.stats.forEach((st, idx) => {
      const card = document.createElement("div");
      card.className = "editor-card";
      card.innerHTML = `
        <div class="editor-card-head"><strong>נתון #${idx + 1}</strong><button type="button" class="btn btn-danger-soft btn-xs" data-del>מחק</button></div>
        <div class="form-row">
          <div class="form-group" style="margin-bottom:0;"><label>ערך מובלט</label><input data-f="value"></div>
          <div class="form-group" style="margin-bottom:0;"><label>כיתוב</label><input data-f="label"></div>
        </div>
      `;
      card.querySelectorAll("[data-f]").forEach((inp) => {
        inp.value = st[inp.dataset.f] || "";
        inp.oninput = () => { st[inp.dataset.f] = inp.value; };
      });
      card.querySelector("[data-del]").onclick = () => {
        state.draftConfig.stats.splice(idx, 1);
        renderAdminServicesAndStats();
      };
      wireContentOrder(card,state.draftConfig.stats,idx,renderAdminServicesAndStats);
      stHost.appendChild(card);
    });
  }

  const pHost = $("admin-process-list");
  if (pHost) {
    pHost.innerHTML = "";
    state.draftConfig.process.forEach((pr, idx) => {
      const card = document.createElement("div");
      card.className = "editor-card";
      card.innerHTML = `
        <div class="editor-card-head"><strong>שלב #${idx + 1}</strong><button type="button" class="btn btn-danger-soft btn-xs" data-del>מחק</button></div>
        <div class="form-row">
          <div class="form-group"><label>מספר שלב</label><input data-f="step" dir="ltr"></div>
          <div class="form-group"><label>כותרת השלב</label><input data-f="title"></div>
        </div>
        <div class="form-group" style="margin-bottom:0;"><label>תיאור</label><textarea rows="2" data-f="description"></textarea></div>
      `;
      card.querySelectorAll("[data-f]").forEach((inp) => {
        inp.value = pr[inp.dataset.f] || "";
        inp.oninput = () => { pr[inp.dataset.f] = inp.value; };
      });
      card.querySelector("[data-del]").onclick = () => {
        state.draftConfig.process.splice(idx, 1);
        renderAdminServicesAndStats();
      };
      wireContentOrder(card,state.draftConfig.process,idx,renderAdminServicesAndStats);
      pHost.appendChild(card);
    });
  }

  const wHost = $("admin-why-list");
  if (wHost) {
    wHost.innerHTML = "";
    state.draftConfig.whyUs.forEach((w, idx) => {
      const card = document.createElement("div");
      card.className = "editor-card";
      card.innerHTML = `
        <div class="editor-card-head"><strong>יתרון #${idx + 1}</strong><button type="button" class="btn btn-danger-soft btn-xs" data-del>מחק</button></div>
        <div class="form-group"><label>כותרת</label><input data-f="title"></div>
        <div class="form-group" style="margin-bottom:0;"><label>פירוט</label><textarea rows="2" data-f="description"></textarea></div>
      `;
      card.querySelectorAll("[data-f]").forEach((inp) => {
        inp.value = w[inp.dataset.f] || "";
        inp.oninput = () => { w[inp.dataset.f] = inp.value; };
      });
      card.querySelector("[data-del]").onclick = () => {
        state.draftConfig.whyUs.splice(idx, 1);
        renderAdminServicesAndStats();
      };
      wireContentOrder(card,state.draftConfig.whyUs,idx,renderAdminServicesAndStats);
      wHost.appendChild(card);
    });
  }
}

function renderAdminTrustEditor() {
  const tHost = $("admin-testimonials-list");
  if (tHost) {
    tHost.innerHTML = "";
    state.draftConfig.testimonials.forEach((t, idx) => {
      const card = document.createElement("div");
      card.className = "editor-card";
      card.innerHTML = `
        <div class="editor-card-head">
          <strong>המלצה #${idx + 1}</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-ai btn-xs" data-ai-testim>✨ נסח המלצה AI</button>
            <button type="button" class="btn btn-danger-soft btn-xs" data-del>מחק</button>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>שם הלקוח</label><input data-f="name"></div>
          <div class="form-group"><label>יישוב</label><input data-f="location"></div>
        </div>
        <div class="form-group"><label>סוג העבודה</label><input data-f="project"></div>
        <div class="form-group" style="margin-bottom:0;"><label>ציטוט ההמלצה</label><textarea rows="2" data-f="quote"></textarea></div>
      `;
      card.querySelectorAll("[data-f]").forEach((inp) => {
        inp.value = t[inp.dataset.f] || "";
        inp.oninput = () => { t[inp.dataset.f] = inp.value; };
      });
      card.querySelector("[data-ai-testim]").onclick = async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true; btn.textContent = "✨ מנסח...";
        try {
          const { text, engine } = await runFreeAI(
            `כתוב המלצת לקוח אמיתית וטבעית שנשמעת כמו הודעת וואטסאפ או המלצה כנה מלקוח מרוצה (2-3 משפטים זורמים, בלי סופרלטיבים מזויפים ובלי להמציא פרטים שלא נמסרו) על אבי חדד. עבודה: "${t.project || "שיפוץ"}", יישוב: "${t.location || ""}", דברי הלקוח: "${t.quote || ""}".`
          );
          t.quote = text.replace(/^["״]|["״]$/g, "");
          card.querySelector('[data-f="quote"]').value = t.quote;
          showToast(`✨ ההמלצה נוסחה (${engine})`, "success");
        } catch (err) {
          showToast(`❌ ${err.message}`, "error");
        } finally {
          btn.disabled = false; btn.textContent = "✨ נסח המלצה AI";
        }
      };
      card.querySelector("[data-del]").onclick = () => {
        state.draftConfig.testimonials.splice(idx, 1);
        renderAdminTrustEditor();
      };
      wireContentOrder(card,state.draftConfig.testimonials,idx,renderAdminTrustEditor);
      tHost.appendChild(card);
    });
  }

  const fHost = $("admin-faqs-list");
  if (fHost) {
    fHost.innerHTML = "";
    state.draftConfig.faqs.forEach((f, idx) => {
      const card = document.createElement("div");
      card.className = "editor-card";
      card.innerHTML = `
        <div class="editor-card-head">
          <strong>שאלה #${idx + 1}</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-ai btn-xs" data-ai-faq>✨ נסח תשובה AI</button>
            <button type="button" class="btn btn-danger-soft btn-xs" data-del>מחק</button>
          </div>
        </div>
        <div class="form-group"><label>השאלה</label><input data-f="question"></div>
        <div class="form-group" style="margin-bottom:0;"><label>התשובה</label><textarea rows="2" data-f="answer"></textarea></div>
      `;
      card.querySelectorAll("[data-f]").forEach((inp) => {
        inp.value = f[inp.dataset.f] || "";
        inp.oninput = () => { f[inp.dataset.f] = inp.value; };
      });
      card.querySelector("[data-ai-faq]").onclick = async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true; btn.textContent = "✨ מנסח...";
        try {
          const { text, engine } = await runFreeAI(
            `ענה בצורה ברורה, מקצועית ומרגיעה (2-3 משפטים) על השאלה הנפוצה הבאה באתר של אבי חדד שיפוצים: "${f.question}". תשובה קיימת/רמז: "${f.answer || ""}".`
          );
          f.answer = text;
          card.querySelector('[data-f="answer"]').value = text;
          showToast(`✨ התשובה נוסחה (${engine})`, "success");
        } catch (err) {
          showToast(`❌ ${err.message}`, "error");
        } finally {
          btn.disabled = false; btn.textContent = "✨ נסח תשובה AI";
        }
      };
      card.querySelector("[data-del]").onclick = () => {
        state.draftConfig.faqs.splice(idx, 1);
        renderAdminTrustEditor();
      };
      wireContentOrder(card,state.draftConfig.faqs,idx,renderAdminTrustEditor);
      fHost.appendChild(card);
    });
  }
}

function renderAdminLeads() {
  const host = $("admin-leads-list");
  if (!host) return;
  if (!state.leads.length) {
    host.innerHTML = '<div class="editor-card" style="text-align:center;color:var(--text-muted);">אין עדיין פניות שהושארו דרך הטופס באתר.</div>';
    return;
  }
  host.innerHTML = state.leads.map((l) => {
    const cleanPhone = String(l.phone || "").replace(/\D/g, "");
    const waNum = cleanPhone.startsWith("0") ? `972${cleanPhone.slice(1)}` : cleanPhone;
    const replyUrl = buildWhatsAppUrl(waNum, `שלום ${l.name}, כאן אבי חדד שיפוצים — קיבלתי את הפנייה שלך מהאתר בנוגע ל${l.service || "עבודה"}.`);
    const dateStr = l.createdAt ? new Date(l.createdAt).toLocaleString("he-IL") : "";
    return `
      <div class="lead-card ${l.status === "handled" ? "handled" : ""}">
        <div class="editor-card-head">
          <div>
            <strong>${escapeHtml(l.name)}</strong>
            <span style="margin-inline:8px;color:var(--gold);font-weight:700;" class="ltr-val">${escapeHtml(l.phone)}</span>
            <small style="color:var(--text-muted);">${escapeHtml(dateStr)}</small>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <a href="tel:${escapeHtml(cleanPhone)}" class="btn btn-navy btn-xs">📞 חייג</a>
            <a href="${escapeHtml(replyUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-xs">💬 השב בוואטסאפ</a>
            <button type="button" class="btn btn-outline btn-xs" data-toggle-lead="${escapeHtml(l.id)}" data-next-status="${l.status === "handled" ? "new" : "handled"}">
              ${l.status === "handled" ? "↩️ החזר לחדש" : "✅ סמן כטופל"}
            </button>
            <button type="button" class="btn btn-danger-soft btn-xs" data-del-lead="${escapeHtml(l.id)}">🗑️</button>
          </div>
        </div>
        <div style="font-size:0.92rem;">
          <strong>תחום:</strong> ${escapeHtml(l.service || "-")} | <strong>אזור:</strong> ${escapeHtml(l.city || "לא צוין")}
          ${l.details ? `<p style="margin:6px 0 0;color:var(--text-muted);">${escapeHtml(l.details)}</p>` : ""}
        </div>
      </div>
    `;
  }).join("");

  host.querySelectorAll("[data-toggle-lead]").forEach((btn) => {
    btn.onclick = async () => {
      await setDoc(doc(db, "leads", btn.dataset.toggleLead), { status: btn.dataset.nextStatus }, { merge: true });
    };
  });
  host.querySelectorAll("[data-del-lead]").forEach((btn) => {
    btn.onclick = async () => {
      if (!confirm("למחוק פנייה זו?")) return;
      await deleteDoc(doc(db, "leads", btn.dataset.delLead));
    };
  });
}

// Structured public layout. Only known elements and display options are supported.
const SITE_SECTIONS = Object.freeze({
  top: 'אזור פתיחה', 'site-stats': 'נתונים', services: 'שירותים', projects: 'גלריית עבודות',
  process: 'שלבי עבודה', 'site-why': 'יתרונות', testimonials: 'המלצות', faq: 'שאלות נפוצות', contact: 'יצירת קשר'
});
const NAV_SECTIONS = ['services', 'projects', 'process', 'testimonials', 'faq', 'contact'];
const SURFACES = ['original', 'plain', 'soft', 'navy'];
const LABELS = {
  skipLink: 'קישור דילוג לתוכן', hdrPhoneLabel: 'כיתוב טלפון בכותרת', hdrWaText: 'וואטסאפ בכותרת',
  installPwaText: 'התקנת האפליקציה', heroShareText: 'שיתוף באזור הפתיחה', mobileCallText: 'חיוג בסרגל נייד',
  mobileWaText: 'וואטסאפ בסרגל נייד', contactWaAction: 'פעולת וואטסאפ בכרטיס קשר', footerShareText: 'שיתוף בתחתית',
  'auto:0': 'כותרת שורת טלפון', 'auto:1': 'כותרת שורת וואטסאפ',
  'auto:2': 'כותרת שורת דוא״ל', 'auto:3': 'כותרת שורת אזור שירות',
  'auto:4': 'כותרת שורת שעות פעילות'
};
const humanLabel = (el) => LABELS[el.dataset.cmsText] || el.dataset.cmsDefaultText || el.id;

function safeOrder(value, keys) {
  const known = Array.isArray(value) ? value.filter(k => keys.includes(k)) : [];
  return [...new Set([...known, ...keys])];
}
function objectMap(input) { return input && typeof input === 'object' && !Array.isArray(input) ? input : {}; }
function shortText(input, length = 160) { return typeof input === 'string' ? input.trim().slice(0, length) : ''; }
function structuredImage(input) {
  const src = shortText(input, 360000);
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(src)) return src;
  return httpsUrl(src) || (/^\.\/(?:[\w-]+\/)*[\w.-]+\.(?:jpe?g|png|webp|avif|gif|svg)$/i.test(src) ? src : '');
}
function structuredLink(raw) {
  const value = shortText(raw, 500);
  return (value.startsWith('#') && Object.hasOwn(SITE_SECTIONS, value.slice(1))) ? value : httpsUrl(value);
}
function readLayout(cms) {
  const layout = objectMap(cms.layout);
  return {
    order: safeOrder(layout.order, Object.keys(SITE_SECTIONS)),
    navOrder: safeOrder(layout.navOrder, NAV_SECTIONS),
    surfaces: objectMap(layout.surfaces),
    density: ['compact', 'roomy'].includes(layout.density) ? layout.density : 'original',
    gallery: ['2', '4'].includes(layout.gallery) ? layout.gallery : 'original',
    heroMediaFirst: layout.heroMediaFirst === true,
    footerCentered: layout.footerCentered === true,
    mobileBar: layout.mobileBar !== false,
    serviceOther: shortText(layout.serviceOther) || 'אחר / שיפוץ כללי',
    secondaryTarget: structuredLink(layout.secondaryTarget) || '#projects',
    extraLinks: Array.isArray(layout.extraLinks) ? layout.extraLinks.slice(0, 6) : [],
    panels: Array.isArray(layout.panels) ? layout.panels.slice(0, 6) : []
  };
}
function placeInOrder(parent, order, target) {
  if (!parent) return;
  let cursor = target;
  for (const el of [...order].reverse()) {
    if (!el || el.parentNode !== parent) continue;
    if (el.nextSibling !== cursor && el.nextElementSibling !== cursor) parent.insertBefore(el, cursor);
    cursor = el;
  }
}
function renderStructuredLayout(cms) {
  const layout = readLayout(cms);
  const main = $('main-content');
  main.dataset.density = layout.density;
  main.dataset.gallery = layout.gallery;
  const heroGrid = main.querySelector(".hero-grid");
  const heroMedia = heroGrid.querySelector(".hero-media");
  const heroCopy = heroGrid.querySelector(".hero-copy");
  placeInOrder(heroGrid, layout.heroMediaFirst ? [heroMedia,heroCopy] : [heroCopy,heroMedia], null);
  $('site-footer').dataset.centered = String(layout.footerCentered);
  const mobile = document.querySelector('.mobile-sticky-bar');
  if (mobile) mobile.hidden = !layout.mobileBar;
  document.body.classList.toggle("cms-compact-mobile-footer", !layout.mobileBar);
  const secondary = $('hero-secondary-cta');
  if (secondary) {
    secondary.href = layout.secondaryTarget;
    if (layout.secondaryTarget.startsWith('#')) secondary.hidden = Boolean($(layout.secondaryTarget.slice(1))?.hidden);
    else secondary.hidden = false;
  }
  main.querySelectorAll(':scope > [data-structured-panel]').forEach(el => el.remove());
  placeInOrder(main, layout.order.map($), $('site-extra-panels'));
  for (const key of Object.keys(SITE_SECTIONS)) {
    const choice = layout.surfaces[key];
    $(key).dataset.surface = ["top", "site-stats", "process"].includes(key) && choice === "navy" ? "original" : SURFACES.includes(choice) ? choice : 'original';
  }
  for (const [sel, area] of [['#main-nav', 'header'], ['.footer-links', 'footer']]) {
    const nav = document.querySelector(sel);
    const marker = area === 'footer' ? $('footer-share-btn') : null;
    nav.querySelectorAll('[data-structured-link]').forEach(el => el.remove());
    placeInOrder(nav, layout.navOrder.map(key => nav.querySelector(`a[href="#${key}"]`)), marker);
    for (const [index, item] of layout.extraLinks.entries()) {
      const label = shortText(item?.label), url = structuredLink(item?.url);
      if (!label || !url || item.visible === false || ![area, 'both'].includes(item.area)) continue;
      if (url.startsWith('#') && $(url.slice(1))?.hidden) continue;
      const link = document.createElement('a');
      link.textContent = label;
      link.href = url;
      link.dataset.structuredLink = String(index);
      nav.insertBefore(link, marker);
    }
  }
  const panelHost = $('site-extra-panels');
  panelHost.replaceChildren();
  for (const [index, item] of layout.panels.entries()) {
    const title = shortText(item?.title);
    if (!title || item.visible === false) continue;
    const section = document.createElement('section');
    section.className = 'section cms-extra-panel';
    section.dataset.extraPanelIndex = String(index);
    section.dataset.surface = SURFACES.includes(item.surface) ? item.surface : 'soft';
    const wrap = document.createElement('div');
    wrap.className = 'container cms-extra-panel-inner';
    const text = document.createElement('div');
    const h2 = document.createElement('h2');
    h2.textContent = title;
    text.append(h2);
    if (shortText(item.copy, 1600)) {
      const p = document.createElement('p');
      p.textContent = shortText(item.copy, 1600);
      text.append(p);
    }
    const target = structuredLink(item.url);
    if (target && shortText(item.button) && !(target.startsWith('#') && $(target.slice(1))?.hidden)) {
      const a = document.createElement('a');
      a.className = 'btn btn-primary'; a.href = target; a.textContent = shortText(item.button);
      text.append(a);
    }
    wrap.append(text);
    const image = structuredImage(item.image);
    if (image) {
      const img = document.createElement('img');
      img.alt = shortText(item.alt); img.src = image; img.loading = 'lazy';
      wrap.classList.add('has-image'); wrap.append(img);
    }
    section.append(wrap);
    const placement = Object.hasOwn(SITE_SECTIONS, item.before || '') ? $(item.before) : null;
    if (placement?.parentNode === main) { section.dataset.structuredPanel = ''; main.insertBefore(section, placement); }
    else panelHost.append(section);
  }
}

// Semantic editor targets: edit known content fields, never arbitrary HTML or code.
const visibilityKeys = { 'site-stats':'showStats', services:'showServices', projects:'showProjects', process:'showProcess', 'site-why':'showWhyUs', testimonials:'showTestimonials', faq:'showFaq', contact:'showContact' };
const contactRows = [
  ['contact-phone-link', 'טלפון ישיר', '📞'], ['contact-wa-link', 'וואטסאפ', '💬'],
  ['contact-email-link', 'דוא״ל', '✉️'], ['contact-area', 'אזור שירות', '📍'],
  ['contact-hours', 'שעות פעילות', '🕒']
];
const shareContent = [
  ['shareTitle', '#share-modal h3'], ['shareIntro', '#share-modal .modal-body > p'],
  ['shareCopy', '#share-copy-btn'], ['shareOwner', '#share-mail-owner-btn'],
  ['shareWA', '#share-wa-link'], ['shareTG', '#share-tg-link'],
  ['shareFB', '#share-fb-link'], ['shareMail', '#share-mail-link']
];
const shareDefaults = new Map();
function visualTarget(raw) {
  return raw?.closest?.('[data-visual-edit], [data-live-editable], [data-cms-text]');
}
function configField(label, group, key, opts = {}) {
  return {label, get: () => state.config[group][key] ?? '', set: v => { state.config[group][key] = v; }, ...opts};
}
function overrideField(label, key, fallback, length = 160) {
  return {label, get: () => ensureCms().textOverrides[key] ?? fallback(), set: v => {
    const map = ensureCms().textOverrides;
    const value = shortText(v, length);
    if (value) map[key] = value;
    else delete map[key];
  }};
}
function layoutField(label, key, opts = {}) {
  return {label, get: () => readLayout(state.config.cms)[key], set: v => {
    const cms = ensureCms(); cms.layout = {...objectMap(cms.layout), [key]: v};
  }, ...opts};
}
function listLayoutField(label, group, index, key, opts = {}) {
  return {label, get: () => objectMap(readLayout(state.config.cms)[group][index])[key] ?? '', set: v => {
    const cms = ensureCms();
    const list = readLayout(cms)[group];
    list[index] = {...objectMap(list[index]), [key]: v};
    cms.layout = {...objectMap(cms.layout), [group]: list};
  }, ...opts};
}
function visualRegister(el, label, edit, inspectOnly = false) {
  if (!el) return;
  el.dataset.visualEdit = '';
  visualEditors.set(el, {label, edit: () => {
    if (!state.isAdmin || !state.liveEditMode) return;
    if (el.closest('#share-modal')) closeModal('share-modal');
    edit();
  }, inspectOnly});
}
function visualFields(el, label, fields, inspectOnly = false) {
  visualRegister(el, label, () => openLiveEditDrawer({el, title: label, type:'config', fields: fields()}), inspectOnly);
}
function visualStudio(el, label, tab, inspectOnly = false) {
  visualRegister(el, label, () => { openAdminStudio(); switchAdminTab(tab); }, inspectOnly);
}
function visualPencil(el, ancestor) {
  const name = el.matches('img, [role="button"]') ? 'עריכת תמונה ופרטי העבודה' : 'עריכת תוכן האובייקט';
  visualRegister(el, name, () => {
    const editor = visualEditors.get(ancestor);
    if (editor) editor.edit();
    else ancestor.querySelector(':scope > .live-edit-pencil')?.click();
  }, el.matches('[role="button"]') || Boolean(el.closest('#hero-open-image')));
}
function clearVisualEditors() {
  document.querySelectorAll('[data-visual-edit]').forEach(el => {
    visualEditors.delete(el); el.removeAttribute('data-visual-edit');
  });
  const menu = $('lead-service-edit');
  if (menu) { menu.hidden = true; menu.querySelector('details').open = false; }
  if ($('lead-service')) $('lead-service').hidden = false;
  if ($('menu-edit-tools')) $('menu-edit-tools').hidden = true;
  document.querySelectorAll('[data-visual-tab]').forEach(el => {
    el.removeAttribute('tabindex'); el.removeAttribute('data-visual-tab');
  });
  const label = document.querySelector('label[for="lead-service-edit-toggle"]');
  if (label) label.htmlFor = 'lead-service';
}
function applyVisualLabels(cms) {
  const view = cms.textOverrides || {};
  contactRows.forEach(([id, , icon]) => {
    const el = $(id)?.closest('li')?.querySelector('.contact-list-icon');
    if (el) el.textContent = shortText(view[`contact-icon:${id}`], 25) || icon;
  });
  const emailField = $("share-mail-to");
  if (emailField) emailField.placeholder = shortText(view['visual:shareMailPlaceholder']) || 'מייל הנמען לשליחה (אופציונלי)';
  for (const [id, label] of [['scroll-top-btn','גלילה לראש הדף'], ['scroll-bottom-btn','גלילה לתחתית הדף']]) {
    const el = $(id);
    const text = shortText(view[`visual:${id}`]) || label;
    if (el) { el.title = text; el.setAttribute('aria-label', text); }
  }
  const btn = $('menu-toggle');
  if (btn) updateMenuToggleLabel(btn, btn.getAttribute('aria-expanded') === 'true', view);
  for (const [key, selector] of shareContent) {
    const el = document.querySelector(selector);
    if (!el) continue;
    if (!shareDefaults.has(key)) shareDefaults.set(key, el.textContent);
    el.textContent = shortText(view[`visual:${key}`], 500) || shareDefaults.get(key);
  }
}
function updateMenuToggleLabel(btn, open, overrides = state.config.cms?.textOverrides || {}) {
  const label = shortText(overrides[open ? 'visual:menuClose' : 'visual:menuOpen']) || (open ? 'סגור תפריט' : 'פתח תפריט');
  btn.setAttribute('aria-label', label);
  btn.title = label;
}
function leadOptionField(option) {
  const meta = leadMenuEditors.get(option);
  if (meta?.other) return layoutField('שם אפשרות ״אחר״', 'serviceOther');
  const {key, index} = meta;
  return key ? overrideField('כיתוב אפשרות בטופס (ריק = שם השירות)', key, () => state.config.services[index]?.title || '')
    : {label: 'שם השירות (משמש גם בכרטיס השירות)', get: () => state.config.services[index]?.title || '', set: v => {
      if (state.config.services[index]) state.config.services[index].title = shortText(v);
    }};
}
function refreshLeadMenuEditor() {
  const menu = $('lead-service-edit');
  const select = $('lead-service');
  const details = menu.querySelector('details');
  const label = document.querySelector('label[for="lead-service"], label[for="lead-service-edit-toggle"]');
  // A summary uses aria-labelledby rather than label[for] (summary is not a form control).
  label.id = 'lead-service-label';
  $('lead-service-edit-toggle').setAttribute('aria-labelledby', 'lead-service-label lead-service-edit-value lead-service-edit-hint');
  select.hidden = true;
  menu.hidden = false;
  const openList = $('lead-service-options');
  const active = openList.contains(document.activeElement) ? document.activeElement.dataset.optionIndex : null;
  openList.replaceChildren();
  $('lead-service-edit-value').textContent = select.selectedOptions[0]?.textContent || '';
  visualFields(menu, 'עריכת התפריט ״סוג העבודה״', () => [...select.options].map(leadOptionField));
  visualFields(details, 'עריכת התפריט ״סוג העבודה״', () => [...select.options].map(leadOptionField), true);
  visualFields($('lead-service-edit-toggle'), 'פתחו את הרשימה כדי לערוך אפשרות', () => [...select.options].map(leadOptionField), true);
  const editAll = $('lead-service-edit-all');
  editAll.onclick = () => openLiveEditDrawer({el:menu, title:'עריכת כל אפשרויות סוג העבודה', type:'config', fields: [...select.options].map(leadOptionField)});
  Array.from(select.options).forEach((opt, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'lead-option-edit';
    button.dataset.optionIndex = String(i);
    button.textContent = opt.textContent;
    button.setAttribute('aria-label', `ערוך אפשרות: ${opt.textContent}`);
    const field = leadOptionField(opt);
    const edit = () => openLiveEditDrawer({el:button, title:`עריכת אפשרות ${opt.textContent}`, type:'config', fields:[field]});
    button.onclick = edit;
    visualRegister(button, 'עריכת אפשרות בתפריט', edit);
    openList.append(button);
  });
  if (active !== null) openList.children[Number(active)]?.focus({preventScroll:true});
}
function mountVisualEditors() {
  const all = (sel, fn) => document.querySelectorAll(sel).forEach(fn);
  const one = (sel, name, fields, inspectOnly) => visualFields(document.querySelector(sel), name, fields, inspectOnly);
  const text = (sel, name, group, key, opts) => one(sel, name, () => [configField(name, group, key, opts)]);
  const override = (sel, name, key, fallback, inspectOnly) => one(sel, name, () => [overrideField(name, key, fallback)], inspectOnly);
  const studioTab = (sel, name, tab, inspectOnly) => all(sel, el => visualStudio(el, name, tab, inspectOnly));

  // Contact values target the original business field, not a disconnected text overlay.
  const phone = () => configField('מספר טלפון', 'business', 'phoneDisplay', {dir:'ltr', set: v => {
    state.config.business.phoneDisplay = v.trim(); state.config.business.phoneClean = v.replace(/\D/g, '');
  }});
  const whatsapp = () => [
    configField('מספר וואטסאפ', 'business', 'whatsappNumber', {dir:'ltr', set: v => { state.config.business.whatsappNumber = v.replace(/\D/g, ''); }}),
    configField('הודעה מוכנה', 'business', 'whatsappDefaultMsg', {type:'textarea'})
  ];
  const contactValues = [() => [phone()], whatsapp, () => [configField('כתובת דוא״ל', 'business', 'email', {dir:'ltr'})],
    () => [configField('אזור שירות', 'business', 'serviceArea')], () => [configField('שעות פעילות', 'business', 'workingHours')]];
  contactRows.forEach(([id, title, icon], i) => {
    const val = $(id);
    const row = val.closest('li');
    const label = row.querySelector('.contact-list-text > span');
    const field = () => overrideField('כותרת השורה', label.dataset.cmsText, () => label.dataset.cmsDefaultText);
    const pictogram = () => overrideField('סמל השורה (טקסט או אימוג׳י)', `contact-icon:${id}`, () => icon, 25);
    visualFields(row, title, () => [field(), ...contactValues[i](), pictogram()]);
    visualFields(row.querySelector('.contact-list-icon'), title, () => [pictogram()]);
    visualFields(val, title, i === 1 ? () => [overrideField('כיתוב הקישור', 'contactWaAction', () => val.dataset.cmsDefaultText), ...whatsapp()] : contactValues[i]);
    if (!val.matches('a[href]')) { val.tabIndex = 0; val.dataset.visualTab = ''; }
  });
  for (const [sel, prefix, label] of [['.contact-info-card','contactCard','פרטי התקשרות'], ['.contact-form-card','formCard','הצעת מחיר']]) {
    text(`${sel} > h3`, `כותרת ${label}`, 'sections', `${prefix}Title`);
    const p = document.querySelector(`${sel} > p`);
    if (p?.dataset.cmsText) visualFields(p, `תיאור ${label}`, () => [{...overrideField(`תיאור ${label}`, p.dataset.cmsText, () => p.dataset.cmsDefaultText, 500), type:'textarea'}]);
    else text(`${sel} > p`, `תיאור ${label}`, 'sections', `${prefix}Desc`, {type:'textarea'});
  }
  all('#lead-form [data-cms-placeholder-key]', el => visualFields(el, `עריכת שדה ${document.querySelector(`label[for="${el.id}"]`)?.dataset.cmsDefaultText || ''}`, () => [
    overrideField('טקסט רמז בשדה', el.dataset.cmsPlaceholderKey, () => el.dataset.cmsDefaultPlaceholder, 500)
  ]));
  refreshLeadMenuEditor();
  text('#send-wa-btn', 'כפתור שליחה מהירה בוואטסאפ', 'sections', 'formWaBtnText');
  text('#send-form-btn', 'כפתור השארת פנייה', 'sections', 'formSubmitBtnText');

  // Built-in links keep known anchors. Extra links use the existing validated layout fields.
  const moveOptions = NAV_SECTIONS.map((id, i) => [String(i), `מיקום ${i + 1}`]);
  const navFields = key => [
    {label:'שם קישור', get:() => ensureCms().navLinks[key].label, set:v => { ensureCms().navLinks[key].label = shortText(v) || SITE_SECTIONS[key]; }},
    {label:'הצגת קישור', type:'checkbox', get:() => ensureCms().navLinks[key].visible !== false, set:v => { ensureCms().navLinks[key].visible = v; }},
    {label:'מיקום בתפריט הראשי', type:'select', options:moveOptions, get:() => String(readLayout(state.config.cms).navOrder.indexOf(key)), set:v => {
      const order = readLayout(state.config.cms).navOrder.filter(x => x !== key);
      order.splice(Number(v), 0, key); layoutField('', 'navOrder').set(order);
    }}
  ];
  all('#main-nav a, .footer-links a', el => {
    if (el.hasAttribute('data-structured-link')) {
      const i = Number(el.dataset.structuredLink);
      visualFields(el, 'עריכת קישור נוסף', () => [
        listLayoutField('שם הקישור','extraLinks',i,'label'), listLayoutField('יעד (קישור HTTPS או עוגן באתר)','extraLinks',i,'url',{dir:'ltr'}),
        listLayoutField('הצג קישור','extraLinks',i,'visible',{type:'checkbox',get:() => readLayout(state.config.cms).extraLinks[i]?.visible !== false}),
        listLayoutField('מיקום הקישור','extraLinks',i,'area',{type:'select',options:[['header','תפריט עליון'],['footer','תפריט תחתון'],['both','שניהם']]})
      ]);
      return;
    }
    const key = el.getAttribute('href')?.slice(1);
    if (NAV_SECTIONS.includes(key)) visualFields(el, `קישור בתפריט: ${el.textContent.trim()}`, () => navFields(key));
  });
  studioTab('#main-nav, .footer-links', 'סדר תפריטים וקישורים נוספים', 'panel-layout');
  one('#menu-toggle', 'כפתור פתיחת התפריט', () => [
    overrideField('שם הכפתור כשהתפריט סגור', 'visual:menuOpen', () => 'פתח תפריט'),
    overrideField('שם הכפתור כשהתפריט פתוח', 'visual:menuClose', () => 'סגור תפריט')
  ], true);
  // Keep the hamburger a real toggle; an adjacent pencil opens its own editor on touch.
  const navTools = $('menu-edit-tools');
  navTools.hidden = false;
  navTools.onclick = () => visualEditors.get($('menu-toggle'))?.edit();

  // Sections, cards, pictures, form labels, links and meaningful nested content.
  for (const [id,label] of Object.entries(SITE_SECTIONS)) {
    const visible = visibilityKeys[id];
    visualFields($(id), `אזור ${label}`, () => [
      {label:'רקע האזור',type:'select',options:[['original','ברירת מחדל'],['plain','נקי'],['soft','רך'],...(['top','site-stats','process'].includes(id)?[]:[['navy','כחול כהה']])],
        get:() => $(id).dataset.surface || 'original', set:v => {
          const cms = ensureCms(); cms.layout = {...objectMap(cms.layout), surfaces:{...readLayout(cms).surfaces, [id]:v}};
        }},
      ...(visible ? [{label:'הצג אזור',type:'checkbox',get:() => ensureCms().visibility[visible] !== false,set:v => { ensureCms().visibility[visible] = v; }}] : [])
    ]);
  }
  const sections = {'services':'services','projects':'projects','process':'process','site-why':'why','testimonials':'testimonials','faq':'faq','contact':'contact'};
  for (const [id,key] of Object.entries(sections)) {
    text(`#${id} .section-header .section-eyebrow`, 'כיתוב מעל הכותרת', 'sections', `${key}Eyebrow`);
    text(`#${id} .section-header h2`, 'כותרת האזור', 'sections', `${key}Title`);
    text(`#${id} .section-header p`, 'תיאור האזור', 'sections', `${key}Desc`, {type:'textarea'});
  }
  all('.brand-logo .brand-mark', el => visualRegister(el, 'תמונת לוגו', () => $('cms-brand-icon-input')?.click()));
  for (const [id,key,label] of [['brand-kicker','brandKicker','מיתוג'],['brand-first','brandFirst','שם פרטי'],['brand-last','brandLast','שם משפחה'],['brand-subtitle','subtitle','תת־כותרת']]) text(`#${id}`, label, 'business', key);
  text('#hero-phone-prompt', 'טקסט לפני מספר הטלפון', 'hero', 'phonePrompt');
  for (const id of ['hero-phone-num','header-phone-text']) one(`#${id}`, 'מספר טלפון', () => [phone()]);
  for (const [key,id,title] of [['mobileCallText','mobile-call-btn','כפתור חיוג בנייד'],['mobileWaText','mobile-wa-btn','כפתור וואטסאפ בנייד']]) one(`#${id}`, title, () => [overrideField('כיתוב הכפתור',key,() => $(id).dataset.cmsDefaultText), ...(key === 'mobileCallText' ? [phone()] : whatsapp())]);
  one('#hero-secondary-cta','כפתור משני', () => [configField('כיתוב','hero','secondaryCta'), layoutField('יעד (HTTPS או עוגן)', 'secondaryTarget', {dir:'ltr'})]);
  text('#footer-year','טקסט זכויות יוצרים','business','footerText');
  studioTab('#footer-brand', 'שם העסק ותיאורו', 'panel-business');
  studioTab('.site-announcement-bar', 'פס הודעה', 'panel-design');
  studioTab('#social-links a', 'קישורי רשתות חברתיות', 'panel-business');
  all('.faq-item', el => {
    const i = Number(el.dataset.configIndex);
    for (const [selector,key,label] of [['.faq-question','question','שאלה נפוצה'], ['.faq-answer','answer','תשובה']]) {
      visualFields(el.querySelector(selector), label, () => [{label,type:'textarea',get:() => state.config.faqs[i]?.[key] || '',set:v => { if (state.config.faqs[i]) state.config.faqs[i][key] = v; }}], key === 'question');
    }
  });
  all('.service-card .service-link', el => visualFields(el,'כיתוב קישור הצעת מחיר',() => [{label:'כיתוב הקישור בכל כרטיסי השירותים',get:() => ensureCms().serviceLinkText,set:v => { ensureCms().serviceLinkText = v; }}]));
  all('.service-card .service-icon', el => {
    const idx = [...$('services-grid').children].indexOf(el.closest('.service-card'));
    visualFields(el, 'סמל השירות', () => [{label:'סמל',type:'select',options:[['layers','שכבות'],['paint','צביעה'],['wrench','כלי עבודה'],['building','בניין'],['shield','מגן'],['sun','שמש']],
      get:() => state.config.services[idx]?.icon || 'wrench', set:v => { if (state.config.services[idx]) state.config.services[idx].icon = v; }}]);
  });
  all('.cms-extra-panel', el => {
    const i = Number(el.dataset.extraPanelIndex);
    visualFields(el, 'אזור תוכן נוסף', () => [
      listLayoutField('כותרת','panels',i,'title'), listLayoutField('טקסט','panels',i,'copy',{type:'textarea'}),
      listLayoutField('כיתוב כפתור','panels',i,'button'), listLayoutField('יעד הכפתור','panels',i,'url',{dir:'ltr'}),
      listLayoutField('תמונה','panels',i,'image',{type:'image',allowReset:true}), listLayoutField('תיאור תמונה','panels',i,'alt')
    ]);
  });
  all('.stat-item, .service-card, .project-card, .process-card, .why-card, .testimonial-card, .cms-extra-panel, #hero-showcase', card => {
    card.querySelectorAll('img, h2, h3, p, .btn, .stat-value, .stat-label, .process-step, .project-cat-badge, .project-location, .testimonial-author > *, .hero-card-caption strong, .hero-slide-badge, #hero-slide-location, [role="button"]').forEach(el => {
      if (!el.hasAttribute('data-visual-edit')) visualPencil(el, card);
    });
  });
  all('#hero-open-image', el => visualRegister(el, 'עריכת התמונה המוצגת', () => $('hero-showcase')?.querySelector(':scope > .live-edit-pencil')?.click(), true));
  mountHeroControlEditors();
  one('#theme-toggle-btn','כפתור יום ולילה', () => themeFields(), true);
  for (const [id,label] of [['scroll-top-btn','גלילה לראש הדף'], ['scroll-bottom-btn','גלילה לתחתית הדף']]) {
    override(`#${id}`, 'כיתוב כפתור גלילה', `visual:${id}`, () => label, true);
  }
  ['#header-share-btn','#hero-share-btn','#mobile-share-btn','#footer-share-btn'].forEach(sel => one(sel,'כפתור שיתוף', () => shareFields(), true));
  shareContent.forEach(([k,sel]) => override(sel,'כיתוב בחלון השיתוף',`visual:${k}`, () => shareDefaults.get(k), false));
  visualFields($("share-mail-to"), 'שדה כתובת נמען', () => [overrideField('טקסט רמז', 'visual:shareMailPlaceholder', () => 'מייל הנמען לשליחה (אופציונלי)')]);
  // Legacy label targets are kept stable. Core form/menu toggles stay devices' default elsewhere.
}
function themeFields() {
  return [['gold','צבע מותג','#C69749'],['navy','צבע רקע כהה','#0F2138'],['bgLight','רקע מצב יום','#FFFFFF'],['bgDark','רקע מצב לילה','#0B1320']].map(([key,label,base]) => ({
    label,type:'color',get:() => safeHex(ensureCms().theme[key],base), set:v => { ensureCms().theme[key] = v; }
  }));
}
function shareFields() {
  return [configField('כותרת שנשלחת בשיתוף','business','shareTitle'), configField('טקסט שנשלח בשיתוף','business','shareText',{type:'textarea'}),
    ...shareContent.map(([key]) => overrideField(`חלון שיתוף: ${shareDefaults.get(key) || ''}`, `visual:${key}`, () => shareDefaults.get(key),500))];
}
function mountHeroControlEditors() {
  const interval = () => [{label:'מהירות החלפה (2 עד 20 שניות)', get:() => state.config.hero.slideInterval ?? 4.5, set:v => { state.config.hero.slideInterval = Math.min(20, Math.max(2, Number(v) || 4.5)); }}];
  document.querySelectorAll('#hero-autoplay-btn, .hero-slide-nav, .hero-dot, #hero-slide-counter').forEach(el => visualFields(el, 'עריכת קצב מצגת התמונות', interval, true));
}

function renderAdminLayoutEditor() {
  const host = $('admin-layout-editor');
  if (!host || !state.isAdmin || !state.draftConfig) return;
  const cms = state.draftConfig.cms;
  const model = { ...objectMap(cms.layout), ...readLayout(cms) };
  // Avoid marking existing content as changed merely because a tab was opened.
  const commitLayout = () => { cms.layout = model; markStudioDirty(true); };
  const esc = escapeHtml;
  const input = (name, label, val, { max = 160, dir = 'auto', placeholder = '' } = {}) =>
    `<label class="form-group cms-layout-field"><span>${esc(label)}</span><input data-value="${name}" maxlength="${max}" dir="${dir}" value="${esc(val || '')}" placeholder="${esc(placeholder)}"></label>`;
  const select = (name, label, val, options) =>
    `<label class="form-group cms-layout-field"><span>${esc(label)}</span><select aria-label="${esc(label)}" data-value="${name}">${options.map(([value, text]) => `<option value="${value}" ${value === val ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  const check = (name, label, checked) => `<label class="studio-check-label"><input type="checkbox" data-value="${name}" ${checked ? 'checked' : ''}> ${esc(label)}</label>`;
  const btn = (action, text, disabled = false) => `<button type="button" class="btn btn-outline btn-xs" data-action="${action}" ${disabled ? 'disabled' : ''}>${text}</button>`;
  const arrows = (idx, total) => `<div class="cms-layout-actions">${btn('up','↑ למעלה',idx === 0)}${btn('down','↓ למטה',idx === total - 1)}</div>`;
  const surfaceList = [['original','ברירת מחדל'],['plain','רקע חלק'],['soft','רקע משני'],['navy','כחול כהה']];
  host.innerHTML = `
    <h3 id="layout-editor-heading" tabindex="-1">פריסה, קישורים וטקסטי ממשק</h3>
    <p class="cms-layout-help">השינויים כאן הם טיוטה. לפרסום באתר, לחצו על "שמור ופרסם שינויים לענן". אל תכניסו פרטים פרטיים לתוכן שיוצג לגולשים.</p>
    <div class="editor-card cms-layout-card" data-group="settings">
      <h4>סגנון האתר</h4>
      <div class="form-row">
        ${select('density','ריווח בין חלקי תוכן',model.density,[['original','ברירת מחדל'],['compact','צפוף'],['roomy','מרווח']])}
        ${select('gallery','עמודות גלריה במסך רחב',model.gallery,[['original','3 עמודות'],['2','2 עמודות'],['4','4 עמודות']])}
      </div>
      <div class="studio-check-grid">
        ${check('heroMediaFirst','תמונה לפני הטקסט באזור הפתיחה',model.heroMediaFirst)}
        ${check('footerCentered','מרכז את תוכן התחתית',model.footerCentered)}
        ${check('mobileBar','הצג סרגל פעולות בתחתית בנייד',model.mobileBar)}
      </div>
      ${input('secondaryTarget','יעד כפתור המשנה בפתיחה',model.secondaryTarget,{max:500,dir:'ltr',placeholder:'#projects או https://…'})}
    </div>
    <details class="editor-card cms-layout-card">
      <summary>סדר החלקים והצבע שלהם</summary>
      <p class="cms-layout-help">הסתרה והצגה של חלקים שכבר קיימים נעשית בכרטיס "עיצוב, תפריט והודעה".</p>
      ${model.order.map((key, i) => `<div class="cms-layout-row" data-group="order" data-index="${i}">${select('surface',SITE_SECTIONS[key],model.surfaces[key] || 'original',['top','site-stats','process'].includes(key) ? surfaceList.slice(0,1) : surfaceList)}${arrows(i,model.order.length)}</div>`).join('')}
    </details>
    <details class="editor-card cms-layout-card">
      <summary>סדר תפריט וקישורים נוספים</summary>
      <p class="cms-layout-help">אפשר להוסיף קישור HTTPS או עוגן קיים כמו #contact. קישורים בלי שם ויעד תקין לא יופיעו.</p>
      ${model.navOrder.map((key,i) => `<div class="cms-layout-row" data-group="navOrder" data-index="${i}"><strong>${esc(cms.navLinks[key]?.label || SITE_SECTIONS[key])}</strong>${arrows(i,model.navOrder.length)}</div>`).join('')}
      ${model.extraLinks.map((item,i) => `<div class="cms-layout-item" data-group="extraLinks" data-index="${i}">
        <h5>קישור ${i + 1}</h5><div class="form-row">${input('label','כיתוב הקישור',item?.label)}${input('url','יעד הקישור',item?.url,{max:500,dir:'ltr'})}</div>
        ${select('area','מיקום',item?.area || 'footer',[['header','תפריט ראשי'],['footer','תחתית'],['both','שניהם']])}
        ${check('visible','הצג קישור',item?.visible !== false)}${arrows(i,model.extraLinks.length)}${btn('remove','הסר קישור')}
      </div>`).join('')}
      <div data-group="extraLinks">${btn('add','הוסף קישור',model.extraLinks.length >= 6)}</div>
    </details>
    <details class="editor-card cms-layout-card">
      <summary>חלקי תוכן נוספים</summary>
      <p class="cms-layout-help">עד 6 חלקים, בסוף הדף או לפני אחד החלקים שכבר קיימים. אפשר להוסיף כותרת, מלל, תמונה וקישור, ללא קוד. חלק בלי כותרת לא יופיע.</p>
      ${model.panels.map((item,i) => `<div class="cms-layout-item" data-group="panels" data-index="${i}">
        <h5>חלק נוסף ${i + 1}</h5>
        ${input('title','כותרת',item?.title)}
        <label class="form-group cms-layout-field"><span>מלל</span><textarea data-value="copy" rows="3" maxlength="1600">${esc(item?.copy || '')}</textarea></label>
        <div class="form-row">${input('button','כיתוב כפתור',item?.button)}${input('url','יעד הכפתור',item?.url,{max:500,dir:'ltr'})}</div>
        <div class="form-row">${input('image','כתובת תמונה (אפשר גם להעלות קובץ למטה)',item?.image?.startsWith?.('data:') ? '' : item?.image,{max:500,dir:'ltr',placeholder:item?.image?.startsWith?.('data:') ? 'יש תמונה שהועלתה' : 'https://…'})}${input('alt','תיאור קצר לתמונה לקוראי מסך',item?.alt)}</div>
        <div class="cms-layout-actions"><label class="cms-layout-field"><span>העלה תמונה</span><input class="cms-panel-upload" type="file" accept="image/png,image/jpeg,image/webp"></label>${btn('clearImage','הסר תמונה',!item?.image)}</div>
        ${select('before','מיקום בדף',item?.before || '',[['','אחרי תוכן הדף'],...Object.entries(SITE_SECTIONS).map(([k,label])=>[k,`לפני ${label}`])])}
        ${select('surface','צבע רקע',item?.surface || 'soft',surfaceList)}${check('visible','הצג חלק',item?.visible !== false)}
        ${arrows(i,model.panels.length)}${btn('remove','הסר חלק')}
      </div>`).join('')}
      <div data-group="panels">${btn('add','הוסף חלק תוכן',model.panels.length >= 6)}</div>
    </details>
    <details class="editor-card cms-layout-card" data-group="strings">
      <summary>כיתובים קבועים ומצייני מקום</summary>
      <p class="cms-layout-help">שדה ריק מחזיר לכיתוב המקורי. כותרות תוכן ופעולות הטופס הראשיות נמצאות בכרטיס "פרטים, פתיחה ומלל כללי".</p>
      <div class="form-row">
        ${[...document.querySelectorAll('[data-cms-text],[data-cms-placeholder-key]')].map(el => {
          const key = el.dataset.cmsText || el.dataset.cmsPlaceholderKey;
          const placeholder = el.dataset.cmsDefaultText || el.dataset.cmsDefaultPlaceholder || '';
          return input(esc(key), el.dataset.cmsText ? humanLabel(el) : `מציין מקום: ${placeholder}`, cms.textOverrides[key], {placeholder,max:240});
        }).join('')}
        ${input('layout:other','אפשרות "אחר" בטופס',model.serviceOther)}
      </div>
    </details>`;
  // Keep open disclosure groups and return focus after rebuilding a list.
  function rebuild(anchor, action) {
    const opened = [...host.querySelectorAll('details')].map(d => d.open);
    const group = anchor.dataset.group;
    const index = Number(anchor.dataset.index);
    renderAdminLayoutEditor();
    [...host.querySelectorAll('details')].forEach((d,i) => { d.open = Boolean(opened[i]); });
    const rows = [...host.querySelectorAll('[data-group]')].filter(el => el.dataset.group === group && el.hasAttribute('data-index'));
    const next = action === 'add' ? rows.at(-1) : rows[Math.max(0,Math.min(rows.length-1,index + (action === 'up' ? -1 : action === 'down' ? 1 : 0)))];
    (next?.querySelector('[data-value],button:not([disabled])') || host.querySelector(`[data-group="${group}"] [data-action="add"]`))?.focus();
  }
  const stage = (e) => {
    const field = e.target;
    const key = field.dataset.value;
    const container = field.closest('[data-group]');
    if (!key || !container || state.draftConfig?.cms !== cms || !state.isAdmin) return;
    const group = container.dataset.group;
    const idx = Number(container.dataset.index);
    const value = field.type === 'checkbox' ? field.checked : field.value;
    if (group === 'settings') model[key] = value;
    if (group === 'order') model.surfaces[model.order[idx]] = value;
    if (group === 'extraLinks' || group === 'panels') model[group][idx] = {...objectMap(model[group][idx]), [key]: value};
    if (group === 'strings' && key === 'layout:other') model.serviceOther = value;
    else if (group === 'strings') {
      if (value.trim()) cms.textOverrides[key] = value;
      else delete cms.textOverrides[key];
    }
    if (group !== 'strings' || key === 'layout:other') commitLayout();
    else markStudioDirty(true);
  };
  host.querySelectorAll('[data-value]').forEach(el => { el.addEventListener('input',stage); el.addEventListener('change',stage); });
  host.querySelectorAll('[data-action]').forEach(button => button.onclick = () => {
    if (!state.isAdmin || state.draftConfig?.cms !== cms) return;
    const action = button.dataset.action;
    const row = button.closest('[data-group]');
    const {group} = row.dataset;
    const list = model[group];
    const idx = Number(row.dataset.index);
    if (action === 'add' && list.length < 6) list.push(group === 'panels' ? {title:'',surface:'soft',visible:true} : {label:'',url:'',area:'footer',visible:true});
    if (action === 'remove') list.splice(idx,1);
    if (action === 'clearImage') list[idx] = {...objectMap(list[idx]),image:''};
    if (action === 'up' && idx > 0) [list[idx],list[idx-1]] = [list[idx-1],list[idx]];
    if (action === 'down' && idx + 1 < list.length) [list[idx],list[idx+1]] = [list[idx+1],list[idx]];
    commitLayout(); rebuild(row, action);
  });
  host.querySelectorAll('.cms-panel-upload').forEach(file => file.onchange = async () => {
    if (!file.files[0] || !state.isAdmin) return;
    const row = file.closest('[data-group]');
    const idx = Number(row.dataset.index);
    const item = model.panels[idx];
    file.disabled = true;
    try {
      const image = await compressImageForFirestore(file.files[0], 1000, 140000);
      if (!row.isConnected || !state.isAdmin || state.draftConfig?.cms !== cms || model.panels[idx] !== item) return;
      model.panels[idx] = {...objectMap(item),image};
      commitLayout(); rebuild(row, 'image');
      showToast('התמונה נוספה לטיוטה. יש לפרסם כדי להציג באתר.', 'success');
    } catch { showToast('לא ניתן לקרוא את התמונה.', 'error'); }
    finally { file.disabled = false; file.value = ''; }
  });
}

function renderAdminDesignEditor() {
  const host = $("admin-design-editor");
  if (!host || !state.draftConfig) return;
  const cms = state.draftConfig.cms;
  const th = cms.theme || {};
  const vis = cms.visibility || {};
  const navKeys = ["services", "projects", "process", "testimonials", "faq", "contact"];

  host.innerHTML = `
    <div class="editor-card">
      <h4 style="margin:0 0 10px;">🏷️ לוגו האתר ואייקון (Favicon)</h4>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <img id="ed-logo-preview" src="${escapeHtml(cms.brandIcon || "./icon.svg")}" alt="לוגו" class="studio-logo-preview">
        <div style="flex:1;min-width:200px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="ed-brand-icon-url" dir="ltr" style="flex:1;min-width:150px;" value="${escapeHtml(cms.brandIcon || "./icon.svg")}">
          <button type="button" id="ed-upload-logo-btn" class="btn btn-outline btn-xs">📷 העלה תמונה</button>
          <button type="button" id="ed-reset-logo-btn" class="btn btn-outline btn-xs">↩️ ברירת מחדל</button>
        </div>
      </div>
      <div class="form-group" style="margin-top:12px;">
        <label>טקסט קישור בכרטיסי השירותים</label>
        <input id="ed-service-link-text" value="${escapeHtml(cms.serviceLinkText || "בקשו הצעת מחיר ←")}">
      </div>
      <div class="form-row">
        <div class="form-group" style="margin-bottom:0;">
          <label>כיתוב כפתור "הכל" בסינון העבודות</label>
          <input id="ed-all-cat-label" value="${escapeHtml(cms.allCategoryLabel || "הכל")}">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label>קטגוריית ברירת מחדל לתמונות אוטומטיות</label>
          <input id="ed-default-auto-cat" value="${escapeHtml(cms.defaultAutoCategory || "עבודות מהשטח")}">
        </div>
      </div>
    </div>

    <div class="editor-card">
      <h4 style="margin:0 0 10px;">📢 פס הודעה עליון באתר (מבצעים / עדכונים)</h4>
      <div class="form-row">
        <label class="studio-check-label"><input type="checkbox" id="ed-ann-enabled" ${cms.announcement?.enabled ? "checked" : ""}> הצג פס הודעה בראש האתר</label>
        <select id="ed-ann-tone">
          <option value="gold" ${cms.announcement?.tone === "gold" ? "selected" : ""}>✨ זהב אלגנטי</option>
          <option value="navy" ${cms.announcement?.tone === "navy" ? "selected" : ""}>🔷 כחול כהה וזהב</option>
          <option value="danger" ${cms.announcement?.tone === "danger" ? "selected" : ""}>⚠️ הדגשה אדומה</option>
        </select>
      </div>
      <div class="form-group" style="margin-top:10px;margin-bottom:0;">
        <label>טקסט ההודעה</label>
        <input id="ed-ann-text" placeholder="למשל: זמינות מיידית לעבודות צבע, גבס ודקים — הצעת מחיר במקום!" value="${escapeHtml(cms.announcement?.text || "")}">
      </div>
    </div>

    <div class="editor-card">
      <h4 style="margin:0 0 10px;">🧭 פריטי תפריט הניווט (שמות והצגה/הסתרה)</h4>
      ${navKeys.map((k) => {
        const item = cms.navLinks?.[k] || { label: k, visible: true };
        return `
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap;">
            <label style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:0.85rem;">
              <input type="checkbox" data-nav-vis="${k}" ${item.visible !== false ? "checked" : ""}> הצג
            </label>
            <input style="flex:1;min-width:160px;" data-nav-lbl="${k}" value="${escapeHtml(item.label || "")}">
          </div>
        `;
      }).join("")}
    </div>

    <div class="editor-card">
      <h4 style="margin:0 0 10px;">👁️ הצגה והסתרה של סקציות וכפתורים באתר</h4>
      <div class="studio-check-grid">
        <label class="studio-check-label"><input type="checkbox" data-vis="showHeroShowcase" ${vis.showHeroShowcase !== false ? "checked" : ""}> 🖼️ מצגת עבודות בראש האתר</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showStats" ${vis.showStats !== false ? "checked" : ""}> 📊 קוביות נתוני אמון</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showServices" ${vis.showServices !== false ? "checked" : ""}> 🔧 סקציית שירותים</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showProjects" ${vis.showProjects !== false ? "checked" : ""}> 📷 גלריית עבודות</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showProjectFilters" ${vis.showProjectFilters !== false ? "checked" : ""}> 🏷️ סרגל סינון קטגוריות בגלריה</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showProcess" ${vis.showProcess !== false ? "checked" : ""}> 📋 איך זה עובד (שלבים)</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showWhyUs" ${vis.showWhyUs !== false ? "checked" : ""}> 💎 למה לבחור בנו</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showTestimonials" ${vis.showTestimonials !== false ? "checked" : ""}> ⭐ המלצות לקוחות</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showFaq" ${vis.showFaq !== false ? "checked" : ""}> ❓ שאלות נפוצות</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showContact" ${vis.showContact !== false ? "checked" : ""}> 📞 אזור יצירת קשר וטופס</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showFloatingWa" ${vis.showFloatingWa !== false ? "checked" : ""}> 💬 כפתור וואטסאפ צף</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showShareBtns" ${vis.showShareBtns !== false ? "checked" : ""}> 📤 כפתורי שיתוף האתר</label>
        <label class="studio-check-label"><input type="checkbox" data-vis="showInstallPwa" ${vis.showInstallPwa !== false ? "checked" : ""}> 📲 כפתור התקנת אפליקציה</label>
      </div>
    </div>

    <div class="editor-card">
      <div class="editor-card-head">
        <h4 style="margin:0;">🎨 צבעים, גופן ועיגול פינות</h4>
        <button type="button" id="ed-reset-theme-btn" class="btn btn-danger-soft btn-xs">↩️ אפס עיצוב</button>
      </div>
      <div class="studio-color-grid" style="margin-bottom:12px;">
        <label class="studio-color-box"><span>צבע מותג ראשי (זהב)</span><input type="color" id="ed-col-gold" value="${escapeHtml(th.gold || "#C69749")}"></label>
        <label class="studio-color-box"><span>צבע כותרת/רקע כהה (כחול)</span><input type="color" id="ed-col-navy" value="${escapeHtml(th.navy || "#0F2138")}"></label>
        <label class="studio-color-box"><span>רקע מצב יום</span><input type="color" id="ed-col-bg-l" value="${escapeHtml(th.bgLight || "#FFFFFF")}"></label>
        <label class="studio-color-box"><span>רקע מצב לילה</span><input type="color" id="ed-col-bg-d" value="${escapeHtml(th.bgDark || "#0B1320")}"></label>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>עיגול פינות כרטיסים: <strong id="ed-rad-val">${Number(th.radius || 16)}px</strong></label>
          <input type="range" id="ed-radius" min="6" max="30" value="${Number(th.radius || 16)}" style="width:100%;accent-color:var(--gold);">
        </div>
        <div class="form-group">
          <label>גודל טקסט כללי: <strong id="ed-font-val">${Number(th.fontScale || 100)}%</strong></label>
          <input type="range" id="ed-font-scale" min="85" max="120" value="${Number(th.fontScale || 100)}" style="width:100%;accent-color:var(--gold);">
        </div>
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label>CSS מהגרסה הקודמת. נשמר כטקסט בלבד ואינו מופעל באתר.</label>
        <textarea id="ed-custom-css" rows="5" class="studio-code-area" style="min-height:110px;" placeholder="/* למשל: .service-card { border-width: 2px; } */">${escapeHtml(th.customCss || "")}</textarea>
      </div>
    </div>

    <div class="editor-card">
      <div class="editor-card-head">
        <h4 style="margin:0;">💬 עיצוב אייקון הוואטסאפ הצף (פינה שמאלית למטה)</h4>
        <button type="button" id="ed-reset-fwa-btn" class="btn btn-outline btn-xs">↩️ איפוס למקורי</button>
      </div>
      <div class="form-row">
        <label class="studio-color-box"><span>צבע הכפתור הצף</span><input type="color" id="ed-fwa-color" value="${escapeHtml(cms.floatingWa?.bgColor || "#25D366")}"></label>
        <div class="form-group" style="margin-bottom:0;">
          <label>כיתוב מרחף (Tooltip)</label>
          <input id="ed-fwa-label" value="${escapeHtml(cms.floatingWa?.label || "שלח הודעה בוואטסאפ לאבי חדד")}">
        </div>
      </div>
      <div class="form-group" style="margin-top:10px;margin-bottom:0;">
        <label>קישור לאייקון מותאם (ריק = אייקון וואטסאפ המקורי)</label>
        <input id="ed-fwa-icon" dir="ltr" placeholder="ריק = אייקון וואטסאפ המקורי" value="${escapeHtml(cms.floatingWa?.customIcon || "")}">
      </div>
    </div>

    <div class="editor-card">
      <div class="editor-card-head" style="margin-bottom:0;">
        <span>🎯 טקסטים ותוויות שנערכו בלחיצה ישירה: <strong>${Object.keys(cms.textOverrides || {}).length}</strong></span>
        <button type="button" id="ed-clear-overrides-btn" class="btn btn-danger-soft btn-xs">↩️ אפס שינויי טקסט חופשי</button>
      </div>
    </div>
  `;

  const syncDesignDraft = () => {
    cms.brandIcon = ($("ed-brand-icon-url")?.value || "").trim() || "./icon.svg";
    if ($("ed-logo-preview")) $("ed-logo-preview").src = cms.brandIcon;
    cms.serviceLinkText = ($("ed-service-link-text")?.value || "").trim() || "בקשו הצעת מחיר ←";
    cms.allCategoryLabel = ($("ed-all-cat-label")?.value || "").trim() || "הכל";
    cms.defaultAutoCategory = ($("ed-default-auto-cat")?.value || "").trim() || "עבודות מהשטח";
    cms.announcement = {
      enabled: Boolean($("ed-ann-enabled")?.checked),
      tone: $("ed-ann-tone")?.value || "gold",
      text: ($("ed-ann-text")?.value || "").trim()
    };
    navKeys.forEach((k) => {
      cms.navLinks[k] = {
        visible: Boolean(host.querySelector(`[data-nav-vis="${k}"]`)?.checked),
        label: (host.querySelector(`[data-nav-lbl="${k}"]`)?.value || "").trim() || k
      };
    });
    host.querySelectorAll("[data-vis]").forEach((cb) => {
      cms.visibility[cb.dataset.vis] = cb.checked;
    });
    cms.theme = {
      gold: $("ed-col-gold")?.value || "#C69749",
      navy: $("ed-col-navy")?.value || "#0F2138",
      bgLight: $("ed-col-bg-l")?.value || "#FFFFFF",
      bgDark: $("ed-col-bg-d")?.value || "#0B1320",
      radius: Number($("ed-radius")?.value) || 16,
      fontScale: Number($("ed-font-scale")?.value) || 100,
      customCss: $("ed-custom-css")?.value || ""
    };
    cms.floatingWa = {
      bgColor: $("ed-fwa-color")?.value || "#25D366",
      label: ($("ed-fwa-label")?.value || "").trim() || "שלח הודעה בוואטסאפ לאבי חדד",
      customIcon: ($("ed-fwa-icon")?.value || "").trim()
    };
    if ($("ed-rad-val")) $("ed-rad-val").textContent = `${cms.theme.radius}px`;
    if ($("ed-font-val")) $("ed-font-val").textContent = `${cms.theme.fontScale}%`;
    applyCmsTheme(cms.theme);
    markStudioDirty(true);
  };

  host.querySelectorAll("input, select, textarea").forEach((el) => {
    el.addEventListener("input", syncDesignDraft);
    el.addEventListener("change", syncDesignDraft);
  });

  $("ed-upload-logo-btn").onclick = () => $("cms-brand-icon-input")?.click();
  $("ed-reset-logo-btn").onclick = () => {
    $("ed-brand-icon-url").value = "./icon.svg";
    syncDesignDraft();
  };
  $("ed-reset-theme-btn").onclick = () => {
    cms.theme = structuredClone(DEFAULT_SITE_CONFIG.cms.theme);
    applyCmsTheme(cms.theme);
    markStudioDirty(true);
    renderAdminDesignEditor();
  };
  $("ed-reset-fwa-btn").onclick = () => {
    cms.floatingWa = { bgColor: "#25D366", label: "שלח הודעה בוואטסאפ לאבי חדד", customIcon: "" };
    markStudioDirty(true);
    renderAdminDesignEditor();
  };
  $("ed-clear-overrides-btn").onclick = () => {
    cms.textOverrides = {};
    markStudioDirty(true);
    renderAdminDesignEditor();
    showToast("↩️ שינויי הטקסט החופשי אופסו בטיוטה — לחץ שמור ופרסם");
  };
}

function renderAdminFirebaseEditor() {
  const host = $("admin-firebase-editor");
  if (!host || !state.draftConfig) return;
  const cms = state.draftConfig.cms;
  const cc = cms.customCode || { enabled: true, htmlTop: "", htmlBottom: "", js: "" };
  const fbCfg = getActiveFirebaseConfig();
  const projectId = fbCfg?.projectId || "hadad-360";
  const defaultAdmins = (ADMIN_EMAILS || []).join(", ");

  const buildRules = (csv) => {
    const list = [...new Set(String(csv || defaultAdmins).split(/[\s,;]+/)
      .map(s => s.trim().toLowerCase()).filter(s => /^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s)))];
    return `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.token.email_verified == true &&
        request.auth.token.email is string && request.auth.token.email.lower() in ${JSON.stringify(list)};
    }
    function validLead() {
      let d = request.resource.data;
      let fields = ['name', 'phone', 'service', 'city', 'details', 'status', 'createdAt'];
      return d.keys().hasOnly(fields) && d.keys().hasAll(fields) &&
        d.name is string && d.name.size() >= 2 && d.name.size() <= 100 &&
        d.phone is string && d.phone.size() >= 7 && d.phone.size() <= 30 &&
        d.service is string && d.service.size() <= 180 &&
        d.city is string && d.city.size() <= 120 && d.details is string && d.details.size() <= 2000 &&
        d.status == 'new' && d.createdAt is string && d.createdAt.size() == 24;
    }
    match /siteConfig/main { allow read: if true; allow write: if isAdmin(); }
    match /projects/{docId} { allow read: if true; allow write: if isAdmin(); }
    match /leads/{docId} { allow create: if validLead(); allow read, update, delete: if isAdmin(); }
    match /adminSecrets/aiConfig { allow read, write: if isAdmin(); }
  }
}`;
  };

  host.innerHTML = `
    <div class="editor-card">
      <h4 style="margin:0 0 8px;">🔥 עורך מסמכי Firebase Firestore חי (עריכה ישירה בענן)</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <select id="fb-doc-sel" style="flex:1;min-width:210px;">
          <option value="siteConfig::main">🌐 siteConfig / main (כל הגדרות ותוכן האתר)</option>
          <option value="adminSecrets::aiConfig">🔐 adminSecrets / aiConfig (מפתחות AI)</option>
        </select>
        <button type="button" id="fb-load-doc-btn" class="btn btn-outline btn-xs">⬇️ טען מ-Firebase</button>
        <button type="button" id="fb-scan-all-btn" class="btn btn-outline btn-xs">🔄 טען גם פרויקטים ופניות</button>
      </div>
      <div id="fb-doc-meta" style="font-size:0.8rem;font-weight:700;color:var(--gold);margin-bottom:6px;"></div>
      <textarea id="fb-doc-area" class="studio-code-area" placeholder="לחץ 'טען מ-Firebase' כדי לערוך את המסמך ישירות בענן..."></textarea>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
        <button type="button" id="fb-save-doc-btn" class="btn btn-primary btn-xs">🔥 שמור ישירות ל-Firebase</button>
        <button type="button" id="fb-fmt-doc-btn" class="btn btn-outline btn-xs">✨ סדר פורמט</button>
        <button type="button" id="fb-copy-doc-btn" class="btn btn-outline btn-xs">📋 העתק</button>
        <button type="button" id="fb-del-doc-btn" class="btn btn-danger-soft btn-xs">🗑️ מחק מסמך</button>
      </div>
    </div>

    <div class="editor-card">
      <h4 style="margin:0 0 8px;">⚡ ארכיון קוד מותאם (HTML ו-JavaScript)</h4>
      <p style="margin:0 0 10px;font-size:0.84rem;color:var(--text-muted);">
        הקוד הישן נשמר כטקסט בלבד ולא רץ אצל מבקרים או מנהלים. שינוי קוד מצריך בדיקת בעל האתר ופרסום מסודר מקבצי האתר.
      </p>
      <label class="studio-check-label" style="margin-bottom:10px;">
        <input type="checkbox" id="ed-cc-enabled" disabled ${cc.enabled !== false ? "checked" : ""}> מצב ההפעלה שנשמר בגרסה הקודמת
      </label>
      <div class="form-group">
        <label>HTML מותאם בראש הדף (מעל אזור הפתיחה)</label>
        <textarea id="ed-cc-top" rows="3" class="studio-code-area" style="min-height:80px;">${escapeHtml(cc.htmlTop || "")}</textarea>
      </div>
      <div class="form-group">
        <label>HTML מותאם בתחתית הדף (מעל הפוטר)</label>
        <textarea id="ed-cc-bottom" rows="3" class="studio-code-area" style="min-height:80px;">${escapeHtml(cc.htmlBottom || "")}</textarea>
      </div>
      <div class="form-group">
        <label>JavaScript מהגרסה הקודמת (טקסט בלבד)</label>
        <textarea id="ed-cc-js" rows="4" class="studio-code-area" style="min-height:100px;">${escapeHtml(cc.js || "")}</textarea>
      </div>
    </div>

    <div class="editor-card">
      <h4 style="margin:0 0 10px;">⚙️ הגדרות חיבור Firebase (<code>firebase-config.js</code>) וחוקי <code>firestore.rules</code></h4>
      <div class="form-group">
        <label>Firebase Config JSON (נשמר בדפדפן ודורס ברירת מחדל)</label>
        <textarea id="ed-fb-cfg" rows="4" class="studio-code-area" style="min-height:105px;">${escapeHtml(JSON.stringify(fbCfg, null, 2))}</textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
          <button type="button" id="ed-fb-cfg-save" class="btn btn-outline btn-xs">💾 שמור Config והתחבר מחדש</button>
          <button type="button" id="ed-fb-cfg-reset" class="btn btn-outline btn-xs">↩️ אפס לברירת מחדל</button>
        </div>
      </div>
      <div class="form-group">
        <label>מיילים של מנהלים ל-<code>firestore.rules</code></label>
        <input id="ed-rules-emails" dir="ltr" value="${escapeHtml(defaultAdmins)}">
      </div>
      <div class="form-group">
        <label>תבנית <code>firestore.rules</code> לבדיקה לפני פרסום. אין להחליף חוקים קיימים בלי לבדוק הרשאות חופפות ונתיבים נוספים.</label>
        <textarea id="ed-rules-out" rows="6" class="studio-code-area" style="min-height:135px;">${escapeHtml(buildRules(defaultAdmins))}</textarea>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" id="ed-rules-copy" class="btn btn-outline btn-xs">📋 העתק Rules</button>
        <a href="https://console.firebase.google.com/project/${encodeURIComponent(projectId)}/firestore/rules" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-xs">🔗 פתח Rules ב-Firebase Console ↗</a>
        <a href="https://console.firebase.google.com/project/${encodeURIComponent(projectId)}/firestore/data" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">📂 פתח Firestore Data ↗</a>
      </div>
    </div>
  `;

  const syncCustomCode = () => {
    cms.customCode = {
      enabled: Boolean($("ed-cc-enabled")?.checked),
      htmlTop: $("ed-cc-top")?.value || "",
      htmlBottom: $("ed-cc-bottom")?.value || "",
      js: $("ed-cc-js")?.value || ""
    };
    markStudioDirty(true);
  };
  ["ed-cc-enabled", "ed-cc-top", "ed-cc-bottom", "ed-cc-js"].forEach((id) => {
    $(id)?.addEventListener("input", syncCustomCode);
    $(id)?.addEventListener("change", syncCustomCode);
  });
  const loadDoc = async () => {
    if (!db || !state.isAdmin) return;
    const [col, id] = ($("fb-doc-sel").value || "").split("::");
    if (!col || !id) return;
    $("fb-doc-meta").textContent = "⏳ טוען מ-Firebase...";
    try {
      const snap = await getDoc(doc(db, col, id));
      if (!snap.exists()) {
        $("fb-doc-area").value = "{}";
        $("fb-doc-meta").textContent = `ℹ️ המסמך ${col}/${id} לא קיים עדיין בענן.`;
        return;
      }
      const txt = JSON.stringify(snap.data(), null, 2);
      const kb = (new Blob([txt]).size / 1024).toFixed(1);
      $("fb-doc-area").value = txt;
      $("fb-doc-meta").textContent = `✅ נטען: ${col}/${id} • משקל: ${kb} KB / 1000 KB`;
    } catch (err) {
      $("fb-doc-meta").textContent = `❌ שגיאה: ${err.message}`;
    }
  };
  $("fb-load-doc-btn").onclick = loadDoc;
  $("fb-doc-sel").onchange = loadDoc;
  $("fb-scan-all-btn").onclick = async () => {
    if (!db || !state.isAdmin) return;
    try {
      const [pSnap, lSnap] = await Promise.all([getDocs(collection(db, "projects")), getDocs(collection(db, "leads"))]);
      const sel = $("fb-doc-sel");
      sel.innerHTML = `<option value="siteConfig::main">🌐 siteConfig / main</option><option value="adminSecrets::aiConfig">🔐 adminSecrets / aiConfig</option>` +
        pSnap.docs.map((d) => `<option value="projects::${escapeHtml(d.id)}">🖼️ projects / ${escapeHtml(d.data()?.title || d.id)}</option>`).join("") +
        lSnap.docs.map((d) => `<option value="leads::${escapeHtml(d.id)}">📩 leads / ${escapeHtml(d.data()?.name || d.id)}</option>`).join("");
      showToast(`✅ נטענו ${pSnap.size} עבודות ו-${lSnap.size} פניות`, "success");
    } catch (err) { showToast(`❌ ${err.message}`, "error"); }
  };
  $("fb-fmt-doc-btn").onclick = () => {
    try {
      const p = JSON.parse($("fb-doc-area").value);
      $("fb-doc-area").value = JSON.stringify(p, null, 2);
      $("fb-doc-meta").textContent = `✅ JSON תקין • ${(new Blob([$("fb-doc-area").value]).size / 1024).toFixed(1)} KB`;
    } catch (err) { $("fb-doc-meta").textContent = `❌ שגיאת JSON: ${err.message}`; }
  };
  $("fb-copy-doc-btn").onclick = () => navigator.clipboard.writeText($("fb-doc-area").value).then(() => showToast("📋 הועתק!", "success")).catch(() => {});
  $("fb-save-doc-btn").onclick = async () => {
    const [col, id] = ($("fb-doc-sel").value || "").split("::");
    if (!col || !id || !db || !state.isAdmin) return;
    try {
      const parsed = JSON.parse($("fb-doc-area").value);
      const bytes = new Blob([JSON.stringify(parsed)]).size;
      if (bytes > 980000) throw new Error(`חריגה ממגבלת 1MB (${(bytes / 1024).toFixed(1)} KB)`);
      if (!confirm(`לשמור ישירות למסמך ${col}/${id} ב-Firebase?`)) return;
      await setDoc(doc(db, col, id), parsed);
      $("fb-doc-meta").textContent = `🔥 נשמר ישירות ב-Firebase (${col}/${id}) ✓`;
      showToast(`🔥 ${col}/${id} עודכן ישירות ב-Firebase!`, "success");
      if (col === "siteConfig" && id === "main") {
        state.draftConfig = mergeSiteConfig(parsed);
      }
    } catch (err) {
      $("fb-doc-meta").textContent = `❌ ${err.message}`;
      showToast(`❌ ${err.message}`, "error");
    }
  };
  $("fb-del-doc-btn").onclick = async () => {
    const [col, id] = ($("fb-doc-sel").value || "").split("::");
    if (!col || !id || col === "siteConfig") return showToast("⚠️ לא ניתן למחוק את siteConfig/main", "error");
    if (!confirm(`למחוק לצמיתות את ${col}/${id} מ-Firebase?`)) return;
    await deleteDoc(doc(db, col, id));
    $("fb-doc-area").value = "";
    showToast(`🗑️ ${col}/${id} נמחק מ-Firebase`, "success");
  };

  $("ed-fb-cfg-save").onclick = () => {
    try {
      const p = JSON.parse($("ed-fb-cfg").value.trim());
      if (!p.apiKey || !p.projectId) throw new Error("חסר apiKey או projectId");
      localStorage.setItem("hadad360_firebase_cfg_v1", JSON.stringify(p));
      showToast("✅ Config נשמר — מרענן...", "success");
      setTimeout(() => location.reload(), 600);
    } catch (err) { showToast(`❌ ${err.message}`, "error"); }
  };
  $("ed-fb-cfg-reset").onclick = () => {
    localStorage.removeItem("hadad360_firebase_cfg_v1");
    showToast("↩️ אופס לברירת המחדל — מרענן...");
    setTimeout(() => location.reload(), 500);
  };
  $("ed-rules-emails").oninput = (e) => { $("ed-rules-out").value = buildRules(e.target.value); };
  $("ed-rules-copy").onclick = () => navigator.clipboard.writeText($("ed-rules-out").value).then(() => showToast("📋 קוד firestore.rules הועתק!", "success")).catch(() => {});
  setTimeout(loadDoc, 60);
}

function renderAdminJsonEditor() {
  const host = $("admin-json-editor");
  if (!host || !state.draftConfig) return;
  host.innerHTML = `
    <div class="editor-card">
      <h4 style="margin:0 0 8px;">🧬 עורך JSON מלא (שליטה ב-100% בכל נתוני האתר)</h4>
      <textarea id="ed-raw-json" class="studio-code-area" style="min-height:320px;">${escapeHtml(JSON.stringify(state.draftConfig, null, 2))}</textarea>
      <div id="ed-raw-json-status" style="font-size:0.82rem;font-weight:700;margin-top:6px;"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
        <button type="button" id="ed-json-apply-btn" class="btn btn-primary btn-xs">✅ החל JSON לטיוטה</button>
        <button type="button" id="ed-json-fmt-btn" class="btn btn-outline btn-xs">✨ סדר פורמט</button>
        <button type="button" id="ed-json-copy-btn" class="btn btn-outline btn-xs">📋 העתק</button>
        <button type="button" id="ed-json-rollback-btn" class="btn btn-outline btn-xs" ${state.lastJsonRollback ? "" : "hidden"}>↩️ שחזר גרסה קודמת</button>
      </div>
    </div>
  `;
  $("ed-json-fmt-btn").onclick = () => {
    try {
      $("ed-raw-json").value = JSON.stringify(JSON.parse($("ed-raw-json").value), null, 2);
      $("ed-raw-json-status").textContent = "✅ JSON תקין";
      $("ed-raw-json-status").style.color = "#22C55E";
    } catch (err) {
      $("ed-raw-json-status").textContent = `❌ ${err.message}`;
      $("ed-raw-json-status").style.color = "#EF4444";
    }
  };
  $("ed-json-copy-btn").onclick = () => navigator.clipboard.writeText($("ed-raw-json").value).then(() => showToast("📋 הועתק!", "success")).catch(() => {});
  $("ed-json-apply-btn").onclick = () => {
    try {
      const parsed = JSON.parse($("ed-raw-json").value);
      state.lastJsonRollback = structuredClone(state.draftConfig);
      state.draftConfig = mergeSiteConfig(parsed);
      markStudioDirty(true);
      populateBusinessForm();
      renderAdminSectionsEditor();
      renderAdminServicesAndStats();
      renderAdminTrustEditor();
      renderAdminDesignEditor();
      renderAdminJsonEditor();
      showToast("✅ ה-JSON הוחל לטיוטה — לחץ 'שמור ופרסם לענן' לפרסום!", "success");
    } catch (err) {
      $("ed-raw-json-status").textContent = `❌ ${err.message}`;
      $("ed-raw-json-status").style.color = "#EF4444";
    }
  };
  $("ed-json-rollback-btn").onclick = () => {
    if (!state.lastJsonRollback) return;
    state.draftConfig = structuredClone(state.lastJsonRollback);
    state.lastJsonRollback = null;
    renderAdminJsonEditor();
    showToast("↩️ הגרסה הקודמת שוחזרה לטיוטה");
  };
}

async function saveAllConfigToCloud() {
  if (!db || !state.isAdmin || !state.draftConfig) return;
  if (!navigator.onLine || !state.studioCloudReady || !state.studioProjectsReady) {
    showToast('ממתינים לנתונים עדכניים מהענן. הטיוטה לא נשלחה. אפשר לנסות שוב אחרי חיבור וסנכרון.', 'error');
    return;
  }
  if (new Blob([JSON.stringify(state.draftConfig)]).size > 980000) {
    showToast("⚠️ הגדרות האתר חורגות ממגבלת 1MB בענן (לרוב בגלל תמונת לוגו/פתיחה כבדה) — הקטן תמונה ונסה שוב.", "error");
    return;
  }
  const btn = $("save-all-config-btn");
  const studio = $("admin-studio-modal");
  const body = studio.querySelector('.modal-body');
  studio.setAttribute("aria-busy", "true");
  body.inert = true;
  $("discard-studio-btn").disabled = true;
  btn.disabled = true;
  btn.textContent = "שומר לענן...";
  setCloudStatus("syncing", "שומר את כל השינויים...");
  try {
    const committedConfig = structuredClone(state.draftConfig);
    const uid = state.user.uid;
    const baseConfig = state.studioBaseConfig;
    const baseProjects = state.studioBaseProjects;
    const cfgChanged = canonicalContent(committedConfig) !== baseConfig;
    const filterProjects = (p) => p._dirty;
    const studioProjects = state.draftProjects || [];
    const seedPackaged = baseProjects.size === 0 && studioProjects.some(filterProjects);
    const writes = studioProjects.map((p,i) => ({p,i})).filter(({p}) => p._dirty || (seedPackaged && !p.isAutoDetected));
    const pending = writes.map(({p,i}) => ({id:String(p.id),data:projectPayload(p,i+1)}));
    if (pending.length > 150) throw new Error('יותר מדי עבודות לפרסום אחד. פרסמו בקבוצות קטנות יותר.');
    const bytes = pending.reduce((total,x) => total + new Blob([JSON.stringify(x.data)]).size, 0);
    if (bytes > 7000000) throw new Error('הפרסום כולל יותר מדי תמונות בבת אחת. חלקו אותו לפעולות קטנות יותר.');
    const ref = doc(db, 'siteConfig', 'main');
    await runTransaction(db, async tx => {
      if (!state.isAdmin || state.user?.uid !== uid) throw new Error('חשבון הניהול השתנה.');
      if (cfgChanged) {
        const current = await tx.get(ref);
        if (canonicalContent(mergeSiteConfig(current.exists() ? current.data() : {})) !== baseConfig)
          throw new Error('תוכן האתר השתנה בענן. הטיוטה נשארה פתוחה. שמרו עותק שלה לפני טעינה מחדש.');
      }
      const docsToWrite = await Promise.all(pending.map(async ({id,data}) => {
        const projectRef = doc(db,'projects',id);
        const current = await tx.get(projectRef);
        const known = baseProjects.get(id);
        const {id: _storedId, ...currentFields} = current.exists() ? current.data() : {};
        if ((current.exists() ? canonicalContent(currentFields) : undefined) !== known)
          throw new Error('אחת העבודות השתנתה בענן. הטיוטה נשארה פתוחה.');
        return {ref:projectRef,data};
      }));
      if (!state.isAdmin || state.user?.uid !== uid) throw new Error('חשבון הניהול השתנה.');
      if (cfgChanged) tx.set(ref,committedConfig);
      for (const x of docsToWrite) tx.set(x.ref,x.data,{merge:true});
    });
    if (!state.isAdmin || state.user?.uid !== uid) return;
    if (cfgChanged) {
      state.config = mergeSiteConfig(committedConfig);
      state.studioBaseConfig = canonicalContent(mergeSiteConfig(state.config));
      renderAllPublicSections();
    }
    for (const {id,data} of pending) {
      const before = state.cloudProjects.find(p => String(p.id) === id);
      const merged = {...before,...data,id};
      const {id: _id,...fields} = merged;
      state.studioBaseProjects.set(id, canonicalContent(fields));
    }
    studioProjects.forEach(p => { delete p._dirty; });
    markStudioDirty(false);
    setCloudStatus("online", "מסונכרן לענן ✓");
    showToast("✅ כל השינויים והתמונות נשמרו ופורסמו באתר!", "success");
  } catch (err) {
    setCloudStatus("error", "שגיאת שמירה");
    showToast(`❌ השמירה נכשלה: ${err.message}`, "error");
  } finally {
    body.inert = false;
    studio.removeAttribute("aria-busy");
    $("discard-studio-btn").disabled = false;
    btn.disabled = false;
    if (studio === topDialog() && document.activeElement === document.body) btn.focus();
    btn.textContent = "💾 שמור ופרסם שינויים לענן";
  }
}

async function seedDefaultDataToCloud() {
  if (!db || !state.isAdmin) return;
  if (!confirm("להעלות את כל נתוני הפתיחה ו-3 עבודות הבסיס אל Cloud Firestore?")) return;
  setCloudStatus("syncing", "מעלה נתוני פתיחה...");
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, "siteConfig", "main"), DEFAULT_SITE_CONFIG);
    DEFAULT_PROJECTS.forEach((p) => {
      const { id, ...rest } = p;
      batch.set(doc(db, "projects", id), rest);
    });
    await batch.commit();
    setCloudStatus("online", "מסונכרן לענן ✓");
    showToast("☁️ נתוני הפתיחה הועלו בהצלחה לענן!", "success");
  } catch (err) {
    showToast(`❌ שגיאה: ${err.message}`, "error");
  }
}

// =========================================================================
// PWA, Service Worker, Theme & Events
// =========================================================================
function initPwaAndServiceWorker() {
  if ("serviceWorker" in navigator) {
    let refreshing = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      if (hadController) showToast("גרסה חדשה זמינה. רעננו לאחר סיום העבודה.");
    });

    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") reg.update().catch(() => {});
        });
      })
      .catch(() => {});
  }

  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const installBtn = $("install-pwa-btn");
  if (installBtn && isStandalone) installBtn.classList.add("is-installed");

  if (installBtn) {
    installBtn.onclick = async () => {
      if (deferredPwaPrompt) {
        deferredPwaPrompt.prompt();
        const choice = await deferredPwaPrompt.userChoice;
        if (choice?.outcome === "accepted") {
          installBtn.classList.add("is-installed");
          showToast("✅ האפליקציה הותקנה למסך הבית!", "success");
        }
        deferredPwaPrompt = null;
        return;
      }

      const ua = navigator.userAgent || "";
      const isIOS = /iPhone|iPad|iPod/i.test(ua);
      const isAndroid = /Android/i.test(ua);
      const body = $("pwa-install-guide-body");
      if (body) {
        if (isIOS) {
          body.innerHTML = `
            <p style="margin-top:0;"><strong>להתקנה באייפון / אייפד (Safari):</strong></p>
            <ol style="padding-right:20px;margin:0;">
              <li>לחץ על כפתור ה<strong>שיתוף</strong> (ריבוע עם חץ למעלה) בתחתית המסך.</li>
              <li>גלול למטה ובחר <strong>"הוסף למסך הבית" (Add to Home Screen)</strong>.</li>
              <li>לחץ <strong>"הוסף"</strong> — האייקון של HADAD-360 יופיע כאפליקציה על המסך.</li>
            </ol>`;
        } else if (isAndroid) {
          body.innerHTML = `
            <p style="margin-top:0;"><strong>להתקנה באנדרואיד (Chrome):</strong></p>
            <ol style="padding-right:20px;margin:0;">
              <li>לחץ על תפריט <strong>3 הנקודות (⋮)</strong> בפינה העליונה של הדפדפן.</li>
              <li>בחר <strong>"התקן אפליקציה" (Install app)</strong> או <strong>"הוסף למסך הבית"</strong>.</li>
              <li>אשר <strong>"התקן"</strong> — והאתר ייפתח כאפליקציה מלאה.</li>
            </ol>`;
        } else {
          body.innerHTML = `
            <p style="margin-top:0;"><strong>להתקנה כאפליקציה במחשב:</strong></p>
            <p style="margin:0;">בדפדפן <strong>Chrome</strong> או <strong>Edge</strong>, לחץ על אייקון ההתקנה שבצד שורת הכתובת למעלה (או בתפריט ⋮ ← שמירה ושיתוף ← התקן אפליקציה).</p>`;
        }
      }
      openModal("pwa-install-modal");
    };
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPwaPrompt = e;
    if (installBtn) installBtn.classList.remove("is-installed");
  });

  window.addEventListener("appinstalled", () => {
    deferredPwaPrompt = null;
    if (installBtn) installBtn.classList.add("is-installed");
    showToast("✅ האפליקציה הותקנה בהצלחה!", "success");
  });
}

function applyLocalTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  const toggle = $("theme-toggle-btn");
  if (!toggle) return;
  toggle.setAttribute("aria-pressed", String(isDark));
  toggle.title = isDark ? "מעבר למצב יום" : "מעבר למצב לילה";
  toggle.innerHTML = isDark ? ICONS.sun : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.5 14.5a8.5 8.5 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z"/></svg>';
  toggle.firstElementChild?.setAttribute("aria-hidden", "true");
}

function initTheme() {
  let saved;
  try { saved = localStorage.getItem("avi_theme"); } catch {}
  const isDark = saved === "dark";
  applyLocalTheme(isDark);

  if ($("theme-toggle-btn")) {
    $("theme-toggle-btn").onclick = () => {
      const nextDark = !document.body.classList.contains("dark-mode");
      applyLocalTheme(nextDark);
      try { localStorage.setItem("avi_theme", nextDark ? "dark" : "light"); } catch {}
    };
  }
}

function initSmartScrollDock() {
  const dock = $("scroll-dock");
  const upBtn = $("scroll-top-btn");
  const downBtn = $("scroll-bottom-btn");
  const divider = $("scroll-dock-divider");
  if (!dock || !upBtn || !downBtn) return;

  let dockFrame;
  const updateDock = () => {
    const docEl = document.scrollingElement || document.documentElement;
    const maxScroll = Math.max(0, docEl.scrollHeight - docEl.clientHeight);
    const y = Math.max(0, docEl.scrollTop);
    const showUp = maxScroll > 4 && y > 4;
    const showDown = maxScroll > 4 && y < maxScroll - 4;
    if ((!showUp && document.activeElement === upBtn) || (!showDown && document.activeElement === downBtn)) {
      $(showUp ? "site-footer" : "main-content")?.focus({ preventScroll: true });
    }
    dock.hidden = !(showUp || showDown);
    upBtn.hidden = !showUp;
    downBtn.hidden = !showDown;
    if (divider) divider.hidden = !(showUp && showDown);
  };
  const scheduleDockUpdate = () => {
    cancelAnimationFrame(dockFrame);
    dockFrame = requestAnimationFrame(updateDock);
  };
  const jump = (bottom) => window.scrollTo({
    top: bottom ? document.documentElement.scrollHeight : 0,
    behavior: reducedMotion.matches ? "instant" : "smooth"
  });
  upBtn.onclick = () => jump(false);
  downBtn.onclick = () => jump(true);
  window.addEventListener("scroll", scheduleDockUpdate, { passive: true });
  window.addEventListener("resize", scheduleDockUpdate, { passive: true });
  if (typeof ResizeObserver === "function") new ResizeObserver(scheduleDockUpdate).observe(document.body);
  scheduleDockUpdate();
}

function setupEventListeners() {
  initSmartScrollDock();
  window.addEventListener("scroll", () => {
    $("site-header")?.classList.toggle("scrolled", window.scrollY > 12);
  }, { passive: true });

  // Mobile nav
  const toggle = $("menu-toggle");
  const nav = $("main-nav");
  if (toggle && nav) {
    const setMenu = (open) => {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      updateMenuToggleLabel(toggle, open);
    };
    toggle.onclick = () => {
      const open = !nav.classList.contains("open");
      setMenu(open);
      if (open) nav.querySelector("a:not([hidden])")?.focus({ preventScroll: true });
    };
    nav.addEventListener("click", (e) => {
      const link = e.target.closest("a");
      if (link && nav.classList.contains("open")) {
        setMenu(false);
        const target = $(link.hash.slice(1));
        if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
        }
      }
    });
    document.addEventListener("click", (e) => {
      if (state.liveEditMode && e.target.closest('#cms-ctx-backdrop, #live-edit-drawer, #menu-edit-tools')) return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
    document.addEventListener("focusin", (e) => {
      if (state.liveEditMode && e.target.closest('#cms-ctx-backdrop, #live-edit-drawer, #menu-edit-tools')) return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
    const compact = matchMedia("(max-width: 1120px)");
    compact.addEventListener("change", () => setMenu(false));
  }

  // Hero Showcase Controls & Touch Swipe
  if ($("hero-prev-btn")) $("hero-prev-btn").onclick = (e) => { e.stopPropagation(); renderHeroSlide(state.heroSlideIndex - 1); restartHeroAutoplay(); };
  if ($("hero-next-btn")) $("hero-next-btn").onclick = (e) => { e.stopPropagation(); renderHeroSlide(state.heroSlideIndex + 1); restartHeroAutoplay(); };
  if ($("hero-autoplay-btn")) $("hero-autoplay-btn").onclick = () => {
    state.heroAutoEnabled = !state.heroAutoEnabled;
    restartHeroAutoplay();
  };
  reducedMotion.addEventListener("change", (e) => {
    if (e.matches) { state.heroAutoEnabled = false; restartHeroAutoplay(); }
  });
  if ($("hero-open-image")) {
    $("hero-open-image").onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openLightboxWithList(state.heroSlides, state.heroSlideIndex);
    };
  }
  if ($("hero-showcase")) {
    $("hero-showcase").addEventListener("mouseenter", () => { state.heroPaused = true; });
    $("hero-showcase").addEventListener("mouseleave", () => { state.heroPaused = false; });
    let swipeStartX = 0;
    $("hero-showcase").addEventListener("touchstart", (e) => { swipeStartX = e.touches[0].clientX; }, { passive: true });
    $("hero-showcase").addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - swipeStartX;
      if (Math.abs(dx) > 45) {
        renderHeroSlide(state.heroSlideIndex + (dx > 0 ? -1 : 1));
        restartHeroAutoplay();
      }
    }, { passive: true });
  }

  // Lightbox + Touch Swipe
  if ($("lightbox-close")) $("lightbox-close").onclick = closeLightbox;
  if ($("lightbox")) {
    $("lightbox").onclick = (e) => { if (e.target === $("lightbox")) closeLightbox(); };
    let lbSwipeX = 0;
    $("lightbox").addEventListener("touchstart", (e) => { lbSwipeX = e.touches[0].clientX; }, { passive: true });
    $("lightbox").addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - lbSwipeX;
      if (Math.abs(dx) > 45 && state.lightboxItems.length > 1) {
        state.lightboxIndex = (state.lightboxIndex + (dx > 0 ? -1 : 1) + state.lightboxItems.length) % state.lightboxItems.length;
        showLightboxSlide();
      }
    }, { passive: true });
  }
  if ($("lightbox-prev")) {
    $("lightbox-prev").onclick = (e) => {
      e.stopPropagation();
      if (!state.lightboxItems.length) return;
      state.lightboxIndex = (state.lightboxIndex - 1 + state.lightboxItems.length) % state.lightboxItems.length;
      showLightboxSlide();
    };
  }
  if ($("lightbox-next")) {
    $("lightbox-next").onclick = (e) => {
      e.stopPropagation();
      if (!state.lightboxItems.length) return;
      state.lightboxIndex = (state.lightboxIndex + 1) % state.lightboxItems.length;
      showLightboxSlide();
    };
  }

  document.addEventListener("keydown", (e) => {
    const active = topDialog();
    if (active) {
      if (e.key === "Escape") { e.preventDefault(); requestCloseModal(active.id); }
      if (e.key === "Tab") {
        const nodes = dialogTargets(active);
        const index = nodes.indexOf(document.activeElement);
        if (index < 0 || (e.shiftKey ? index === 0 : index === nodes.length - 1)) {
          e.preventDefault();
          (nodes[e.shiftKey ? nodes.length - 1 : 0] || active).focus();
        }
      }
      if (active.id === "lightbox" && !$("lightbox-next").hidden) {
        if (e.key === "ArrowRight") { e.preventDefault(); $("lightbox-prev").click(); }
        if (e.key === "ArrowLeft") { e.preventDefault(); $("lightbox-next").click(); }
      }
      return;
    }
    if (e.key === "Escape") {
      if ($("cms-ctx-backdrop") && !$("cms-ctx-backdrop").hidden) { closeCmsContextMenu(); return; }
      if (!$("live-edit-drawer")?.hidden) { closeLiveEditDrawer(true); return; }
      if (nav?.classList.contains("open")) {
        toggle.focus({ preventScroll: true });
        toggle.click();
      }
    }
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.onclick = () => requestCloseModal(btn.dataset.closeModal);
  });
  ["share-modal", "pwa-install-modal", "admin-login-modal"].forEach((id) => {
    const modal = $(id);
    if (modal) modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(id); });
  });

  // Share buttons
  ["header-share-btn", "hero-share-btn", "mobile-share-btn", "footer-share-btn"].forEach((id) => {
    if ($(id)) $(id).onclick = openShareFlow;
  });
  if ($("share-copy-btn")) {
    $("share-copy-btn").onclick = async () => {
      const url = $("share-url-input")?.value || window.location.href;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        $("share-url-input")?.select();
        document.execCommand("copy");
      }
      showToast("📋 קישור האתר הועתק!", "success");
    };
  }

  // Admin entry & auth
  if ($("open-admin-entry-btn")) {
    $("open-admin-entry-btn").onclick = () => {
      if (state.isAdmin) openAdminStudio();
      else openModal("admin-login-modal");
    };
  }
  if ($("toggle-live-edit-btn")) $("toggle-live-edit-btn").onclick = () => state.liveEditMode ? finishLiveEditAndSave() : setLiveEditMode(true);
  if ($("dock-save-exit-btn")) $("dock-save-exit-btn").onclick = finishLiveEditAndSave;
  if ($("dock-discard-btn")) $("dock-discard-btn").onclick = discardLiveEditAndExit;
  if ($("dock-studio-btn")) $("dock-studio-btn").onclick = () => {
    if (!$("live-edit-drawer")?.hidden) closeLiveEditDrawer(true);
    openAdminStudio();
  };
  if ($("dock-click-text-btn")) $("dock-click-text-btn").onclick = () => {
    state.clickTextEditEnabled = !state.clickTextEditEnabled;
    document.body.classList.toggle("cms-text-edit-mode", state.liveEditMode && state.clickTextEditEnabled);
    $("dock-click-text-btn").classList.toggle("is-active", state.clickTextEditEnabled);
    showToast(state.clickTextEditEnabled ? "🎯 עריכת טקסט בלחיצה פעילה" : "🎯 עריכת טקסט בלחיצה כובתה");
  };
  if ($("discard-studio-btn")) $("discard-studio-btn").onclick = () => {
    if (state.studioHasUnsaved && !confirm("לצאת ללא שמירה ולבטל את השינויים שביצעת בסטודיו?")) return;
    markStudioDirty(false);
    applyCmsTheme(ensureCms().theme || {});
    closeModal("admin-studio-modal");
    showToast("↩️ יצאת מהסטודיו ללא שמירה");
  };
  if ($("cms-brand-icon-input")) $("cms-brand-icon-input").onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageForFirestore(file, 256, 180000);
      if ($("admin-studio-modal")?.classList.contains("open") && state.draftConfig) {
        state.draftConfig.cms.brandIcon = dataUrl;
        if ($("ed-brand-icon-url")) $("ed-brand-icon-url").value = dataUrl;
        if ($("ed-logo-preview")) $("ed-logo-preview").src = dataUrl;
        markStudioDirty(true);
        showToast("🖼️ הלוגו נטען — לחץ 'שמור ופרסם לענן'", "success");
      } else {
        ensureCms(state.config).brandIcon = dataUrl;
        await quickSaveConfigNow("🖼️ לוגו האתר עודכן ונשמר בענן!");
      }
    } catch { showToast("❌ שגיאה בעיבוד קובץ הלוגו", "error"); }
    finally { e.target.value = ""; }
  };
  if ($("live-edit-cancel-btn")) $("live-edit-cancel-btn").onclick = () => closeLiveEditDrawer(true);
  if ($("live-edit-cancel-x")) $("live-edit-cancel-x").onclick = () => closeLiveEditDrawer(true);
  if ($("open-admin-studio-btn")) $("open-admin-studio-btn").onclick = () => {
    if (!$("live-edit-drawer")?.hidden) closeLiveEditDrawer(true);
    openAdminStudio();
  };
  initUniversalObjectEditor();
  if ($("google-admin-login-btn")) $("google-admin-login-btn").onclick = handleGoogleAdminLogin;
  if ($("admin-logout-btn")) {
    $("admin-logout-btn").onclick = async () => {
      localStorage.removeItem(AI_CFG_KEY);
      populateAiSettingsUi();
      if (auth) await signOut(auth);
      closeModal("admin-studio-modal");
      showToast("התנתקת ממצב הניהול והמפתחות נוקו מהמכשיר");
    };
  }

  // Admin tabs & global unsaved change tracker across all studio tabs
  document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
    btn.onclick = () => switchAdminTab(btn.dataset.adminTab);
  });
  const studioBody = $("admin-studio-modal")?.querySelector(".modal-body");
  if (studioBody) {
    const onStudioInput = (e) => {
      const t = e.target;
      if (!t || !t.matches("input, textarea, select")) return;
      if (t.id === "fb-doc-sel" || t.id === "fb-doc-area" || t.id?.startsWith("ai-sandbox-")) return;
      markStudioDirty(true);
    };
    studioBody.addEventListener("input", onStudioInput);
    studioBody.addEventListener("change", onStudioInput);
  }

  // Admin add / upload buttons
  if ($("admin-add-project-btn")) $("admin-add-project-btn").onclick = () => {
    if (!state.isAdmin || !state.draftProjects) return;
    newDraftProject();
    renderAdminProjectsEditor();
    $("admin-projects-list").lastElementChild?.querySelector('[data-f="title"]')?.focus();
  };
  if ($("admin-multi-upload-input")) $("admin-multi-upload-input").onchange = async (e) => {
    const files = [...(e.target.files || [])];
    if (!files.length || !state.isAdmin || !state.draftProjects) return;
    const draft = state.draftProjects;
    let added = 0;
    try {
      for (const file of files) {
        const image = await compressImageForFirestore(file, 1100, 430000);
        if (!state.isAdmin || state.draftProjects !== draft || !$("admin-studio-modal").classList.contains('open')) return;
        newDraftProject({image,images:[image]});
        added++;
      }
      showToast(`${added} עבודות נוספו לטיוטה. לחצו על כפתור הפרסום כדי להעלות לאתר.`, 'success');
    } catch { showToast('לא ניתן לטעון את כל התמונות. תמונות שנטענו נשארו בטיוטה.', 'error'); }
    finally {
      if (state.isAdmin && state.draftProjects === draft) renderAdminProjectsEditor();
      e.target.value = '';
    }
  };

  if ($("admin-add-service-btn")) $("admin-add-service-btn").onclick = () => {
    state.draftConfig.services.push({ id: `srv-${Date.now()}`, icon: "wrench", title: "שירות חדש", description: "" });
    renderAdminServicesAndStats();
  };
  if ($("admin-add-stat-btn")) $("admin-add-stat-btn").onclick = () => {
    state.draftConfig.stats.push({ value: "נתון חדש", label: "תיאור" });
    renderAdminServicesAndStats();
  };
  if ($("admin-add-process-btn")) $("admin-add-process-btn").onclick = () => {
    const num = String(state.draftConfig.process.length + 1).padStart(2, "0");
    state.draftConfig.process.push({ step: num, title: "שלב חדש", description: "" });
    renderAdminServicesAndStats();
  };
  if ($("admin-add-why-btn")) $("admin-add-why-btn").onclick = () => {
    state.draftConfig.whyUs.push({ title: "יתרון חדש", description: "" });
    renderAdminServicesAndStats();
  };
  if ($("admin-add-testimonial-btn")) $("admin-add-testimonial-btn").onclick = () => {
    state.draftConfig.testimonials.push({ name: "שם הלקוח", location: "", project: "", quote: "" });
    markStudioDirty(true);
    renderAdminTrustEditor();
  };
  if ($("admin-add-faq-btn")) $("admin-add-faq-btn").onclick = () => {
    state.draftConfig.faqs.push({ question: "שאלה חדשה?", answer: "" });
    markStudioDirty(true);
    renderAdminTrustEditor();
  };

  if ($("save-all-config-btn")) $("save-all-config-btn").onclick = saveAllConfigToCloud;
  if ($("seed-default-cloud-btn")) $("seed-default-cloud-btn").onclick = seedDefaultDataToCloud;

  // AI settings & sandbox
  if ($("ai-save-keys-btn")) {
    $("ai-save-keys-btn").onclick = async () => {
      const btn = $("ai-save-keys-btn");
      btn.disabled = true;
      try {
        const cfg = saveAiConfigFromUi();
        if (!confirm("לשמור את מפתחות ה-AI ב-Firebase? הם נשמרים ללא הצפנה ברמת היישום. המשיכו רק אם חוקי Firestore מגבילים גישה למנהלים מורשים.")) return;
        await saveAiConfigToCloud(cfg);
      } catch (err) {
        showToast(`❌ השמירה לענן נכשלה (וודא שעדכנת את חוקי Firestore): ${err.message}`, "error");
      } finally {
        btn.disabled = false;
      }
    };
  }
  if ($("ai-test-btn")) {
    $("ai-test-btn").onclick = async () => {
      saveAiConfigFromUi();
      const status = $("ai-test-status");
      status.textContent = "⏳ בודק חיבור...";
      status.style.color = "var(--text-muted)";
      try {
        const { engine } = await runFreeAI("החזר מילה אחת בלבד: עובד");
        status.textContent = `✅ מחובר בהצלחה דרך ${engine}`;
        status.style.color = "#22C55E";
      } catch (err) {
        status.textContent = `❌ ${err.message}`;
        status.style.color = "#EF4444";
      }
    };
  }
  if ($("ai-polish-hero-btn")) {
    $("ai-polish-hero-btn").onclick = async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true; btn.textContent = "✨ משפר...";
      try {
        const h = state.draftConfig.hero;
        const prompt = `שפר את כותרת הפתיחה והתיאור הקצר לראש האתר של אבי חדד שיפוצים כך שיהיו חדים, אמינים ומושכים לקוחות. כותרת נוכחית: "${h.headline}", תיאור נוכחי: "${h.description}". החזר JSON בלבד במבנה: {"headline":"...","description":"..."}`;
        const { text, engine } = await runFreeAI(prompt, { expectJson: true });
        const parsed = extractJsonObject(text);
        if (parsed.headline) { h.headline = parsed.headline; $("ed-hero-headline").value = parsed.headline; }
        if (parsed.description) { h.description = parsed.description; $("ed-hero-description").value = parsed.description; }
        showToast(`✨ אזור הפתיחה שופר (${engine}) — לחץ 'שמור ופרסם'`, "success");
      } catch (err) {
        showToast(`❌ ${err.message}`, "error");
      } finally {
        btn.disabled = false; btn.textContent = "✨ שפר כותרת ותיאור עם AI";
      }
    };
  }
  if ($("ai-sandbox-run-btn")) {
    $("ai-sandbox-run-btn").onclick = async (e) => {
      const input = ($("ai-sandbox-input")?.value || "").trim();
      if (!input) { showToast("נא לכתוב קודם כמה מילים או פרטים לניסוח", "error"); return; }
      const btn = e.currentTarget;
      btn.disabled = true; btn.textContent = "✨ מנסח...";
      try {
        const typeMap = {
          project: "תיאור עבודה מקצועי לגלריית האתר (כותרת + תיאור קצר)",
          testimonial: "המלצת לקוח מרוצה טבעית ואמינה בגוף ראשון",
          service: "תיאור שירות ברור ומשכנע",
          about: "טקסט שיווקי מקצועי ואמין לאתר העסק",
          faq: "שאלה ותשובה ברורה ללקוחות",
          whatsapp: "הודעת שיתוף ופרסום קצרה ומזמינה לוואטסאפ"
        };
        const chosen = typeMap[$("ai-sandbox-type").value] || "טקסט שיווקי";
        const tone = $("ai-sandbox-tone").value;
        const { text, engine } = await runFreeAI(`צור ${chosen} בסגנון ${tone}, בהתבסס על המידע הבא:\n${input}`);
        const out = $("ai-sandbox-output");
        out.value = text;
        out.hidden = false;
        $("ai-sandbox-copy-btn").hidden = false;
        showToast(`✨ הטקסט מוכן (${engine})`, "success");
      } catch (err) {
        showToast(`❌ ${err.message}`, "error");
      } finally {
        btn.disabled = false; btn.textContent = "✨ נסח עבורי עם AI";
      }
    };
  }
  if ($("ai-sandbox-copy-btn")) {
    $("ai-sandbox-copy-btn").onclick = async () => {
      const txt = $("ai-sandbox-output")?.value || "";
      if (!txt) return;
      await navigator.clipboard.writeText(txt).catch(() => {});
      showToast("📋 הטקסט הועתק!", "success");
    };
  }

  // Content-only backup; do not export leads or credentials.
  if ($("export-backup-btn")) {
    $("export-backup-btn").onclick = () => {
      if (!state.isAdmin) return;
      const payload = {
        version: 3,
        exportedAt: new Date().toISOString(),
        config: state.draftConfig || state.config,
        projects: state.projects,
        cloudProjects: state.cloudProjects,
        theme: localStorage.getItem("avi_theme") || "light"
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `hadad360-content-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("📤 גיבוי תוכן האתר ירד למכשיר, ללא פניות ומפתחות AI", "success");
    };
  }
  if ($("import-backup-file")) {
    $("import-backup-file").onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file || !db || !state.isAdmin) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed.config || !Array.isArray(parsed.projects)) throw new Error("פורמט קובץ לא תקין");

        const batch = writeBatch(db);
        batch.set(doc(db, "siteConfig", "main"), parsed.config);
        const projectsToRestore = Array.isArray(parsed.cloudProjects) && (parsed.version >= 3 || parsed.cloudProjects.length)
          ? parsed.cloudProjects : parsed.projects;
        if (typeof parsed.config !== "object" || Array.isArray(parsed.config) || projectsToRestore.length > 499 ||
          !projectsToRestore.every(p => p && typeof p === "object" && (!p.id || (typeof p.id === "string" && !p.id.includes("/"))))) {
          throw new Error("נתוני האתר או רשימת העבודות בגיבוי אינם תקינים.");
        }
        if (!confirm(`לפרסם את הגדרות האתר ו-${projectsToRestore.length} עבודות מהגיבוי? עבודות אחרות לא יימחקו. פניות ומפתחות AI לא ייובאו.`)) return;
        projectsToRestore.forEach((p, idx) => {
          const { id, isAutoDetected, _dirty, ...rest } = p;
          batch.set(doc(db, "projects", id || `proj-${Date.now()}-${idx}`), {
            ...rest,
            order: rest.order ?? idx + 1,
            hidden: Boolean(rest.hidden)
          });
        });
        await batch.commit();

        if (parsed.theme === "dark" || parsed.theme === "light") {
          localStorage.setItem("avi_theme", parsed.theme);
          applyLocalTheme(parsed.theme === "dark");
        }

        showToast("✅ תוכן האתר והעבודות מהגיבוי פורסמו לענן.", "success");
        closeModal("admin-studio-modal");
      } catch (err) {
        showToast(`❌ הייבוא נכשל: ${err.message}`, "error");
      } finally {
        e.target.value = "";
      }
    };
  }

  // Contact / Lead Form
  const form = $("lead-form");
  const statusEl = $("form-status");
  if ($("send-wa-btn")) $("send-wa-btn").disabled = false;
  if ($("send-form-btn")) $("send-form-btn").disabled = false;
  let leadBusy = false;
  function getLeadValues() {
    const name = $("lead-name").value.trim();
    const phone = $("lead-phone").value.trim();
    const service = $("lead-service").value;
    const city = $("lead-city").value.trim();
    const details = $("lead-details").value.trim();
    const phoneDigits = phone.replace(/\D/g, "");
    const badName = name.length < 2 || name.length > 100;
    const badPhone = !/^\+?[\d ().-]+$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15 || phone.length > 30;
    for (const [id, bad] of [["lead-name", badName], ["lead-phone", badPhone]]) {
      if (bad) $(id).setAttribute("aria-invalid", "true");
      else $(id).removeAttribute("aria-invalid");
    }
    if (badName || badPhone) {
      statusEl.textContent = badName ? "נא למלא שם באורך 2 עד 100 תווים." : "נא למלא מספר טלפון תקין.";
      statusEl.className = "form-status error";
      $(badName ? "lead-name" : "lead-phone").focus();
      return null;
    }
    return { name, phone, service, city, details };
  }

  if ($("send-wa-btn")) {
    $("send-wa-btn").onclick = () => {
      if (leadBusy) return;
      const vals = getLeadValues();
      if (!vals) return;
      const b = state.config.business || DEFAULT_SITE_CONFIG.business;
      const msg = [
        `שלום ${b.ownerName || "אבי"}, פנייה חדשה מהאתר:`,
        `שם: ${vals.name}`,
        `טלפון: ${vals.phone}`,
        `תחום עבודה: ${vals.service}`,
        vals.city ? `אזור: ${vals.city}` : "",
        vals.details ? `פרטים: ${vals.details}` : ""
      ].filter(Boolean).join("\n");
      statusEl.textContent = "ההודעה מוכנה בוואטסאפ. כדי לשלוח אותה, יש ללחוץ על שליחה בוואטסאפ.";
      statusEl.className = "form-status";
      window.open(buildWhatsAppUrl(b.whatsappNumber, msg), "_blank", "noopener,noreferrer");
    };
  }

  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (leadBusy) return;
      const vals = getLeadValues();
      if (!vals) return;
      const b = state.config.business || DEFAULT_SITE_CONFIG.business;
      const endpoint = httpsUrl(b.formspreeEndpoint);
      const btn = $("send-form-btn");
      const wa = $("send-wa-btn");
      const status = (text, kind = "") => {
        statusEl.textContent = text;
        statusEl.className = `form-status ${kind}`.trim();
      };
      if (!navigator.onLine) {
        status("אין חיבור לאינטרנט. הפנייה לא נשלחה והפרטים נשארו בטופס.", "error");
        return;
      }
      if (!db && !endpoint && (firebaseStatus !== "not-configured" || b.formspreeEndpoint)) {
        status("הטופס אינו זמין כרגע. הפרטים נשארו בטופס, אפשר לשלוח בוואטסאפ או להתקשר.", "error");
        return;
      }
      if (!db && !endpoint) {
        const subject = encodeURIComponent(`פנייה חדשה מהאתר: ${vals.service} (${vals.name})`);
        const body = encodeURIComponent(`שם: ${vals.name}\nטלפון: ${vals.phone}\nתחום: ${vals.service}\nאזור: ${vals.city}\n\nפרטים:\n${vals.details}`);
        if (!b.email || !/^[^@\s?&]+@[^@\s?&]+$/.test(b.email)) {
          status("לא הוגדר יעד לטופס. אפשר לשלוח בוואטסאפ או להתקשר.", "error");
          return;
        }
        status("פותח טיוטה בתוכנת המייל. הפנייה תישלח רק אחרי שתלחצו שם על שליחה.");
        window.location.href = `mailto:${b.email}?subject=${subject}&body=${body}`;
        return;
      }
      leadBusy = true;
      btn.disabled = wa.disabled = true;
      status("שולח את הפנייה...");
      const delay = setTimeout(() => status("עדיין ממתינים לאישור קבלה. אין לשלוח שוב בינתיים."), 8000);
      const routes = [];
      if (db) {
        routes.push({ cloud: true, send: () => setDoc(doc(collection(db, "leads")), {
          ...vals, status: "new", createdAt: new Date().toISOString()
        }) });
      }
      if (endpoint) {
        routes.push({ cloud: false, send: async () => {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 12000);
          try {
            const response = await fetch(endpoint, {
              method: "POST", redirect: "error", credentials: "omit", signal: controller.signal,
              headers: { Accept: "application/json", "Content-Type": "application/json" },
              body: JSON.stringify(vals)
            });
            if (!response.ok) throw new Error(`Form response ${response.status}`);
          } finally { clearTimeout(timeout); }
        } });
      }
      // Preserve both configured destinations. A rejected notification does not negate a saved lead.
      // If either acknowledges, release the UI immediately instead of waiting for the other channel.
      try {
        await Promise.any(routes.map((route) => Promise.resolve().then(route.send).catch((err) => {
          if (route.cloud) console.warn("Lead submission did not receive Firestore confirmation", err?.code || err?.name);
          throw err;
        })));
        status("הפנייה התקבלה בהצלחה.", "success");
        // If the visitor edited the form while it was pending, keep those edits.
        const current = [$("lead-name").value.trim(), $("lead-phone").value.trim(), $("lead-service").value,
            $("lead-city").value.trim(), $("lead-details").value.trim()];
        if (current.every((v, i) => v === Object.values(vals)[i])) form.reset();
      } catch {
        status("לא התקבל אישור לשליחה. הפרטים נשארו בטופס. אפשר לפנות בוואטסאפ או בטלפון.", "error");
      } finally {
        clearTimeout(delay);
        leadBusy = false;
        btn.disabled = wa.disabled = false;
      }
    };
  }

  if (window.location.hash === "#admin") openModal("admin-login-modal");
}

// =========================================================================
// Boot
// =========================================================================
async function boot() {
  initTheme();
  initPwaAndServiceWorker();
  setupEventListeners();

  const [cachedCfg, cachedCloud, cachedAuto] = await Promise.all([
    fastCache.get("config"),
    fastCache.get("cloudProjects"),
    fastCache.get("autoNumberedImages")
  ]);
  if (cachedCfg) state.config = mergeSiteConfig(cachedCfg);
  if (Array.isArray(cachedCloud)) state.cloudProjects = cachedCloud;
  if (Array.isArray(cachedAuto)) state.autoNumberedImages = cachedAuto;

  renderAllPublicSections();
  rebuildMergedProjects();
  initFirebase();

  discoverNumberedImages().then(() => rebuildMergedProjects());
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
