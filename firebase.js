import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  orderBy,
  query
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBy2lKBIy4NyfAPggydMOxPXx25pHPLEpk",
  authDomain: "revista-neh-flul.firebaseapp.com",
  databaseURL: "https://revista-neh-flul-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "revista-neh-flul",
  storageBucket: "revista-neh-flul.firebasestorage.app",
  messagingSenderId: "430370132416",
  appId: "1:430370132416:web:d52c996f7ebcfbdbce7825",
  measurementId: "G-W3M50JR6ND"
};

let dbInstance = null;

export function getDb() {
  if (dbInstance) return dbInstance;
  const app = initializeApp(firebaseConfig);
  dbInstance = getFirestore(app);
  return dbInstance;
}

export async function fetchSiteFromFirestore() {
  const db = getDb();
  const snap = await getDoc(doc(db, "config", "site"));
  return snap.exists() ? snap.data() : null;
}

export async function saveSiteToFirestore(data) {
  const db = getDb();
  await setDoc(doc(db, "config", "site"), data, { merge: true });
}

export async function fetchSubmissionsFromFirestore() {
  const db = getDb();
  const q = query(collection(db, "candidaturas"), orderBy("criado", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ code: d.id, ...d.data() }));
}

export async function upsertSubmissionToFirestore(sub) {
  const db = getDb();
  const code = sub.code;
  await setDoc(doc(db, "candidaturas", code), { ...sub, criado: sub.criado || Date.now() }, { merge: true });
}
