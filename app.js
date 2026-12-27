const KEYS = {
  site: "neh_site_v1",
  subs: "neh_subs_v1",
  auth: "neh_panel_auth_v1"
};

const STATUS_LABELS = {
  recebido: "Recebido",
  revisao: "Em Revisão",
  revisoes: "Revisões Solicitadas",
  aceite: "Aceite",
  rejeitado: "Não Aceite"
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
  const cached = localStorage.getItem(KEYS.site);
  if (cached) return JSON.parse(cached);
  const data = await loadJSON("./data/site.json", {});
  localStorage.setItem(KEYS.site, JSON.stringify(data));
  return data;
}

export function saveSiteData(data) {
  localStorage.setItem(KEYS.site, JSON.stringify(data));
}

export async function getSubmissions() {
  const cached = localStorage.getItem(KEYS.subs);
  if (cached) return JSON.parse(cached);
  const data = await loadJSON("./data/submissions.json", []);
  localStorage.setItem(KEYS.subs, JSON.stringify(data));
  return data;
}

export function saveSubmissions(list) {
  localStorage.setItem(KEYS.subs, JSON.stringify(list));
}

export function applyTheme(site) {
  const t = site.theme || {};
  const root = document.documentElement;
  if (t.bg) root.style.setProperty("--bg", t.bg);
  if (t.ink) root.style.setProperty("--ink", t.ink);
  if (t.accent) root.style.setProperty("--accent", t.accent);
  if (t.gold) root.style.setProperty("--gold", t.gold);
  if (t.line) root.style.setProperty("--line", t.line);
}

export function mountChrome(site, currentPage) {
  applyTheme(site);
  const current = currentPage || location.pathname.split("/").pop() || "index.html";
  const brand = site.brand || {};
  const nav = site.nav || [];

  const header = document.getElementById("site-header");
  if (header) {
    header.innerHTML = `
      <div class="wrap hdr-inner">
        <a class="brand" href="index.html">
          <span class="seal">${esc(brand.seal || "NEH")}</span>
          <span>
            <strong style="display:block;font-size:15px">${esc(brand.title || "Revista")}</strong>
            <small style="color:var(--muted);font-size:12px">${esc(brand.subtitle || "")}</small>
          </span>
        </a>
        <nav class="nav">
          ${nav.map((item) => `<a href="${esc(item.href)}" class="${current === item.href ? "active" : ""}">${esc(item.label)}</a>`).join("")}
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
  return String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&", "<": "<", ">": ">", '"': """ }[c]));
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

export { STATUS_LABELS };
