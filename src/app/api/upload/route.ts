import {promises as fs} from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {NextResponse} from "next/server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSupabaseAdmin, TOUR_PHOTOS_BUCKET} from "@/lib/supabase-admin";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({error: "Expected multipart form data."}, {status: 400});
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({error: "No image file provided."}, {status: 400});
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      {error: "Unsupported file type. Please upload a JPG, PNG, WebP, or AVIF image."},
      {status: 400},
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      {error: "Image is too large. Maximum size is 5 MB."},
      {status: 400},
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const safeBase = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "tour-photo";
  const fileName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}.${ext}`;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const objectPath = `tours/${fileName}`;
    const {error} = await supabase.storage
      .from(TOUR_PHOTOS_BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) {
      return NextResponse.json(
        {error: `Supabase Storage upload failed: ${error.message}`},
        {status: 500},
      );
    }

    const {data} = supabase.storage.from(TOUR_PHOTOS_BUCKET).getPublicUrl(objectPath);
    return NextResponse.json({url: data.publicUrl, storage: "supabase"}, {status: 201});
  }

  // Local fallback: save into public/uploads/ so localhost uploads work immediately
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, {recursive: true});
  await fs.writeFile(path.join(uploadsDir, fileName), buffer);

  return NextResponse.json({url: `/uploads/${fileName}`, storage: "local"}, {status: 201});
}
