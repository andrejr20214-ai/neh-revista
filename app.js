import {
  fetchSiteFromFirestore,
  saveSiteToFirestore,
  fetchSubmissionsFromFirestore,
  upsertSubmissionToFirestore
} from "./firebase.js";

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

  const data = await loadJSON("./data/site.json", {});
  localStorage.setItem(KEYS.site, JSON.stringify(data));
  return data;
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

  const cached = localStorage.getItem(KEYS.subs);
  if (cached) return JSON.parse(cached);

  const data = await loadJSON("./data/submissions.json", []);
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
