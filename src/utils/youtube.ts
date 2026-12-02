/**
 * Extract the 11-character YouTube video ID from any standard YouTube link:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID?si=...
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID&t=30s
 */
export function extractYouTubeId(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // If the user pasted a full <iframe> snippet, pull out the src attribute first
  const iframeSrcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  const candidate = iframeSrcMatch ? iframeSrcMatch[1] : trimmed;

  // Accept a bare 11-char ID if pasted directly
  if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
    return candidate;
  }

  try {
    const url = new URL(candidate.startsWith("http") ? candidate : `https://${candidate}`);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = url.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
      const parts = url.pathname.split("/").filter(Boolean);
      const markerIdx = parts.findIndex(p => p === "embed" || p === "shorts" || p === "live" || p === "v");
      if (markerIdx !== -1 && parts[markerIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[markerIdx + 1])) {
        return parts[markerIdx + 1];
      }
    }
  } catch {
    // Fallback regex for slightly malformed strings
    const match = candidate.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }

  return null;
}

/**
 * Returns an inline embeddable YouTube URL (plays inside the page without redirecting to YouTube).
 */
export function getYouTubeEmbedUrl(rawUrl?: string | null, autoplay = false): string | null {
  const id = extractYouTubeId(rawUrl);
  if (!id) return null;
  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
  });
  if (autoplay) params.set("autoplay", "1");
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

/**
 * Returns the YouTube preview thumbnail URL for a given video link.
 */
export function getYouTubeThumbnailUrl(rawUrl?: string | null, highRes = false): string | null {
  const id = extractYouTubeId(rawUrl);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/${highRes ? "maxresdefault" : "hqdefault"}.jpg`;
}

