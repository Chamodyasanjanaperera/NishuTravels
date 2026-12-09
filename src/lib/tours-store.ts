import {promises as fs} from "node:fs";
import path from "node:path";
import {tours as defaultTours, type Tour} from "@/data/tours";
import {photos, type Photo} from "@/data/photos";
import {getSupabaseAdmin} from "./supabase-admin";

const DATA_DIR = path.join(process.cwd(), "data");
const TOURS_FILE = path.join(DATA_DIR, "tours.json");

export type TourInput = {
  slug?: string;
  title: string;
  duration: string;
  theme: string;
  destinations: string[];
  description: string;
  photoSrc?: string;
  photoAlt?: string;
  highlights: string[];
  itinerary: {title: string; detail: string}[];
  faqQuestion?: string;
  faqAnswer?: string;
};

type TourRow = {
  slug: string;
  title: string;
  duration: string;
  theme: string;
  destinations: string[];
  description: string;
  photo: Photo;
  highlights: string[];
  itinerary: {title: string; detail: string}[];
  gallery: Photo[];
  faq: {question: string; answer: string};
  sort_order?: number;
};

function rowToTour(row: TourRow): Tour {
  return {
    slug: row.slug,
    title: row.title,
    duration: row.duration,
    theme: row.theme,
    destinations: Array.isArray(row.destinations) ? row.destinations : [],
    description: row.description,
    photo: row.photo ?? photos.hero,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    itinerary: Array.isArray(row.itinerary) ? row.itinerary : [],
    gallery: Array.isArray(row.gallery) && row.gallery.length ? row.gallery : [row.photo ?? photos.hero],
    faq: row.faq ?? {question: "", answer: ""},
  };
}

