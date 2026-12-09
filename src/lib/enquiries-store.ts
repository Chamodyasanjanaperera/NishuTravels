import {promises as fs} from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {getSupabaseAdmin} from "./supabase-admin";
import {ENQUIRY_STATUSES, type Enquiry, type EnquiryStatus} from "./enquiries-types";

export {ENQUIRY_STATUSES, type Enquiry, type EnquiryStatus};

type EnquiryRow = {
  id: string;
  name: string;
  travel_date: string;
  travelers: number;
  pickup: string;
  tour: string;
  duration: string;
  requirements: string;
  contact_info: string;
  status: EnquiryStatus;
  created_at: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
const ENQUIRIES_FILE = path.join(DATA_DIR, "enquiries.json");

function rowToEnquiry(row: EnquiryRow): Enquiry {
  return {
    id: row.id,
    name: row.name,
    travelDate: row.travel_date ?? "",
    travelers: row.travelers ?? 1,
    pickup: row.pickup ?? "",
    tour: row.tour ?? "Custom itinerary",
    duration: row.duration ?? "",
    requirements: row.requirements ?? "",
    contactInfo: row.contact_info ?? "",
    status: row.status ?? "new",
    createdAt: row.created_at,
  };
}

function isValidStatus(value: string): value is EnquiryStatus {
  return (ENQUIRY_STATUSES as readonly string[]).includes(value);
}

async function readLocalStore(): Promise<Enquiry[]> {
  try {
    const raw = await fs.readFile(ENQUIRIES_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

async function writeLocalStore(items: Enquiry[]): Promise<void> {
  await fs.mkdir(DATA_DIR, {recursive: true});
  const tmpFile = `${ENQUIRIES_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(items, null, 2), "utf8");
  await fs.rename(tmpFile, ENQUIRIES_FILE);
}

export async function listEnquiries(): Promise<Enquiry[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("enquiries")
      .select("*")
      .order("created_at", {ascending: false});
    if (error) throw new Error(`Supabase listEnquiries failed: ${error.message}`);
    return ((data ?? []) as EnquiryRow[]).map(rowToEnquiry);
  }

  const all = await readLocalStore();
  return [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addEnquiry(input: {
  name: string;
  travelDate?: string;
  travelers?: number;
  pickup?: string;
  tour?: string;
  duration?: string;
  requirements?: string;
  contactInfo?: string;
}): Promise<Enquiry> {
  const name = input.name.trim().slice(0, 100);
  const travelDate = (input.travelDate ?? "").trim().slice(0, 40);
  const travelers = Math.max(1, Math.min(30, Math.round(Number(input.travelers) || 1)));
  const pickup = (input.pickup ?? "").trim().slice(0, 150);
  const tour = (input.tour ?? "").trim().slice(0, 120) || "Custom itinerary";
  const duration = (input.duration ?? "").trim().slice(0, 60);
  const requirements = (input.requirements ?? "").trim().slice(0, 1000);
  const contactInfo = (input.contactInfo ?? "").trim().slice(0, 140);

  if (name.length < 2) throw new Error("Please enter your name.");

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("enquiries")
      .insert({
        name,
        travel_date: travelDate,
        travelers,
        pickup,
        tour,
        duration,
        requirements,
        contact_info: contactInfo,
        status: "new",
      })
      .select("*")
      .single();
    if (error) throw new Error(`Supabase addEnquiry failed: ${error.message}`);
    return rowToEnquiry(data as EnquiryRow);
  }

  const item: Enquiry = {
    id: crypto.randomUUID(),
    name,
    travelDate,
    travelers,
    pickup,
    tour,
    duration,
    requirements,
    contactInfo,
    status: "new",
    createdAt: new Date().toISOString(),
  };

  const existing = await readLocalStore();
  existing.unshift(item);
  await writeLocalStore(existing);
  return item;
}

export async function updateEnquiryStatus(id: string, status: string): Promise<Enquiry | null> {
  if (!isValidStatus(status)) throw new Error("Invalid enquiry status.");

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("enquiries")
      .update({status})
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(`Supabase updateEnquiryStatus failed: ${error.message}`);
    return data ? rowToEnquiry(data as EnquiryRow) : null;
  }

  const existing = await readLocalStore();
  const target = existing.find((e) => e.id === id);
  if (!target) return null;
  target.status = status;
  await writeLocalStore(existing);
  return target;
}

export async function deleteEnquiry(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const {data, error} = await supabase
      .from("enquiries")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) throw new Error(`Supabase deleteEnquiry failed: ${error.message}`);
    return Array.isArray(data) && data.length > 0;
  }

  const existing = await readLocalStore();
  const next = existing.filter((e) => e.id !== id);
  if (next.length === existing.length) return false;
  await writeLocalStore(next);
  return true;
}
