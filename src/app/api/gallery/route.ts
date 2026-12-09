import {NextResponse} from "next/server";
import {revalidatePath} from "next/cache";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {addGalleryPhoto, listGalleryPhotos} from "@/lib/gallery-store";

export async function GET() {
  const photos = await listGalleryPhotos();
  return NextResponse.json({photos});
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  let body: {title?: string; category?: string; location?: string; src?: string; alt?: string};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request payload."}, {status: 400});
  }

  try {
    const photo = await addGalleryPhoto({
      title: String(body.title ?? ""),
      category: String(body.category ?? ""),
      location: typeof body.location === "string" ? body.location : "",
      src: String(body.src ?? ""),
      alt: typeof body.alt === "string" ? body.alt : undefined,
    });
    revalidatePath("/", "layout");
    return NextResponse.json({photo}, {status: 201});
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not add photo.";
    return NextResponse.json({error: message}, {status: 400});
  }
}