function tourToRow(tour: Tour, sortOrder: number): TourRow {
  return {
    slug: tour.slug,
    title: tour.title,
    duration: tour.duration,
    theme: tour.theme,
    destinations: tour.destinations,
    description: tour.description,
    photo: tour.photo,
    highlights: tour.highlights,
    itinerary: tour.itinerary,
    gallery: tour.gallery,
    faq: tour.faq,
    sort_order: sortOrder,
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function resolvePhoto(src?: string, alt?: string, fallbackTitle = "Sri Lanka tour"): Photo {
  const cleanSrc = (src ?? "").trim();
  const preset = Object.values(photos).find((p) => p.src === cleanSrc);
  if (preset) {
    return {src: preset.src, alt: (alt ?? "").trim() || preset.alt};
  }
  if (cleanSrc.startsWith("/") || /^https?:\/\//i.test(cleanSrc)) {
    return {src: cleanSrc, alt: (alt ?? "").trim() || fallbackTitle};
  }
  return photos.hero;
}

function normalizeList(items: string[], maxLen = 120): string[] {
  return items
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean);
}

function normalizeItinerary(items: {title: string; detail: string}[]): {title: string; detail: string}[] {
  return items
    .map((item) => ({
      title: String(item.title ?? "").trim().slice(0, 120),
      detail: String(item.detail ?? "").trim().slice(0, 500),
    }))
    .filter((item) => item.title.length > 0 || item.detail.length > 0);
}

async function readLocalStore(): Promise<Tour[]> {
  try {
    const raw = await fs.readFile(TOURS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.error("[tours-store] Local read failed:", err);
      return defaultTours;
    }
  }
  try {
    await writeLocalStore(defaultTours);
  } catch {
    // Ignore read-only filesystem (e.g. Vercel serverless)
  }
  return defaultTours;
}

async function writeLocalStore(items: Tour[]): Promise<void> {
  await fs.mkdir(DATA_DIR, {recursive: true});
  const tmpFile = `${TOURS_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(items, null, 2), "utf8");
  await fs.rename(tmpFile, TOURS_FILE);
}

export async function listTours(): Promise<Tour[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const {data, error} = await supabase
        .from("tours")
        .select("*")
        .order("sort_order", {ascending: true})
        .order("created_at", {ascending: true});

      if (error) {
        console.error("[tours-store] Supabase listTours error:", error.message);
        return defaultTours;
      }

      if (!data || data.length === 0) {
        const seedRows = defaultTours.map((t, i) => tourToRow(t, i));
        const {error: seedError} = await supabase.from("tours").upsert(seedRows, {onConflict: "slug"});
        if (seedError) console.error("[tours-store] Supabase seedTours error:", seedError.message);
        return defaultTours;
      }

      return (data as TourRow[]).map(rowToTour);
    } catch (err) {
      console.error("[tours-store] Supabase listTours exception:", err);
      return defaultTours;
    }
  }

  return readLocalStore();
}

export async function getTourBySlug(slug: string): Promise<Tour | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const {data, error} = await supabase
        .from("tours")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (error) {
        console.error("[tours-store] Supabase getTourBySlug error:", error.message);
        return defaultTours.find((t) => t.slug === slug) ?? null;
      }
      return data ? rowToTour(data as TourRow) : defaultTours.find((t) => t.slug === slug) ?? null;
    } catch (err) {
      console.error("[tours-store] Supabase getTourBySlug exception:", err);
      return defaultTours.find((t) => t.slug === slug) ?? null;
    }
  }

  const all = await readLocalStore();
  return all.find((t) => t.slug === slug) ?? null;
}

export async function createTour(input: TourInput): Promise<Tour> {
  const title = input.title.trim().slice(0, 120);
  const duration = input.duration.trim().slice(0, 40);
  const theme = input.theme.trim().slice(0, 80);
  const description = input.description.trim().slice(0, 600);

  if (title.length < 3) throw new Error("Package title must be at least 3 characters.");
  if (!duration) throw new Error("Duration is required (e.g. 3 days).");
  if (!description || description.length < 10) throw new Error("Description must be at least 10 characters.");

  const existing = await listTours();
  const baseSlug = slugify(input.slug?.trim() || title) || `tour-${Date.now()}`;
  let slug = baseSlug;
  let suffix = 2;
  while (existing.some((t) => t.slug === slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const photo = resolvePhoto(input.photoSrc, input.photoAlt, title);
  const destinations = normalizeList(input.destinations);
  const highlights = normalizeList(input.highlights);
  const itinerary = normalizeItinerary(input.itinerary);

  const created: Tour = {
    slug,
    title,
    duration,
    theme: theme || "Private Sri Lanka tour",
    destinations: destinations.length ? destinations : ["Sri Lanka"],
    description,
    photo,
    highlights: highlights.length ? highlights : ["Private air-conditioned vehicle", "Flexible local stops"],
    itinerary: itinerary.length
      ? itinerary
      : [{title: `Day 1 · ${title}`, detail: description}],
    gallery: [photo],
    faq: {
      question: (input.faqQuestion ?? "").trim().slice(0, 200) || "Can we customise the stops and pace?",
      answer: (input.faqAnswer ?? "").trim().slice(0, 500) || "Yes. Every Nishu Travels route can be adjusted around your arrival dates, hotels, and interests.",
    },
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {error} = await supabase.from("tours").insert(tourToRow(created, existing.length));
    if (error) throw new Error(`Supabase createTour failed: ${error.message}`);
    return created;
  }

  existing.push(created);
  await writeLocalStore(existing);
  return created;
}

export async function updateTour(slug: string, input: TourInput): Promise<Tour | null> {
  const current = await getTourBySlug(slug);
  if (!current) return null;

  const title = input.title.trim().slice(0, 120);
  const duration = input.duration.trim().slice(0, 40);
  const theme = input.theme.trim().slice(0, 80);
  const description = input.description.trim().slice(0, 600);

  if (title.length < 3) throw new Error("Package title must be at least 3 characters.");
  if (!duration) throw new Error("Duration is required.");
  if (description.length < 10) throw new Error("Description must be at least 10 characters.");

  const photo = input.photoSrc ? resolvePhoto(input.photoSrc, input.photoAlt, title) : current.photo;
  const destinations = normalizeList(input.destinations);
  const highlights = normalizeList(input.highlights);
  const itinerary = normalizeItinerary(input.itinerary);

  const updated: Tour = {
    ...current,
    title,
    duration,
    theme: theme || current.theme,
    destinations: destinations.length ? destinations : current.destinations,
    description,
    photo,
    highlights: highlights.length ? highlights : current.highlights,
    itinerary: itinerary.length ? itinerary : current.itinerary,
    gallery: current.gallery.some((g) => g.src === photo.src) ? current.gallery : [photo, ...current.gallery],
    faq: {
      question: (input.faqQuestion ?? "").trim().slice(0, 200) || current.faq.question,
      answer: (input.faqAnswer ?? "").trim().slice(0, 500) || current.faq.answer,
    },
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {error} = await supabase
      .from("tours")
      .update({
        title: updated.title,
        duration: updated.duration,
        theme: updated.theme,
        destinations: updated.destinations,
        description: updated.description,
        photo: updated.photo,
        highlights: updated.highlights,
        itinerary: updated.itinerary,
        gallery: updated.gallery,
        faq: updated.faq,
        updated_at: new Date().toISOString(),
      })
      .eq("slug", slug);

    if (error) throw new Error(`Supabase updateTour failed: ${error.message}`);
    return updated;
  }

  const existing = await readLocalStore();
  const idx = existing.findIndex((t) => t.slug === slug);
  if (idx === -1) return null;
  existing[idx] = updated;
  await writeLocalStore(existing);
  return updated;
}

export async function deleteTour(slug: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("tours")
      .delete()
      .eq("slug", slug)
      .select("slug");
    if (error) throw new Error(`Supabase deleteTour failed: ${error.message}`);
    return Array.isArray(data) && data.length > 0;
  }

  const existing = await readLocalStore();
  const next = existing.filter((t) => t.slug !== slug);
  if (next.length === existing.length) return false;
  await writeLocalStore(next);
  return true;
}
