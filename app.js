import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  initializeFirestore, getFirestore, memoryLocalCache,
  doc, setDoc, deleteDoc, collection, onSnapshot, query, orderBy, writeBatch
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import { firebaseConfig, ADMIN_EMAILS, isFirebaseConfigured } from "./firebase-config.js";
import { DEFAULT_SITE_CONFIG, DEFAULT_PROJECTS } from "./default-data.js";

const $ = (id) => document.getElementById(id);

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
  formWaBtnText: "💬 שליחה מהירה בוואטסאפ",
  formSubmitBtnText: "📩 השארת פנייה"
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
  cloudProjects: [],
  autoNumberedImages: [],
  heroSlides: [],
  heroSlideIndex: 0,
  heroTimer: null,
  heroPaused: false,
  liveEditMode: false,
  liveEditSession: null
};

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
  const clean = String(number || "972532120390").replace(/\D/g, "");
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

function isAdminEmail(email) {
  const clean = String(email || "").toLowerCase().trim();
  return ADMIN_EMAILS.some((e) => e.toLowerCase().trim() === clean);
}

function showToast(message, type = "") {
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

function getProjectImages(proj) {
  const list = [];
  if (proj?.image) list.push(proj.image);
  if (Array.isArray(proj?.images)) {
    proj.images.forEach((img) => {
      if (img && !list.includes(img)) list.push(img);
    });
  }
  return list.length ? list : ["./icon.svg"];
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
  const cloudAll = state.cloudProjects || [];
  const cloudById = new Map(cloudAll.map((p) => [String(p.id), p]));

  const referencedPaths = new Set();
  cloudAll.forEach((p) => {
    if (p.image) referencedPaths.add(String(p.image).toLowerCase());
    if (Array.isArray(p.images)) {
      p.images.forEach((im) => referencedPaths.add(String(im).toLowerCase()));
    }
  });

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

    autoExtras.push({
      id: autoId,
      order: img.num,
      title: `עבודה #${img.num}`,
      category: "עבודות מהשטח",
      location: "",
      description: "",
      image: img.path,
      images: [img.path],
      isAutoDetected: true
    });
  });

  const combined = [...visibleCloud, ...autoExtras].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  if (combined.length > 0) state.projects = combined;
  else if (cloudAll.length === 0) state.projects = structuredClone(DEFAULT_PROJECTS);
  else state.projects = [];

  renderProjects(state.activeCategory);
  refreshHeroSlideshow();
  if ($("admin-studio-modal")?.classList.contains("open")) {
    state.draftProjects = structuredClone(state.projects);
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
  if (infoP && s.contactCardDesc) infoP.textContent = s.contactCardDesc;
  if (formH3 && s.formCardTitle) formH3.textContent = s.formCardTitle;
  if (formP && s.formCardDesc) formP.textContent = s.formCardDesc;
  if ($("send-wa-btn") && s.formWaBtnText) $("send-wa-btn").textContent = s.formWaBtnText;
  if ($("send-form-btn") && s.formSubmitBtnText) $("send-form-btn").textContent = s.formSubmitBtnText;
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
  if (state.liveEditMode) mountLiveEditPencils();
}

function renderBusinessAndHero() {
  const b = { ...DEFAULT_SITE_CONFIG.business, ...(state.config.business || {}) };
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
  setText("contact-area", b.serviceArea || "");
  setText("contact-hours", b.workingHours || "");

  setHref("floating-wa", waHref);
  setHref("mobile-call-btn", telHref);
  setHref("mobile-wa-btn", waHref);

  setText("footer-brand", `${b.brandFirst} ${b.brandLast} – ${b.subtitle}`);
  setText("footer-year", `© ${new Date().getFullYear()} ${b.footerText || "כל הזכויות שמורות"}`);

  const socialEl = $("social-links");
  if (socialEl) {
    socialEl.innerHTML = "";
    if (b.facebookUrl) {
      socialEl.innerHTML += `<a class="btn btn-outline-light btn-sm" href="${escapeHtml(b.facebookUrl)}" target="_blank" rel="noopener noreferrer">פייסבוק</a>`;
    }
    if (b.instagramUrl) {
      socialEl.innerHTML += `<a class="btn btn-outline-light btn-sm" href="${escapeHtml(b.instagramUrl)}" target="_blank" rel="noopener noreferrer">אינסטגרם</a>`;
    }
  }
}

