"use client";

import { initializeApp, getApps, getApp, deleteApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  query,
  limit
} from "firebase/firestore";
import { getStorage, ref, uploadString, getDownloadURL } from "firebase/storage";
import { Property } from "@/constants/properties";
import { getPersistentItem } from "./storage";

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export const DEFAULT_FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyC5NBqYqsj3TRFci9ervBWgTh6u46EICfI",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "imagine-re.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "imagine-re",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "imagine-re.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "147669629234",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:147669629234:web:cbc20694a5e2be72677f2b",
};

// Firestore hard limit is 1 MiB per document. Keep a safety margin.
const MAX_DOC_BYTES = 900_000;

let activeApp: any = null;
let activeDb: any = null;
let activeStorage: any = null;
let activeAuth: any = null;

export async function getActiveFirebaseConfig(): Promise<FirebaseConfig> {
  if (typeof window === "undefined") return DEFAULT_FIREBASE_CONFIG;
  const saved = await getPersistentItem<FirebaseConfig>("imagine_firebase_config", DEFAULT_FIREBASE_CONFIG);
  if (saved && saved.apiKey && saved.projectId) {
    return saved;
  }
  return DEFAULT_FIREBASE_CONFIG;
}

export async function initFirebase() {
  if (typeof window === "undefined") return null;
  const config = await getActiveFirebaseConfig();
  if (!config.apiKey || !config.projectId) {
    return null;
  }
  try {
    if (getApps().length > 0) {
      const existingApp = getApp();
      if (existingApp.options.apiKey === config.apiKey) {
        activeApp = existingApp;
        activeDb = getFirestore(activeApp);
        activeStorage = getStorage(activeApp);
        activeAuth = getAuth(activeApp);
        return { app: activeApp, db: activeDb, storage: activeStorage, auth: activeAuth };
      } else {
        await deleteApp(existingApp);
      }
    }
    activeApp = initializeApp(config);
    activeDb = getFirestore(activeApp);
    activeStorage = getStorage(activeApp);
    activeAuth = getAuth(activeApp);
    return { app: activeApp, db: activeDb, storage: activeStorage, auth: activeAuth };
  } catch (e) {
    console.warn("Firebase initialization skipped or misconfigured:", e);
    return null;
  }
}

/** Returns the email of the Firebase user currently signed in (waits for auth to restore), or null. */
export async function getCloudUserEmail(): Promise<string | null> {
  const fb = await initFirebase();
  if (!fb || !fb.auth) return null;
  try {
    await fb.auth.authStateReady();
  } catch (_) {}
  return fb.auth.currentUser ? (fb.auth.currentUser.email || "firebase-user") : null;
}

export type CloudFailureReason =
  | "no-firebase"
  | "not-authenticated"
  | "permission-denied"
  | "upload-failed"
  | "too-large"
  | "unknown";

export type CloudResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; reason: CloudFailureReason; message: string };

async function getAuthedFirebase(): Promise<
  { ok: true; fb: NonNullable<Awaited<ReturnType<typeof initFirebase>>> } | { ok: false; reason: CloudFailureReason; message: string }
> {
  const fb = await initFirebase();
  if (!fb || !fb.db) {
    return { ok: false, reason: "no-firebase", message: "Firebase no está configurado." };
  }
  try {
    await fb.auth.authStateReady();
  } catch (_) {}
  if (!fb.auth.currentUser) {
    return {
      ok: false,
      reason: "not-authenticated",
      message: "No hay sesión iniciada en Firebase Auth (las reglas de seguridad bloquean la escritura)."
    };
  }
  return { ok: true, fb };
}

function classifyError(e: any): { reason: CloudFailureReason; message: string } {
  const code: string = e?.code || "";
  const message: string = e?.message || String(e);
  if (code.includes("permission-denied") || code.includes("unauthorized") || code.includes("unauthenticated")) {
    return { reason: "permission-denied", message };
  }
  return { reason: "unknown", message };
}

const isDataUrl = (v: unknown): v is string => typeof v === "string" && v.startsWith("data:");

/**
 * Uploads a base64 data URL to Firebase Storage and returns its public download URL.
 * Throws on failure (never falls back to embedding base64 into Firestore, which
 * blows past the 1 MiB document limit and silently loses the listing).
 */
async function uploadDataUrl(storage: any, dataUrl: string, path: string): Promise<string> {
  const storageRef = ref(storage, path);
  await uploadString(storageRef, dataUrl, "data_url");
  return await getDownloadURL(storageRef);
}

