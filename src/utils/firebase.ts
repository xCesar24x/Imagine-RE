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

// Firestore hard limit is 1 MiB per document. Keep safe margins.
const MAX_DOC_BYTES = 900_000;
const MAX_MEDIA_DOC_CHARS = 720_000;
const FS_MEDIA_PREFIX = "fsmedia:";

let activeApp: any = null;
let activeDb: any = null;
let activeStorage: any = null;
let activeAuth: any = null;

// Cache bucket availability check so we don't stall for 120s when Storage isn't enabled (Spark plan)
const bucketAvailabilityCache = new Map<string, boolean>();
// In-memory cache of hydrated Firestore media docs: propertyId -> (mediaId -> dataUrl)
const mediaCache = new Map<string, Map<string, string>>();

export const isFsMediaRef = (v: unknown): v is string =>
  typeof v === "string" && v.startsWith(FS_MEDIA_PREFIX);

export function propertyHasFsMedia(p: Property): boolean {
  if (isFsMediaRef(p.image) || isFsMediaRef(p.panorama)) return true;
  if (Array.isArray(p.gallery) && p.gallery.some(isFsMediaRef)) return true;
  if (Array.isArray(p.panoramas) && p.panoramas.some(item => isFsMediaRef(item?.url))) return true;
  return false;
}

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
        activeStorage.maxUploadRetryTime = 15_000;
        activeStorage.maxOperationRetryTime = 15_000;
        activeAuth = getAuth(activeApp);
        return { app: activeApp, db: activeDb, storage: activeStorage, auth: activeAuth, config };
      } else {
        await deleteApp(existingApp);
      }
    }
    activeApp = initializeApp(config);
    activeDb = getFirestore(activeApp);
    activeStorage = getStorage(activeApp);
    activeStorage.maxUploadRetryTime = 15_000;
    activeStorage.maxOperationRetryTime = 15_000;
    activeAuth = getAuth(activeApp);
    return { app: activeApp, db: activeDb, storage: activeStorage, auth: activeAuth, config };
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
  | { ok: true; data: T; note?: string }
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
 * Fast 1-time probe (~200ms) to check if the Firebase Storage bucket actually exists.
 * Prevents the Firebase Storage SDK from hanging 2 minutes (`storage/retry-limit-exceeded`)
 * on projects running the free Spark plan without a Storage bucket.
 */