function renderStats() {
  const el = $("stats-grid");
  if (!el) return;
  el.innerHTML = (state.config.stats || []).map((s) => `
    <div class="stat-item">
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
      <a href="#contact" class="service-link" data-select-service="${escapeHtml(s.title)}">בקשו הצעת מחיר ←</a>
    </article>
  `).join("");

  if (select) {
    select.innerHTML = items.map((s) => `<option value="${escapeHtml(s.title)}">${escapeHtml(s.title)}</option>`).join("") +
      '<option value="אחר / שיפוץ כללי">אחר / שיפוץ כללי</option>';
    grid.querySelectorAll("[data-select-service]").forEach((a) => {
      a.addEventListener("click", () => { select.value = a.dataset.selectService; });
    });
  }
}

function renderProjects(category = "הכל") {
  state.activeCategory = category;
  const sorted = [...state.projects].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const categories = ["הכל", ...new Set(sorted.map((p) => p.category).filter(Boolean))];
  if (!categories.includes(state.activeCategory)) state.activeCategory = "הכל";

  const filterEl = $("project-filters");
  if (filterEl) {
    filterEl.innerHTML = categories.map((cat) => `
      <button type="button" class="filter-btn ${cat === state.activeCategory ? "active" : ""}" role="tab" aria-selected="${cat === state.activeCategory}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>
    `).join("");
    filterEl.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => renderProjects(btn.dataset.cat));
    });
  }

  state.filteredProjects = state.activeCategory === "הכל"
    ? sorted
    : sorted.filter((p) => p.category === state.activeCategory);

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
          <img src="${escapeHtml(imgs[0])}" alt="${escapeHtml(p.title)}" loading="lazy" onerror="this.src='./icon.svg'">
          ${p.category ? `<span class="project-cat-badge">${escapeHtml(p.category)}</span>` : ""}
          ${imgs.length > 1 ? `<span class="project-count-badge">📷 ${imgs.length} תמונות</span>` : ""}
        </div>
        <div class="project-body">
          <h3>${escapeHtml(p.title)}</h3>
          ${p.location ? `<div class="project-location">📍 ${escapeHtml(p.location)}</div>` : ""}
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
    if ($("hero-slide-location")) $("hero-slide-location").textContent = slide.location ? `📍 ${slide.location}` : "";
    if ($("hero-slide-counter")) $("hero-slide-counter").textContent = state.heroSlides.length > 1 ? `${state.heroSlideIndex + 1} / ${state.heroSlides.length}` : "";
    if ($("hero-slide-desc")) $("hero-slide-desc").textContent = slide.description || "";

    const dotsHost = $("hero-dots");
    if (dotsHost) {
      dotsHost.innerHTML = state.heroSlides.length > 1
        ? state.heroSlides.map((_, i) => `<button type="button" class="hero-dot ${i === state.heroSlideIndex ? "active" : ""}" data-hero-dot="${i}" aria-label="תמונה ${i + 1}"></button>`).join("")
        : "";
      dotsHost.querySelectorAll("[data-hero-dot]").forEach((d) => {
        d.onclick = (e) => {
          e.stopPropagation();
          renderHeroSlide(Number(d.dataset.heroDot));
          restartHeroAutoplay();
        };
      });
    }
    imgEl.classList.remove("is-fading");
  };

  if (animate) {
    imgEl.classList.add("is-fading");
    setTimeout(applySlideContent, 160);
  } else {
    applySlideContent();
  }
}

