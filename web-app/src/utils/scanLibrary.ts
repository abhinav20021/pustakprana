import { PageLesson } from '../types/pustak';

export interface SavedScan {
  id: string;
  title: string;
  subject: string;
  thumbnailDataUrl: string;
  savedAt: number;
  lesson: PageLesson;
}

const STORAGE_KEY = 'pustakprana_saved_scans_v1';
const LEGACY_STORAGE_KEY = 'pustakai_saved_scans_v1';
const MAX_SAVED_SCANS = 8;

export function loadSavedScans(): SavedScan[] {
  if (typeof window === 'undefined') return [];
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    // Seamlessly migrate any scans saved under the legacy PustakAI key
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        raw = legacy;
        try {
          localStorage.setItem(STORAGE_KEY, legacy);
          localStorage.removeItem(LEGACY_STORAGE_KEY);
        } catch {
          // ignore storage migration errors
        }
      }
    }
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_SAVED_SCANS);
  } catch {
    return [];
  }
}

function persistWithQuotaSafety(scans: SavedScan[]): SavedScan[] {
  const list = scans.slice(0, MAX_SAVED_SCANS);
  while (list.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return list;
    } catch {
      // Drop the oldest entry to stay safely under localStorage quota
      list.pop();
    }
  }
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return [];
}

export async function createThumbnailDataUrl(
  sourceDataUrl: string,
  maxSide = 360,
  quality = 0.68
): Promise<string> {
  // Keep compact SVG sample pages directly (tiny & super sharp!)
  if (sourceDataUrl.startsWith('data:image/svg+xml') && sourceDataUrl.length < 18000) {
    return sourceDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 360;
        const h = img.naturalHeight || img.height || 480;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(sourceDataUrl);
          return;
        }
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(sourceDataUrl);
      }
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}

export async function saveScanToLibrary(
  sourceDataUrl: string,
  lesson: PageLesson
): Promise<SavedScan[]> {
  const existing = loadSavedScans();
  if (lesson.abstained) return existing;

  const thumbnailDataUrl = await createThumbnailDataUrl(sourceDataUrl);
  const title = (lesson.title || 'Scanned Textbook Page').trim();
  const subject = (lesson.subject || 'NCERT / Indian Curriculum').trim();

  // Deduplicate by title + subject if rescanned
  const filtered = existing.filter(
    (item) => !(item.title === title && item.subject === subject)
  );

  const entry: SavedScan = {
    id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    subject,
    thumbnailDataUrl,
    savedAt: Date.now(),
    lesson,
  };

  return persistWithQuotaSafety([entry, ...filtered]);
}

export function deleteSavedScan(id: string): SavedScan[] {
  const next = loadSavedScans().filter((item) => item.id !== id);
  return persistWithQuotaSafety(next);
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}