async function isStorageBucketAvailable(bucket?: string): Promise<boolean> {
  if (!bucket) return false;
  if (bucketAvailabilityCache.has(bucket)) {
    return bucketAvailabilityCache.get(bucket)!;
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?maxResults=1`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    // 404 means the bucket does not exist; 200/401/403 means the bucket exists.
    const exists = res.status !== 404;
    bucketAvailabilityCache.set(bucket, exists);
    return exists;
  } catch {
    return false;
  }
}

/**
 * Re-encodes a base64 image data URL in the browser until it fits cleanly under `maxChars`.
 */
async function fitDataUrl(dataUrl: string, maxWidth: number, startQuality: number, maxChars: number): Promise<string> {
  if (!isDataUrl(dataUrl) || typeof document === "undefined") return dataUrl;
  if (dataUrl.length <= maxChars && maxWidth >= 1600) return dataUrl;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  let width = Math.min(img.naturalWidth || img.width, maxWidth);
  let height = Math.round(((img.naturalHeight || img.height) * width) / (img.naturalWidth || img.width || 1));
  let quality = startQuality;
  let result = dataUrl;

  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext("2d");
    if (!ctx) break;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    result = canvas.toDataURL("image/jpeg", quality);
    if (result.length <= maxChars) return result;
    if (quality > 0.45) {
      quality = Number((quality - 0.12).toFixed(2));
    } else {
      width = Math.round(width * 0.78);
      height = Math.round(height * 0.78);
    }
  }
  return result;
}

function buildCleanPayload(prop: Property): Record<string, any> {
  const cleanPayload: Record<string, any> = {};
  Object.entries(prop).forEach(([k, v]) => {
    if (v !== undefined && k !== "syncPending") cleanPayload[k] = v;
  });
  return cleanPayload;
}

async function uploadDataUrlToStorage(storage: any, dataUrl: string, path: string): Promise<string> {
  const storageRef = ref(storage, path);
  await uploadString(storageRef, dataUrl, "data_url");
  return await getDownloadURL(storageRef);
}

/**
 * Tier 2 (Spark-plan friendly): store each HD photo / 360 panorama as its own doc in
 * `properties/{propertyId}/media/{mediaId}` so unlimited photos work 100% FREE without Storage.
 */
async function saveMediaToFirestoreSubcollection(
  db: any,
  property: Property
): Promise<{ cloudProperty: Property; writtenMedia: Map<string, string> }> {
  const mediaMap = new Map<string, string>(); // dataUrl -> "fsmedia:<id>"
  const docsToWrite: Array<{ id: string; dataUrl: string; kind: string }> = [];
  let gIdx = 0;
  let pIdx = 0;

  // Compact cover thumbnail stays directly on the parent doc so the homepage grid loads fast in 1 query
  const coverThumb = isDataUrl(property.image) && property.image.length > 140_000
    ? await fitDataUrl(property.image, 960, 0.76, 140_000)
    : property.image;

  const registerMedia = async (raw: string, kind: "gallery" | "pano"): Promise<string> => {
    if (!isDataUrl(raw)) return raw;
    if (mediaMap.has(raw)) return mediaMap.get(raw)!;

    const id = kind === "gallery" ? `gallery_${gIdx++}` : `pano_${pIdx++}`;
    const maxW = kind === "pano" ? 3072 : 1600;
    const fitted = await fitDataUrl(raw, maxW, 0.76, MAX_MEDIA_DOC_CHARS);
    const token = `${FS_MEDIA_PREFIX}${id}`;
    mediaMap.set(raw, token);
    docsToWrite.push({ id, dataUrl: fitted, kind });
    return token;
  };

  const galleryRefs: string[] = [];
  for (const item of property.gallery || []) {
    galleryRefs.push(await registerMedia(item, "gallery"));
  }

  const panoramaRef = property.panorama ? await registerMedia(property.panorama, "pano") : "";
  const panoramasRefs = [];
  for (const pano of property.panoramas || []) {
    panoramasRefs.push({ ...pano, url: await registerMedia(pano.url, "pano") });
  }

  // Write all media docs in parallel
  const now = Date.now();
  await Promise.all(
    docsToWrite.map(item =>
      setDoc(doc(db, "properties", property.id, "media", item.id), {
        dataUrl: item.dataUrl,
        kind: item.kind,
        updatedAt: now
      })
    )
  );

  // Cache freshly written media immediately in memory
  const cachedPropMedia = new Map<string, string>(mediaCache.get(property.id) || []);
  docsToWrite.forEach(item => cachedPropMedia.set(item.id, item.dataUrl));
  mediaCache.set(property.id, cachedPropMedia);

  // Best-effort cleanup of stale media docs no longer referenced by this property
  const referencedIds = new Set<string>();
  const track = (v?: string) => {
    if (isFsMediaRef(v)) referencedIds.add(v.slice(FS_MEDIA_PREFIX.length));
  };
  galleryRefs.forEach(track);
  track(panoramaRef);
  panoramasRefs.forEach(p => track(p.url));

  try {
    const existingSnap = await getDocs(collection(db, "properties", property.id, "media"));
    const staleDeletes: Promise<void>[] = [];
    existingSnap.forEach(d => {
      if (!referencedIds.has(d.id)) {
        staleDeletes.push(deleteDoc(d.ref));
        cachedPropMedia.delete(d.id);
      }
    });
    if (staleDeletes.length > 0) await Promise.all(staleDeletes);
  } catch (_) {}

  const cloudProperty: Property = {
    ...property,
    image: coverThumb || "",
    gallery: galleryRefs,
    panorama: panoramaRef,
    panoramas: panoramasRefs
  };

  return { cloudProperty, writtenMedia: cachedPropMedia };
}

/**
 * Tier 3 fallback: if neither Firebase Storage nor the Firestore `media` subcollection rule
 * is active yet, adaptively compress images so the entire property fits inside 1 Firestore doc (< 880 KB).
 */
async function packPropertyIntoSingleDoc(property: Property): Promise<Property> {
  // Deduplicate distinct data URLs to budget size accurately
  const uniqueDataUrls: string[] = [];
  const addUnique = (v?: string) => {
    if (isDataUrl(v) && !uniqueDataUrls.includes(v)) uniqueDataUrls.push(v);
  };
  addUnique(property.image);
  (property.gallery || []).forEach(addUnique);
  addUnique(property.panorama);
  (property.panoramas || []).forEach(p => addUnique(p?.url));

  if (uniqueDataUrls.length === 0) return property;

  const budgetPerImage = Math.max(28_000, Math.floor(740_000 / uniqueDataUrls.length));
  const maxWidth = uniqueDataUrls.length > 10 ? 720 : uniqueDataUrls.length > 5 ? 900 : 1200;
  const compressedMap = new Map<string, string>();

  for (const dataUrl of uniqueDataUrls) {
    const fitted = await fitDataUrl(dataUrl, maxWidth, 0.7, budgetPerImage);
    compressedMap.set(dataUrl, fitted);
  }

  const swap = (v?: string) => (v && compressedMap.has(v) ? compressedMap.get(v)! : v || "");

  return {
    ...property,
    image: swap(property.image),
    gallery: (property.gallery || []).map(g => swap(g)),
    panorama: swap(property.panorama),
    panoramas: (property.panoramas || []).map(p => ({ ...p, url: swap(p.url) }))
  };
}

/**
 * Save or update a property in Firestore.
 * Automatically picks the best available photo backend:
 * 1) Firebase Storage (if Blaze/Storage bucket is provisioned)
 * 2) Firestore `properties/{id}/media` subcollection (100% FREE on Spark plan, unlimited HD photos)
 * 3) Compact single-doc fallback (works even before `media` subcollection rule is published)
 */
export async function savePropertyToFirebase(property: Property): Promise<CloudResult<Property>> {
  const authed = await getAuthedFirebase();
  if (!authed.ok) return authed;
  const { fb } = authed;

  // Check if there are any new base64 images to upload (skip media work on quick status edits of already-saved docs)
  const hasNewGalleryOrPanoData =
    (property.gallery || []).some(isDataUrl) ||
    isDataUrl(property.panorama) ||
    (property.panoramas || []).some(p => isDataUrl(p?.url));
  const hasNewDataUrls =
    hasNewGalleryOrPanoData ||
    (isDataUrl(property.image) && (!propertyHasFsMedia(property) || property.image.length > 140_000));

  let cloudProperty: Property = property;
  let note: string | undefined;

  if (hasNewDataUrls) {
    // Tier 1: Firebase Storage (only if bucket actually exists — avoids 120s timeout!)
    const storageAvailable = await isStorageBucketAvailable(fb.config.storageBucket);
    let uploadedViaStorage = false;

    if (storageAvailable && fb.storage) {
      try {
        const uploads = new Map<string, Promise<string>>();
        const stamp = Date.now();
        let counter = 0;
        const queueUpload = (dataUrl: string, kind: string) => {
          if (!uploads.has(dataUrl)) {
            const path = `images/properties/${property.id}/${kind}_${stamp}_${counter++}.jpg`;
            uploads.set(dataUrl, uploadDataUrlToStorage(fb.storage, dataUrl, path));
          }
        };

        if (isDataUrl(property.image)) queueUpload(property.image, "cover");
        (property.gallery || []).forEach(g => { if (isDataUrl(g)) queueUpload(g, "gallery"); });
        if (isDataUrl(property.panorama)) queueUpload(property.panorama, "pano");
        (property.panoramas || []).forEach(p => { if (isDataUrl(p?.url)) queueUpload(p.url, "pano"); });

        const entries = Array.from(uploads.entries());
        const urls = await Promise.all(entries.map(([, promise]) => promise));
        const resolved = new Map<string, string>();
        entries.forEach(([dataUrl], i) => resolved.set(dataUrl, urls[i]));
        const swap = (v?: string) => (v && resolved.has(v) ? resolved.get(v)! : v || "");

        cloudProperty = {
          ...property,
          image: swap(property.image),
          gallery: (property.gallery || []).map(g => swap(g)),
          panorama: swap(property.panorama),
          panoramas: (property.panoramas || []).map(p => ({ ...p, url: swap(p.url) }))
        };
        uploadedViaStorage = true;
      } catch (e) {
        console.warn("Firebase Storage unavailable, switching to Firestore media storage:", e);
        bucketAvailabilityCache.set(fb.config.storageBucket, false);
      }
    }

    // Tier 2: Firestore `properties/{id}/media` subcollection (FREE on Spark plan, unlimited HD photos)
    if (!uploadedViaStorage) {
      try {
        const subResult = await saveMediaToFirestoreSubcollection(fb.db, property);
        cloudProperty = subResult.cloudProperty;
      } catch (e: any) {
        console.warn("Firestore media subcollection unavailable, using compact single-doc fallback:", e?.code || e);
        // Tier 3: Pack adaptively into a single Firestore document
        cloudProperty = await packPropertyIntoSingleDoc(property);
        note = "Se publicaron las fotos en modo compacto. Si actualizas las reglas de Firestore con la subcolección 'media', las fotos se guardarán en HD sin límite.";
      }
    }
  }

  const cleanPayload = buildCleanPayload(cloudProperty);
  const approxBytes = new Blob([JSON.stringify(cleanPayload)]).size;
  if (approxBytes > MAX_DOC_BYTES) {
    return {
      ok: false,
      reason: "too-large",
      message: `El documento pesa ${(approxBytes / 1024).toFixed(0)} KB y Firestore permite máximo 1 MB. Actualice las reglas de Firestore para habilitar la subcolección 'media' y subir fotos ilimitadas en HD.`
    };
  }

  try {
    await setDoc(doc(fb.db, "properties", property.id), cleanPayload);
    return { ok: true, data: cloudProperty, note };
  } catch (e: any) {
    console.error("Firestore Save Error:", e?.message || e);
    return { ok: false, ...classifyError(e) };
  }
}

/**
 * Hydrates any `fsmedia:<id>` photo/panorama references from `properties/{id}/media`.
 * Uses an in-memory cache so subsequent opens are instant.
 */
export async function resolvePropertyMedia(property: Property): Promise<Property> {
  if (!propertyHasFsMedia(property)) return property;

  let propMap = mediaCache.get(property.id);
  if (!propMap) {
    const fb = await initFirebase();
    if (!fb || !fb.db) return property;
    try {
      const snap = await getDocs(collection(fb.db, "properties", property.id, "media"));
      propMap = new Map<string, string>();
      snap.forEach(docSnap => {
        const data = docSnap.data();
        if (typeof data?.dataUrl === "string") {
          propMap!.set(docSnap.id, data.dataUrl);
        }
      });
      mediaCache.set(property.id, propMap);
    } catch (e) {
      console.error("Error loading property media from Firestore:", e);
      return property;
    }
  }

  const swap = (v?: string): string => {
    if (!v) return "";
    if (!isFsMediaRef(v)) return v;
    const id = v.slice(FS_MEDIA_PREFIX.length);
    return propMap?.get(id) || "";
  };

  const resolvedGallery = (property.gallery || []).map(swap).filter(Boolean);
  const resolvedPanorama = swap(property.panorama);
  const resolvedPanoramas = (property.panoramas || [])
    .map(p => ({ ...p, url: swap(p.url) }))
    .filter(p => Boolean(p.url));

  return {
    ...property,
    image: isFsMediaRef(property.image) ? (swap(property.image) || property.image) : property.image,
    gallery: resolvedGallery,
    panorama: resolvedPanorama,
    panoramas: resolvedPanoramas
  };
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

/** Delete a property (and any Firestore media subcollection docs) from Firestore. */
export async function deletePropertyFromFirebase(propertyId: string): Promise<CloudResult> {
  const authed = await getAuthedFirebase();
  if (!authed.ok) return authed;
  try {
    // Best-effort cleanup of media subcollection
    try {
      const mediaSnap = await getDocs(collection(authed.fb.db, "properties", propertyId, "media"));
      if (!mediaSnap.empty) {
        await Promise.all(mediaSnap.docs.map(d => deleteDoc(d.ref)));
      }
    } catch (_) {}
    mediaCache.delete(propertyId);

    await deleteDoc(doc(authed.fb.db, "properties", propertyId));
    return { ok: true, data: undefined };
  } catch (e) {
    console.error("Firestore Delete Error:", e);
    return { ok: false, ...classifyError(e) };
  }
}