function restartHeroAutoplay() {
  if (state.heroTimer) clearInterval(state.heroTimer);
  const sec = Math.min(20, Math.max(2, Number(state.config.hero?.slideInterval || 4.5)));
  if (state.heroSlides.length <= 1) return;
  state.heroTimer = setInterval(() => {
    if (state.heroPaused || state.liveEditMode) return;
    if ($("lightbox")?.classList.contains("open") || $("admin-studio-modal")?.classList.contains("open")) return;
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
  el.innerHTML = (state.config.testimonials || []).map((t) => `
    <article class="testimonial-card">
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
  el.innerHTML = (state.config.faqs || []).map((f, idx) => `
    <div class="faq-item ${idx === 0 ? "open" : ""}">
      <button type="button" class="faq-question" aria-expanded="${idx === 0}">
        <span>${escapeHtml(f.question)}</span>
        <span class="faq-icon" aria-hidden="true">+</span>
      </button>
      <div class="faq-answer">${escapeHtml(f.answer)}</div>
    </div>
  `).join("");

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
  $("lightbox-img").src = item.image || "./icon.svg";
  $("lightbox-img").alt = item.title || "";
  $("lightbox-title").textContent = item.title || "";
  const loc = item.location ? `📍 ${item.location} — ` : "";
  $("lightbox-desc").textContent = `${loc}${item.description || ""}`;
}

function openLightboxWithList(items, startIdx = 0) {
  if (!items || !items.length) return;
  state.lightboxItems = items;
  state.lightboxIndex = startIdx;
  showLightboxSlide();
  $("lightbox").classList.add("open");
  document.body.style.overflow = "hidden";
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

function closeLightbox() {
  $("lightbox")?.classList.remove("open");
  document.body.style.overflow = "";
}

function openModal(id) {
  $(id)?.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal(id) {
  $(id)?.classList.remove("open");
  document.body.style.overflow = "";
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
    } else {
      // העלאה ראשונית אוטומטית אם כבר הזנת מפתחות בדפדפן הזה בעבר
      const localCfg = getAiConfig();
      if (localCfg.gemini || localCfg.groq || localCfg.openrouter || localCfg.grok || localCfg.openai) {
        saveAiConfigToCloud(localCfg, true).catch(() => {});
      }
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
function initFirebase() {
  if (!isFirebaseConfigured()) return;
  try {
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

    onSnapshot(doc(db, "siteConfig", "main"), (snap) => {
      if (snap.exists()) {
        state.config = { ...structuredClone(DEFAULT_SITE_CONFIG), ...snap.data() };
        fastCache.set("config", state.config);
        renderAllPublicSections();
      }
      setCloudStatus("online", "מסונכרן לענן ✓");
    }, () => {
      setCloudStatus("offline", "עובד ממטמון מקומי");
    });

    onSnapshot(collection(db, "projects"), (snap) => {
      state.cloudProjects = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      fastCache.set("cloudProjects", state.cloudProjects);
      rebuildMergedProjects();
    });

    onAuthStateChanged(auth, (user) => {
      state.user = user;
      state.isAdmin = Boolean(user && isAdminEmail(user.email));
      updateAdminUiState();

      if (state.isAdmin) {
        closeModal("admin-login-modal");
        subscribeToLeads();
        subscribeToAdminSecrets();
      } else {
        if (state.unsubLeads) { state.unsubLeads(); state.unsubLeads = null; }
        if (state.unsubAdminSecrets) { state.unsubAdminSecrets(); state.unsubAdminSecrets = null; }
        state.leads = [];
        if (user && !state.isAdmin) {
          localStorage.removeItem(AI_CFG_KEY);
          populateAiSettingsUi();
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
    console.error("Firebase init failed:", err);
  }
}

function subscribeToLeads() {
  if (!db || !state.isAdmin) return;
  if (state.unsubLeads) state.unsubLeads();
  const leadsQ = query(collection(db, "leads"), orderBy("createdAt", "desc"));
  state.unsubLeads = onSnapshot(leadsQ, (snap) => {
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
  if (!state.isAdmin && state.liveEditMode) setLiveEditMode(false);
  if (state.isAdmin && state.user && $("admin-user-label")) {
    $("admin-user-label").textContent = `מנהל מחובר: ${state.user.displayName || state.user.email}`;
  }
}

// =========================================================================
// מצב עריכה חי בדף — כפתור עיפרון ליד כל טקסט ותמונה עם תצוגה בזמן אמת
// =========================================================================
function setLiveEditMode(enabled) {
  state.liveEditMode = Boolean(enabled && state.isAdmin);
  document.body.classList.toggle("live-edit-mode", state.liveEditMode);
  const btn = $("toggle-live-edit-btn");
  if (btn) {
    btn.classList.toggle("is-active", state.liveEditMode);
    btn.textContent = state.liveEditMode ? "✅ יציאה ממצב עריכה חי" : "🪄 מצב עריכה חי בדף";
  }
  if (state.liveEditMode) {
    mountLiveEditPencils();
    showToast("✏️ מצב עריכה חי הופעל — לחץ על כל עיפרון באתר כדי לערוך בזמן אמת", "success");
  } else {
    closeLiveEditDrawer(true);
    document.querySelectorAll(".live-edit-pencil").forEach((el) => el.remove());
    document.querySelectorAll("[data-live-editable]").forEach((el) => {
      el.removeAttribute("data-live-editable");
      el.classList.remove("live-editing-active");
    });
    restartHeroAutoplay();
  }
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
  document.querySelectorAll("#stats-grid .stat-item").forEach((card, i) => {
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
  document.querySelectorAll("#testimonials-grid .testimonial-card").forEach((card, i) => {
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
  document.querySelectorAll("#faq-list .faq-item").forEach((card, i) => {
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
  if (state.liveEditSession) closeLiveEditDrawer(true);
  document.querySelectorAll(".live-editing-active").forEach((x) => x.classList.remove("live-editing-active"));
  spec.el?.classList.add("live-editing-active");
  spec.el?.scrollIntoView({ behavior: "smooth", block: "center" });

  state.liveEditSession = {
    spec,
    snapshotConfig: structuredClone(state.config),
    snapshotProjects: structuredClone(state.projects)
  };

  $("live-edit-title").textContent = `✏️ ${spec.title}`;
  const host = $("live-edit-fields");
  host.innerHTML = "";
  const inputRefs = [];

  spec.fields.forEach((f, idx) => {
    const group = document.createElement("div");
    group.className = "form-group";
    if (f.type === "image") {
      group.innerHTML = `
        <label>${escapeHtml(f.label)}</label>
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
          <img class="editor-thumb" style="width:96px;height:72px;" src="${escapeHtml(f.get() || "./icon.svg")}" alt="" onerror="this.src='./icon.svg'">
          <label class="btn btn-outline btn-xs">
            📸 בחר תמונה חדשה מהמכשיר
            <input type="file" accept="image/*" hidden>
          </label>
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
          renderAllPublicSections();
          showToast("👁️ התמונה עודכנה בתצוגה החיה — לחץ 'שמור ופרסם לענן'", "success");
        } catch {
          showToast("❌ שגיאה בעיבוד התמונה", "error");
        }
      };
      inputRefs[idx] = fileInp;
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
    const saveBtn = $("live-edit-save-btn");
    saveBtn.disabled = true;
    saveBtn.textContent = "שומר...";
    try {
      if (spec.type === "project" && spec.project) {
        const idx = state.projects.findIndex((p) => String(p.id) === String(spec.project.id));
        await persistSingleProject(spec.project, idx >= 0 ? idx + 1 : 1);
      } else {
        await setDoc(doc(db, "siteConfig", "main"), state.config);
      }
      state.liveEditSession = null;
      closeLiveEditDrawer(false);
      showToast("✅ השינוי נשמר ופורסם באתר!", "success");
    } catch (err) {
      showToast(`❌ השמירה נכשלה: ${err.message}`, "error");
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "💾 שמור ופרסם לענן";
    }
  };

  $("live-edit-drawer").hidden = false;
}

