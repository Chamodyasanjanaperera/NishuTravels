import {promises as fs} from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {photos} from "@/data/photos";
import {getSupabaseAdmin} from "./supabase-admin";
import {
  GALLERY_CATEGORIES,
  type GalleryCategory,
  type GalleryPhoto,
} from "./gallery-types";

export {GALLERY_CATEGORIES, type GalleryCategory, type GalleryPhoto};

type GalleryRow = {
  id: string;
  title: string;
  category: GalleryCategory;
  location: string;
  src: string;
  alt: string;
  is_illustration: boolean;
  created_at: string;
};

const DEFAULT_GALLERY: GalleryPhoto[] = [
  {
    id: "seed-sigiriya",
    title: "Sigiriya from above",
    category: "Destinations",
    location: "Cultural Triangle",
    src: photos.hero.src,
    alt: photos.hero.alt,
    isIllustration: true,
    createdAt: "2026-01-01T00:00:07.000Z",
  },
  {
    id: "seed-ella",
    title: "Nine Arches Bridge, Ella",
    category: "Destinations",
    location: "Central Highlands",
    src: photos.ella.src,
    alt: photos.ella.alt,
    isIllustration: true,
    createdAt: "2026-01-01T00:00:06.000Z",
  },
  {
    id: "seed-galle",
    title: "Galle Fort",
    category: "Destinations",
    location: "Southern Coast",
    src: photos.coast.src,
    alt: photos.coast.alt,
    isIllustration: true,
    createdAt: "2026-01-01T00:00:05.000Z",
  },
  {
    id: "seed-mirissa",
    title: "Southern coast",
    category: "Destinations",
    location: "Mirissa",
    src: photos.mirissa.src,
    alt: photos.mirissa.alt,
    isIllustration: true,
    createdAt: "2026-01-01T00:00:04.000Z",
  },
  {
    id: "seed-cultural",
    title: "Looking out from Pidurangala",
    category: "Tour Experiences",
    location: "Sigiriya",
    src: photos.cultural.src,
    alt: photos.cultural.alt,
    isIllustration: true,
    createdAt: "2026-01-01T00:00:03.000Z",
  },
  {
    id: "seed-safari",
    title: "Wildlife in Udawalawe",
    category: "Tour Experiences",
    location: "Udawalawe National Park",
    src: photos.safari.src,
    alt: photos.safari.alt,
    isIllustration: true,
    createdAt: "2026-01-01T00:00:02.000Z",
  },
  {
    id: "seed-vehicle",
    title: "Nishaka and the Nissan Caravan E25",
    category: "Vehicle",
    location: "Sri Lanka",
    src: photos.vehicle.src,
    alt: photos.vehicle.alt,
    isIllustration: false,
    createdAt: "2026-01-01T00:00:01.000Z",
  },
];

const DATA_DIR = path.join(process.cwd(), "data");
const GALLERY_FILE = path.join(DATA_DIR, "gallery.json");

function rowToPhoto(row: GalleryRow): GalleryPhoto {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    location: row.location ?? "",
    src: row.src,
    alt: row.alt,
    isIllustration: Boolean(row.is_illustration),
    createdAt: row.created_at,
  };
}

function isValidCategory(value: string): value is GalleryCategory {
  return (GALLERY_CATEGORIES as readonly string[]).includes(value);
}

async function readLocalStore(): Promise<GalleryPhoto[]> {
  try {
    const raw = await fs.readFile(GALLERY_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.error("[gallery-store] Local read failed:", err);
      return DEFAULT_GALLERY;
    }
  }
  try {
    await writeLocalStore(DEFAULT_GALLERY);
  } catch {
    // Ignore read-only filesystem (e.g. Vercel serverless)
  }
  return DEFAULT_GALLERY;
}

async function writeLocalStore(items: GalleryPhoto[]): Promise<void> {
  await fs.mkdir(DATA_DIR, {recursive: true});
  const tmpFile = `${GALLERY_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(items, null, 2), "utf8");
  await fs.rename(tmpFile, GALLERY_FILE);
}

export async function listGalleryPhotos(): Promise<GalleryPhoto[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const {data, error} = await supabase
        .from("gallery_photos")
        .select("*")
        .order("created_at", {ascending: false});

      if (error) {
        console.error("[gallery-store] Supabase listGalleryPhotos error:", error.message);
        return DEFAULT_GALLERY;
      }

      if (!data || data.length === 0) {
        const seedRows = DEFAULT_GALLERY.map((item) => ({
          title: item.title,
          category: item.category,
          location: item.location,
          src: item.src,
          alt: item.alt,
          is_illustration: Boolean(item.isIllustration),
          created_at: item.createdAt,
        }));
        const {data: inserted, error: seedErr} = await supabase
          .from("gallery_photos")
          .insert(seedRows)
          .select("*")
          .order("created_at", {ascending: false});
        if (seedErr) {
          console.error("[gallery-store] Supabase seedGallery error:", seedErr.message);
          return DEFAULT_GALLERY;
        }
        return ((inserted ?? []) as GalleryRow[]).map(rowToPhoto);
      }

      return (data as GalleryRow[]).map(rowToPhoto);
    } catch (err) {
      console.error("[gallery-store] Supabase listGalleryPhotos exception:", err);
      return DEFAULT_GALLERY;
    }
  }

  const all = await readLocalStore();
  return [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addGalleryPhoto(input: {
  title: string;
  category: string;
  location?: string;
  src: string;
  alt?: string;
}): Promise<GalleryPhoto> {
  const title = input.title.trim().slice(0, 120);
  const location = (input.location ?? "").trim().slice(0, 80);
  const src = input.src.trim();
  const alt = (input.alt ?? "").trim().slice(0, 160) || title;

  if (title.length < 2) throw new Error("Please enter a caption/title (at least 2 characters).");
  if (!isValidCategory(input.category)) throw new Error("Please select a valid category.");
  if (!src.startsWith("/") && !/^https?:\/\//i.test(src)) {
    throw new Error("Please upload a photo or paste a valid https:// image URL.");
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("gallery_photos")
      .insert({
        title,
        category: input.category,
        location,
        src,
        alt,
        is_illustration: false,
      })
      .select("*")
      .single();
    if (error) throw new Error(`Supabase addGalleryPhoto failed: ${error.message}`);
    return rowToPhoto(data as GalleryRow);
  }

  const item: GalleryPhoto = {
    id: crypto.randomUUID(),
    title,
    category: input.category,
    location,
    src,
    alt,
    isIllustration: false,
    createdAt: new Date().toISOString(),
  };

  const existing = await readLocalStore();
  existing.unshift(item);
  await writeLocalStore(existing);
  return item;
}

export async function deleteGalleryPhoto(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("gallery_photos")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) throw new Error(`Supabase deleteGalleryPhoto failed: ${error.message}`);
    return Array.isArray(data) && data.length > 0;
  }

  const existing = await readLocalStore();
  const next = existing.filter((p) => p.id !== id);
  if (next.length === existing.length) return false;
  await writeLocalStore(next);
  return true;
}