/**
 * Save or update a property in Firestore. All embedded base64 images (cover, gallery,
 * panoramas) are first uploaded to Storage in parallel and replaced by URLs.
 * On success returns the property as stored in the cloud (with URLs instead of base64).
 */
export async function savePropertyToFirebase(property: Property): Promise<CloudResult<Property>> {
  const authed = await getAuthedFirebase();
  if (!authed.ok) return authed;
  const { fb } = authed;

  // 1. Collect every distinct base64 image and upload them in parallel (deduplicated).
  const uploads = new Map<string, Promise<string>>();
  const stamp = Date.now();
  let counter = 0;
  const queueUpload = (dataUrl: string, kind: string) => {
    if (!uploads.has(dataUrl)) {
      const path = `images/properties/${property.id}/${kind}_${stamp}_${counter++}.jpg`;
      uploads.set(dataUrl, uploadDataUrl(fb.storage, dataUrl, path));
    }
  };

  if (isDataUrl(property.image)) queueUpload(property.image, "cover");
  (property.gallery || []).forEach(g => { if (isDataUrl(g)) queueUpload(g, "gallery"); });
  if (isDataUrl(property.panorama)) queueUpload(property.panorama, "pano");
  (property.panoramas || []).forEach(p => { if (isDataUrl(p?.url)) queueUpload(p.url, "pano"); });

  const resolved = new Map<string, string>();
  try {
    const entries = Array.from(uploads.entries());
    const urls = await Promise.all(entries.map(([, promise]) => promise));
    entries.forEach(([dataUrl], i) => resolved.set(dataUrl, urls[i]));
  } catch (e: any) {
    console.error("Storage Upload Error:", e);
    const { message } = classifyError(e);
    return { ok: false, reason: "upload-failed", message: `No se pudieron subir las fotos a Firebase Storage: ${message}` };
  }

  const swap = (v: string | undefined) => (v && resolved.has(v) ? resolved.get(v)! : v);

  const cloudProperty: Property = {
    ...property,
    image: swap(property.image) || "",
    gallery: (property.gallery || []).map(g => swap(g) || g),
    panorama: swap(property.panorama) || "",
    panoramas: (property.panoramas || []).map(p => ({ ...p, url: swap(p.url) || p.url }))
  };

  // 2. Build a clean payload (Firestore rejects `undefined`; local-only flags are stripped).
  const cleanPayload: Record<string, any> = {};
  Object.entries(cloudProperty).forEach(([k, v]) => {
    if (v !== undefined && k !== "syncPending") cleanPayload[k] = v;
  });

  const approxBytes = new Blob([JSON.stringify(cleanPayload)]).size;
  if (approxBytes > MAX_DOC_BYTES) {
    return {
      ok: false,
      reason: "too-large",
      message: `El documento pesa ${(approxBytes / 1024).toFixed(0)} KB y Firestore permite máximo 1 MB.`
    };
  }

  // 3. Write the document (full overwrite so removed photos/fields don't linger).
  try {
    await setDoc(doc(fb.db, "properties", property.id), cleanPayload);
    return { ok: true, data: cloudProperty };
  } catch (e: any) {
    console.error("Firestore Save Error:", e?.message || e);
    return { ok: false, ...classifyError(e) };
  }
}

/** Fetch all properties from Firestore. Returns null when the cloud could not be reached. */
export async function getPropertiesFromFirebase(): Promise<Property[] | null> {
  const fb = await initFirebase();
  if (!fb || !fb.db) return null;

  try {
    const colRef = collection(fb.db, "properties");
    const snapshot = await getDocs(query(colRef, limit(500)));
    const list: Property[] = [];
    snapshot.forEach(docSnap => {
      list.push({ ...(docSnap.data() as Property), id: docSnap.id });
    });
    return list;
  } catch (e) {
    console.error("Firestore Fetch Error:", e);
    return null;
  }
}

/** Delete a property from Firestore. */
export async function deletePropertyFromFirebase(propertyId: string): Promise<CloudResult> {
  const authed = await getAuthedFirebase();
  if (!authed.ok) return authed;
  try {
    await deleteDoc(doc(authed.fb.db, "properties", propertyId));
    return { ok: true, data: undefined };
  } catch (e) {
    console.error("Firestore Delete Error:", e);
    return { ok: false, ...classifyError(e) };
  }
}
