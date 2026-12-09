import {promises as fs} from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {getSupabaseAdmin} from "./supabase-admin";

export interface Review {
  id: string;
  name: string;
  trip: string;
  rating: number;
  message: string;
  createdAt: string;
  visible: boolean;
}

type ReviewRow = {
  id: string;
  name: string;
  trip: string;
  rating: number;
  message: string;
  visible: boolean;
  created_at: string;
};

function rowToReview(row: ReviewRow): Review {
  return {
    id: row.id,
    name: row.name,
    trip: row.trip ?? "",
    rating: row.rating,
    message: row.message,
    visible: row.visible,
    createdAt: row.created_at,
  };
}

const DATA_DIR = path.join(process.cwd(), "data");
const REVIEWS_FILE = path.join(DATA_DIR, "reviews.json");

async function readLocalStore(): Promise<Review[]> {
  try {
    const raw = await fs.readFile(REVIEWS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

async function writeLocalStore(reviews: Review[]): Promise<void> {
  await fs.mkdir(DATA_DIR, {recursive: true});
  const tmpFile = `${REVIEWS_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(reviews, null, 2), "utf8");
  await fs.rename(tmpFile, REVIEWS_FILE);
}

export async function listReviews(options?: {includeHidden?: boolean}): Promise<Review[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      let query = supabase
        .from("reviews")
        .select("*")
        .order("created_at", {ascending: false});

      if (!options?.includeHidden) {
        query = query.eq("visible", true);
      }

      const {data, error} = await query;
      if (error) {
        console.error("[reviews-store] Supabase listReviews error:", error.message);
        return [];
      }
      return ((data ?? []) as ReviewRow[]).map(rowToReview);
    } catch (err) {
      console.error("[reviews-store] Supabase listReviews exception:", err);
      return [];
    }
  }

  const all = await readLocalStore();
  const sorted = [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return options?.includeHidden ? sorted : sorted.filter((r) => r.visible);
}

export async function addReview(input: {
  name: string;
  trip?: string;
  rating: number;
  message: string;
}): Promise<Review> {
  const name = input.name.trim().slice(0, 80);
  const trip = (input.trip ?? "").trim().slice(0, 120);
  const message = input.message.trim().slice(0, 1000);
  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));

  if (name.length < 2) {
    throw new Error("Please enter your name (at least 2 characters).");
  }
  if (message.length < 10) {
    throw new Error("Please write a short review (at least 10 characters).");
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("reviews")
      .insert({name, trip, rating, message, visible: true})
      .select("*")
      .single();
    if (error) throw new Error(`Supabase addReview failed: ${error.message}`);
    return rowToReview(data as ReviewRow);
  }

  const review: Review = {
    id: crypto.randomUUID(),
    name,
    trip,
    rating,
    message,
    createdAt: new Date().toISOString(),
    visible: true,
  };

  const existing = await readLocalStore();
  existing.unshift(review);
  await writeLocalStore(existing);
  return review;
}

export async function setReviewVisibility(id: string, visible: boolean): Promise<Review | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("reviews")
      .update({visible})
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(`Supabase setReviewVisibility failed: ${error.message}`);
    return data ? rowToReview(data as ReviewRow) : null;
  }

  const existing = await readLocalStore();
  const target = existing.find((r) => r.id === id);
  if (!target) return null;
  target.visible = visible;
  await writeLocalStore(existing);
  return target;
}

export async function deleteReview(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("reviews")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) throw new Error(`Supabase deleteReview failed: ${error.message}`);
    return Array.isArray(data) && data.length > 0;
  }

  const existing = await readLocalStore();
  const next = existing.filter((r) => r.id !== id);
  if (next.length === existing.length) return false;
  await writeLocalStore(next);
  return true;
}
