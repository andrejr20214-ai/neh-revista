import {
  fetchSiteFromFirestore,
  saveSiteToFirestore,
  fetchSubmissionsFromFirestore,
  upsertSubmissionToFirestore
} from "./firebase.js";

const KEYS = {
  site: "neh_site_v1",
  subs: "neh_subs_v1",
  auth: "neh_panel_auth_v1"
};

export const STATUS_LABELS = {
  recebido: "Recebido",
  revisao: "Em Revisão",
  revisoes: "Revisões Solicitadas",
  aceite: "Aceite",
  rejeitado: "Não Aceite"
};

const FALLBACK_SITE = {
  brand: {
    seal: "NEH",
    title: "História em Movimento",
    subtitle: "NEH-FLUL · Revista Científica Estudantil",
    footer: "Faculdade de Letras da Universidade de Lisboa"
  },
  theme: {
    bg: "#FAFAF8",
    ink: "#141413",
    accent: "#18181B",
    gold: "#A67922",
    line: "#EAE6DF"
  },
  call: {
    edition: "Edição n.º 2",
    deadline: "2027-01-31",
    badge: "Chamada de Artigos Aberta",
    heroTitle: "Tem um artigo científico?",
    heroLead: "Submeta o seu manuscrito para arbitragem por pares e publicação em acesso aberto."
  },
  regulation: {
    title: "Regulamento & Normas Editoriais",
    items: [
      "Artigos científicos: 4.000 a 8.000 palavras (incluindo notas).",
      "Recensões críticas: 1.000 a 2.000 palavras."
    ]
  },
  nav: [
    { label: "Início", href: "./index.html" },
    { label: "Submeter", href: "./submeter.html" },
    { label: "Consultar", href: "./consultar.html" },
    { label: "Arquivo", href: "./arquivo.html" },
    { label: "Regulamento", href: "./regulamento.html" },
    { label: "Painel", href: "./painel.html" }
  ]
};

async function loadJSON(url, fallback) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(res.statusText);
    return await res.json();
  } catch (_) {
    return fallback;
  }
}

export async function getSiteData() {
  try {
    const remote = await fetchSiteFromFirestore();
    if (remote && remote.brand) {
      localStorage.setItem(KEYS.site, JSON.stringify(remote));
      return remote;
    }
  } catch (_) {}

  try {
    const cached = JSON.parse(localStorage.getItem(KEYS.site) || "null");
    if (cached && cached.brand) return cached;
  } catch (_) {}

  const data = await loadJSON("./site.json", FALLBACK_SITE);
  const merged = { ...FALLBACK_SITE, ...data, brand: { ...FALLBACK_SITE.brand, ...(data?.brand || {}) } };
  localStorage.setItem(KEYS.site, JSON.stringify(merged));
  return merged;
}

export async function saveSiteData(data) {
  localStorage.setItem(KEYS.site, JSON.stringify(data));
  try {
    await saveSiteToFirestore(data);
    return true;
  } catch (_) {
    return false;
  }
}

export async function getSubmissions() {
  try {
    const remote = await fetchSubmissionsFromFirestore();
    if (Array.isArray(remote) && remote.length) {
      localStorage.setItem(KEYS.subs, JSON.stringify(remote));
      return remote;
    }
  } catch (_) {}

  try {
    const cached = JSON.parse(localStorage.getItem(KEYS.subs) || "null");
    if (Array.isArray(cached)) return cached;
  } catch (_) {}

  const data = await loadJSON("./submissions.json", []);
  localStorage.setItem(KEYS.subs, JSON.stringify(data));
  return data;
}

export async function saveSubmission(sub) {
  const list = JSON.parse(localStorage.getItem(KEYS.subs) || "[]");
  const idx = list.findIndex((x) => x.code === sub.code);
  if (idx >= 0) list[idx] = sub;
  else list.unshift(sub);
  localStorage.setItem(KEYS.subs, JSON.stringify(list));

  try {
    await upsertSubmissionToFirestore(sub);
    return true;
  } catch (_) {
    return false;
  }
}

export async function saveSubmissions(list) {
  localStorage.setItem(KEYS.subs, JSON.stringify(list));
  try {
    await Promise.all(list.map((sub) => upsertSubmissionToFirestore(sub)));
    return true;
  } catch (_) {
    return false;
  }
}

export function applyTheme(site) {
  const t = site?.theme || {};
  const root = document.documentElement;
  if (t.bg) root.style.setProperty("--bg", t.bg);
  if (t.ink) root.style.setProperty("--ink", t.ink);
  if (t.accent) root.style.setProperty("--accent", t.accent);
  if (t.gold) root.style.setProperty("--gold", t.gold);
  if (t.line) root.style.setProperty("--line", t.line);
}

export function mountChrome(site, currentFile) {
  applyTheme(site);
  const current = "./" + (currentFile || location.pathname.split("/").pop() || "index.html");
  const brand = site?.brand || FALLBACK_SITE.brand;
  const nav = site?.nav || FALLBACK_SITE.nav;

  const header = document.getElementById("site-header");
  if (header) {
    header.innerHTML = `
      <div class="wrap hdr-inner">
        <a class="brand" href="./index.html">
          <span class="seal">${esc(brand.seal || "NEH")}</span>
          <span>
            <strong style="display:block;font-size:15px">${esc(brand.title || "Revista")}</strong>
            <small style="color:var(--muted);font-size:12px">${esc(brand.subtitle || "")}</small>
          </span>
        </a>
        <nav class="nav">
          ${nav.map((item) => {
            const href = item.href.startsWith("./") ? item.href : "./" + item.href;
            return `<a href="${esc(href)}" class="${current === href ? "active" : ""}">${esc(item.label)}</a>`;
          }).join("")}
        </nav>
      </div>`;
  }

  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.innerHTML = `<div class="wrap">${esc(brand.footer || "")}</div>`;
  }
}

export function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

export function esc(v) {
  return String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

export function isPanelUnlocked() {
  return sessionStorage.getItem(KEYS.auth) === "1";
}

export function unlockPanel(pin) {
  if (pin === "2026") {
    sessionStorage.setItem(KEYS.auth, "1");
    return true;
  }
  return false;
}

export function downloadJSON(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