function closeLiveEditDrawer(revert = false) {
  if (revert && state.liveEditSession) {
    state.config = state.liveEditSession.snapshotConfig;
    state.projects = state.liveEditSession.snapshotProjects;
    renderAllPublicSections();
  }
  state.liveEditSession = null;
  document.querySelectorAll(".live-editing-active").forEach((x) => x.classList.remove("live-editing-active"));
  if ($("live-edit-drawer")) $("live-edit-drawer").hidden = true;
}

async function handleGoogleAdminLogin() {
  const warn = $("admin-login-warning");
  if (!isFirebaseConfigured() || !auth) {
    if (warn) {
      warn.style.display = "block";
      warn.textContent = "יש להשלים קודם את פרטי ה-Firebase בקובץ firebase-config.js.";
    }
    return;
  }
  if (warn) warn.style.display = "none";
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    await signInWithPopup(auth, provider);
    showToast("✅ התחברת בהצלחה כמנהל", "success");
  } catch (err) {
    if (err.code !== "auth/popup-closed-by-user" && warn) {
      warn.style.display = "block";
      warn.textContent = `שגיאת התחברות: ${err.message}`;
    }
  }
}

// =========================================================================
// Admin Studio (Full CMS)
// =========================================================================
function openAdminStudio() {
  if (!state.isAdmin) { openModal("admin-login-modal"); return; }
  state.draftConfig = structuredClone(state.config);
  state.draftConfig.sections = { ...DEFAULT_SECTIONS, ...(state.draftConfig.sections || {}) };
  state.draftConfig.process = state.draftConfig.process || structuredClone(DEFAULT_SITE_CONFIG.process);
  state.draftConfig.whyUs = state.draftConfig.whyUs || structuredClone(DEFAULT_SITE_CONFIG.whyUs);
  state.draftProjects = structuredClone([...state.projects].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)));
  populateBusinessForm();
  populateAiSettingsUi();
  renderAdminSectionsEditor();
  renderAdminProjectsEditor();
  renderAdminServicesAndStats();
  renderAdminTrustEditor();
  renderAdminLeads();
  openModal("admin-studio-modal");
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
  const imgs = getProjectImages(proj).filter((x) => x !== "./icon.svg");
  const payload = {
    title: (proj.title || "עבודה").trim(),
    category: (proj.category || "שיפוצים").trim(),
    location: (proj.location || "").trim(),
    description: (proj.description || "").trim(),
    image: imgs[0] || "./icon.svg",
    images: imgs,
    order: Number(proj.order ?? fallbackOrder),
    hidden: false
  };
  await setDoc(doc(db, "projects", String(proj.id)), payload, { merge: true });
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
          <button type="button" class="btn btn-primary btn-xs" data-save-proj>💾 שמור עבודה</button>
          <button type="button" class="btn btn-danger-soft btn-xs" data-del-proj>🗑️ מחק</button>
        </div>
      </div>
      <div class="editor-img-row">
        <div>
          <img class="editor-thumb" src="${escapeHtml(imgs[0] || "./icon.svg")}" alt="" onerror="this.src='./icon.svg'">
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
        </div>
      </div>
    `;

    const thumbsHost = card.querySelector("[data-thumbs]");
    imgs.forEach((src, imgIdx) => {
      const wrap = document.createElement("div");
      wrap.className = `admin-mini-thumb ${imgIdx === 0 ? "is-main" : ""}`;
      wrap.innerHTML = `<img src="${escapeHtml(src)}" title="לחץ להגדרה כתמונה ראשית" onerror="this.src='./icon.svg'"><button type="button" title="הסר תמונה">✕</button>`;
      wrap.querySelector("img").onclick = async () => {
        const reordered = [src, ...imgs.filter((_, i) => i !== imgIdx)];
        proj.image = reordered[0];
        proj.images = reordered;
        await persistSingleProject(proj, idx + 1);
        showToast("⭐ הוגדרה כתמונה ראשית של העבודה", "success");
      };
      wrap.querySelector("button").onclick = async () => {
        const remaining = imgs.filter((_, i) => i !== imgIdx);
        proj.image = remaining[0] || "";
        proj.images = remaining;
        await persistSingleProject(proj, idx + 1);
        showToast("🗑️ התמונה הוסרה", "success");
      };
      thumbsHost.appendChild(wrap);
    });

    card.querySelectorAll("[data-f]").forEach((inp) => {
      inp.value = proj[inp.dataset.f] || "";
      inp.oninput = () => { proj[inp.dataset.f] = inp.value; proj._dirty = true; };
    });

    card.querySelector("[data-upload-proj]").onchange = async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      setCloudStatus("syncing", "מכווץ ומעלה תמונות...");
      try {
        const existing = getProjectImages(proj).filter((x) => x.startsWith("data:image/") || x.startsWith("http") || /^\.\/(?:images\/)?\d+\./i.test(x));
        const nextImgs = [...existing];
        for (const file of files) {
          const perImgCap = (nextImgs.length + files.length) > 1 ? 190000 : 520000;
          const compressed = await compressImageForFirestore(file, 1050, perImgCap);
          const totalLen = nextImgs.reduce((sum, s) => sum + s.length, 0) + compressed.length;
          if (totalLen > 840000) {
            showToast("⚠️ העבודה הגיעה למגבלת המשקל — הוסף תמונות נוספות כעבודה חדשה!", "error");
            break;
          }
          nextImgs.push(compressed);
        }
        proj.image = nextImgs[0] || "";
        proj.images = nextImgs;
        await persistSingleProject(proj, idx + 1);
        setCloudStatus("online", "מסונכרן לענן ✓");
        showToast(`✅ ${files.length} תמונות הועלו ופורסמו באתר!`, "success");
      } catch (err) {
        setCloudStatus("error", "שגיאה בהעלאה");
        showToast(`❌ שגיאה בהעלאת התמונה: ${err.message}`, "error");
      } finally {
        e.target.value = "";
      }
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
        proj._dirty = true;
        card.querySelectorAll("[data-f]").forEach((inp) => { inp.value = proj[inp.dataset.f] || ""; });
        showToast(`✨ נוצר תיאור באמצעות ${engine}! לחץ 'שמור עבודה' לפרסום.`, "success");
      } catch (err) {
        showToast(`❌ ${err.message}`, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "✨ תאר עם AI";
      }
    };

    card.querySelector("[data-save-proj]").onclick = async () => {
      setCloudStatus("syncing", "שומר עבודה לענן...");
      try {
        await persistSingleProject(proj, idx + 1);
        setCloudStatus("online", "מסונכרן לענן ✓");
        showToast("✅ העבודה נשמרה ופורסמה באתר!", "success");
      } catch (err) {
        setCloudStatus("error", "שגיאת שמירה");
        showToast(`❌ השמירה נכשלה: ${err.message}`, "error");
      }
    };

    card.querySelector("[data-del-proj]").onclick = async () => {
      if (!confirm(`למחוק את העבודה "${proj.title}" מהאתר?`)) return;
      try {
        if (String(proj.id).startsWith("auto-img-")) {
          await setDoc(doc(db, "projects", String(proj.id)), {
            title: "[הוסתר]", category: "", location: "", description: "",
            image: "", images: [], order: 9999, hidden: true
          });
        } else {
          await deleteDoc(doc(db, "projects", String(proj.id)));
        }
        showToast("🗑️ העבודה הוסרה מהאתר", "success");
      } catch (err) {
        showToast(`❌ המחיקה נכשלה: ${err.message}`, "error");
      }
    };

    card.querySelectorAll("[data-move]").forEach((btn) => {
      btn.onclick = async () => {
        const targetIdx = idx + Number(btn.dataset.move);
        if (targetIdx < 0 || targetIdx >= list.length) return;
        const a = list[idx];
        const b = list[targetIdx];
        a.order = targetIdx + 1;
        b.order = idx + 1;
        await Promise.all([
          persistSingleProject(a, targetIdx + 1),
          persistSingleProject(b, idx + 1)
        ]);
        showToast("✅ סדר העבודות עודכן", "success");
      };
    });

    host.appendChild(card);
  });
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
          <div style="display:flex;gap:6px;">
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
      card.querySelector("[data-del]").onclick = () => {
        state.draftConfig.services.splice(idx, 1);
        renderAdminServicesAndStats();
      };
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

async function saveAllConfigToCloud() {
  if (!db || !state.isAdmin || !state.draftConfig) return;
  const btn = $("save-all-config-btn");
  btn.disabled = true;
  btn.textContent = "שומר לענן...";
  setCloudStatus("syncing", "שומר את כל השינויים...");
  try {
    await setDoc(doc(db, "siteConfig", "main"), state.draftConfig);
    if ($("ai-provider-select")) {
      await saveAiConfigToCloud(saveAiConfigFromUi(), true);
    }
    if (Array.isArray(state.draftProjects)) {
      for (let i = 0; i < state.draftProjects.length; i++) {
        const p = state.draftProjects[i];
        if (!p.isAutoDetected || p._dirty) {
          await persistSingleProject(p, i + 1);
        }
      }
    }
    setCloudStatus("online", "מסונכרן לענן ✓");
    showToast("✅ כל השינויים והתמונות נשמרו ופורסמו באתר!", "success");
  } catch (err) {
    setCloudStatus("error", "שגיאת שמירה");
    showToast(`❌ השמירה נכשלה: ${err.message}`, "error");
  } finally {
    btn.disabled = false;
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
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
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

function initTheme() {
  const saved = localStorage.getItem("avi_theme");
  const isDark = saved === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  if ($("theme-toggle-btn")) $("theme-toggle-btn").textContent = isDark ? "☀️" : "🌙";

  if ($("theme-toggle-btn")) {
    $("theme-toggle-btn").onclick = () => {
      const nextDark = !document.body.classList.contains("dark-mode");
      document.body.classList.toggle("dark-mode", nextDark);
      localStorage.setItem("avi_theme", nextDark ? "dark" : "light");
      $("theme-toggle-btn").textContent = nextDark ? "☀️" : "🌙";
    };
  }
}

function initSmartScrollDock() {
  const dock = $("scroll-dock");
  const upBtn = $("scroll-top-btn");
  const downBtn = $("scroll-bottom-btn");
  const divider = $("scroll-dock-divider");
  if (!dock || !upBtn || !downBtn) return;

  const updateDock = () => {
    const docEl = document.documentElement;
    const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
    if (maxScroll < 260) {
      dock.classList.add("is-hidden");
      return;
    }
    dock.classList.remove("is-hidden");
    const y = window.scrollY;
    const showUp = y > 160;
    const showDown = y < maxScroll - 160;
    upBtn.hidden = !showUp;
    downBtn.hidden = !showDown;
    if (divider) divider.hidden = !(showUp && showDown);
  };

  upBtn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  downBtn.onclick = () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });

  window.addEventListener("scroll", updateDock, { passive: true });
  window.addEventListener("resize", updateDock, { passive: true });
  setTimeout(updateDock, 250);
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
    toggle.onclick = () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    };
    nav.querySelectorAll("a").forEach((a) => {
      a.onclick = () => {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      };
    });
  }

  // Hero Showcase Controls & Touch Swipe
  if ($("hero-prev-btn")) $("hero-prev-btn").onclick = (e) => { e.stopPropagation(); renderHeroSlide(state.heroSlideIndex - 1); restartHeroAutoplay(); };
  if ($("hero-next-btn")) $("hero-next-btn").onclick = (e) => { e.stopPropagation(); renderHeroSlide(state.heroSlideIndex + 1); restartHeroAutoplay(); };
  if ($("hero-featured-img")) {
    $("hero-featured-img").onclick = (e) => {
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
    if (e.key === "Escape") {
      closeLightbox();
      closeModal("admin-login-modal");
      closeModal("admin-studio-modal");
      closeModal("pwa-install-modal");
      closeModal("share-modal");
      if (!$("live-edit-drawer")?.hidden) closeLiveEditDrawer(true);
    }
    if ($("lightbox")?.classList.contains("open")) {
      if (e.key === "ArrowRight") $("lightbox-prev")?.click();
      if (e.key === "ArrowLeft") $("lightbox-next")?.click();
    }
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.onclick = () => closeModal(btn.dataset.closeModal);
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
  if ($("toggle-live-edit-btn")) $("toggle-live-edit-btn").onclick = () => setLiveEditMode(!state.liveEditMode);
  if ($("live-edit-cancel-btn")) $("live-edit-cancel-btn").onclick = () => closeLiveEditDrawer(true);
  if ($("live-edit-cancel-x")) $("live-edit-cancel-x").onclick = () => closeLiveEditDrawer(true);
  if ($("open-admin-studio-btn")) $("open-admin-studio-btn").onclick = () => {
    if (!$("live-edit-drawer")?.hidden) closeLiveEditDrawer(true);
    openAdminStudio();
  };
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

  // Admin tabs
  document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".admin-tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(btn.dataset.adminTab)?.classList.add("active");
    };
  });

  // Admin add / upload buttons
  if ($("admin-add-project-btn")) {
    $("admin-add-project-btn").onclick = async () => {
      if (!db || !state.isAdmin) return;
      const newId = `proj-${Date.now()}`;
      await setDoc(doc(db, "projects", newId), {
        title: "עבודה חדשה", category: "שיפוצים", location: "", description: "",
        image: "./icon.svg", images: [], order: 0, hidden: false
      });
      showToast("➕ נוספה עבודה חדשה — העלה תמונה וערוך פרטים", "success");
    };
  }
  if ($("admin-multi-upload-input")) {
    $("admin-multi-upload-input").onchange = async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length || !db || !state.isAdmin) return;
      setCloudStatus("syncing", `מעלה ${files.length} תמונות...`);
      try {
        for (let i = 0; i < files.length; i++) {
          const compressed = await compressImageForFirestore(files[i], 1100, 480000);
          const newId = `proj-${Date.now()}-${i}`;
          await setDoc(doc(db, "projects", newId), {
            title: `עבודה חדשה #${state.projects.length + i + 1}`,
            category: "שיפוצים", location: "", description: "",
            image: compressed, images: [compressed], order: 0, hidden: false
          });
        }
        setCloudStatus("online", "מסונכרן לענן ✓");
        showToast(`✅ הועלו ${files.length} עבודות חדשות!`, "success");
      } catch (err) {
        showToast(`❌ שגיאה בהעלאה: ${err.message}`, "error");
      } finally {
        e.target.value = "";
      }
    };
  }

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
    renderAdminTrustEditor();
  };
  if ($("admin-add-faq-btn")) $("admin-add-faq-btn").onclick = () => {
    state.draftConfig.faqs.push({ question: "שאלה חדשה?", answer: "" });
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
      const cfg = saveAiConfigFromUi();
      saveAiConfigToCloud(cfg, true).catch(() => {});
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

  // Backup export / import (שומר ומשחזר הכל כולל מפתחות ה-API)
  if ($("export-backup-btn")) {
    $("export-backup-btn").onclick = () => {
      if ($("admin-studio-modal")?.classList.contains("open")) saveAiConfigFromUi();
      const payload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        config: state.draftConfig || state.config,
        projects: state.projects,
        cloudProjects: state.cloudProjects,
        leads: state.leads,
        aiConfig: getAiConfig(),
        theme: localStorage.getItem("avi_theme") || "light"
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `hadad360-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("📤 גיבוי מלא (כולל מפתחות API ותמונות) ירד למכשיר — שמור במקום פרטי", "success");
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
        const projectsToRestore = Array.isArray(parsed.cloudProjects) && parsed.cloudProjects.length
          ? parsed.cloudProjects
          : parsed.projects;
        projectsToRestore.forEach((p, idx) => {
          const { id, isAutoDetected, _dirty, ...rest } = p;
          batch.set(doc(db, "projects", id || `proj-${Date.now()}-${idx}`), {
            ...rest,
            order: rest.order ?? idx + 1,
            hidden: Boolean(rest.hidden)
          });
        });
        await batch.commit();

        if (parsed.aiConfig && typeof parsed.aiConfig === "object") {
          localStorage.setItem(AI_CFG_KEY, JSON.stringify(parsed.aiConfig));
          populateAiSettingsUi();
          await saveAiConfigToCloud(parsed.aiConfig, true);
        }
        if (parsed.theme === "dark" || parsed.theme === "light") {
          localStorage.setItem("avi_theme", parsed.theme);
          document.body.classList.toggle("dark-mode", parsed.theme === "dark");
          if ($("theme-toggle-btn")) $("theme-toggle-btn").textContent = parsed.theme === "dark" ? "☀️" : "🌙";
        }

        showToast("✅ הגיבוי המלא שוחזר (כולל מפתחות AI) ופורסם לענן!", "success");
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
  function getLeadValues() {
    const name = $("lead-name").value.trim();
    const phone = $("lead-phone").value.trim();
    const service = $("lead-service").value;
    const city = $("lead-city").value.trim();
    const details = $("lead-details").value.trim();
    if (name.length < 2 || phone.replace(/\D/g, "").length < 7) {
      statusEl.textContent = "נא למלא שם מלא ומספר טלפון תקין.";
      statusEl.className = "form-status error";
      return null;
    }
    return { name, phone, service, city, details };
  }

  if ($("send-wa-btn")) {
    $("send-wa-btn").onclick = () => {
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
      statusEl.textContent = "פותח וואטסאפ עם ההודעה המוכנה...";
      statusEl.className = "form-status success";
      window.open(buildWhatsAppUrl(b.whatsappNumber, msg), "_blank", "noopener,noreferrer");
    };
  }

  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const vals = getLeadValues();
      if (!vals) return;
      const b = state.config.business || DEFAULT_SITE_CONFIG.business;
      const btn = $("send-form-btn");
      btn.disabled = true;
      statusEl.textContent = "שולח את הפנייה...";
      statusEl.className = "form-status";
      try {
        let sentToCloud = false;
        if (db && isFirebaseConfigured()) {
          await setDoc(doc(db, "leads", `lead-${Date.now()}`), {
            ...vals, status: "new", createdAt: new Date().toISOString()
          });
          sentToCloud = true;
        }
        if (b.formspreeEndpoint && b.formspreeEndpoint.startsWith("https://")) {
          await fetch(b.formspreeEndpoint, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify(vals)
          });
          sentToCloud = true;
        }
        if (sentToCloud) {
          statusEl.textContent = "✅ הפנייה התקבלה בהצלחה! אבי יחזור אליך בהקדם.";
          statusEl.className = "form-status success";
          form.reset();
        } else {
          const subject = encodeURIComponent(`פנייה חדשה מהאתר – ${vals.service} (${vals.name})`);
          const body = encodeURIComponent(`שם: ${vals.name}\nטלפון: ${vals.phone}\nתחום: ${vals.service}\nאזור: ${vals.city}\n\nפרטים:\n${vals.details}`);
          window.location.href = `mailto:${b.email}?subject=${subject}&body=${body}`;
          statusEl.textContent = "פותח את תוכנת המייל לשליחת ההודעה...";
          statusEl.className = "form-status success";
        }
      } catch {
        statusEl.textContent = "אירעה שגיאה בשליחה. מומלץ ללחוץ על כפתור הוואטסאפ או להתקשר ישירות.";
        statusEl.className = "form-status error";
      } finally {
        btn.disabled = false;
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
  if (cachedCfg) state.config = { ...structuredClone(DEFAULT_SITE_CONFIG), ...cachedCfg };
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
