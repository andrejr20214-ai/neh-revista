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
    if (remote) {
      localStorage.setItem(KEYS.site, JSON.stringify(remote));
      return remote;
    }
  } catch (_) {}

  const cached = localStorage.getItem(KEYS.site);
  if (cached) return JSON.parse(cached);

  const data = await loadJSON("./site.json", {
    brand: { title: "História em Movimento", subtitle: "NEH-FLUL" },
    nav: [
      { label: "Início", href: "index.html" },
      { label: "Submeter", href: "submeter.html" },
      { label: "Consultar", href: "consultar.html" },
      { label: "Arquivo", href: "arquivo.html" },
      { label: "Regulamento", href: "regulamento.html" },
      { label: "Painel", href: "painel.html" }
    ]
  });
  localStorage.setItem(KEYS.site, JSON.stringify(data));
  return data;
}

export async function getSubmissions() {
  try {
    const remote = await fetchSubmissionsFromFirestore();
    if (Array.isArray(remote) && remote.length) {
      localStorage.setItem(KEYS.subs, JSON.stringify(remote));
      return remote;
    }
  } catch (_) {}

  const cached = localStorage.getItem(KEYS.subs);
  if (cached) return JSON.parse(cached);

  const data = await loadJSON("./submissions.json", []);
  localStorage.setItem(KEYS.subs, JSON.stringify(data));
  return data;
}

export async function saveSiteData(data) {
  localStorage.setItem(KEYS.site, JSON.stringify(data));
  try { await saveSiteToFirestore(data); return true; } catch (_) { return false; }
}

export async function saveSubmission(sub) {
  const list = JSON.parse(localStorage.getItem(KEYS.subs) || "[]");
  const idx = list.findIndex((x) => x.code === sub.code);
  if (idx >= 0) list[idx] = sub;
  else list.unshift(sub);
  localStorage.setItem(KEYS.subs, JSON.stringify(list));
  try { await upsertSubmissionToFirestore(sub); return true; } catch (_) { return false; }
}
