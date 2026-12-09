import {NextResponse} from "next/server";
import {revalidatePath} from "next/cache";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {deleteTour, getTourBySlug, updateTour, type TourInput} from "@/lib/tours-store";

export async function GET(
  _request: Request,
  {params}: {params: Promise<{slug: string}>},
) {
  const {slug} = await params;
  const tour = await getTourBySlug(slug);
  if (!tour) return NextResponse.json({error: "Tour package not found."}, {status: 404});
  return NextResponse.json({tour});
}

export async function PATCH(
  request: Request,
  {params}: {params: Promise<{slug: string}>},
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  const {slug} = await params;
  let body: TourInput;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request payload."}, {status: 400});
  }

  try {
    const updated = await updateTour(slug, {
      title: String(body.title ?? ""),
      duration: String(body.duration ?? ""),
      theme: String(body.theme ?? ""),
      destinations: Array.isArray(body.destinations) ? body.destinations.map(String) : [],
      description: String(body.description ?? ""),
      photoSrc: typeof body.photoSrc === "string" ? body.photoSrc : undefined,
      photoAlt: typeof body.photoAlt === "string" ? body.photoAlt : undefined,
      highlights: Array.isArray(body.highlights) ? body.highlights.map(String) : [],
      itinerary: Array.isArray(body.itinerary) ? body.itinerary : [],
      faqQuestion: typeof body.faqQuestion === "string" ? body.faqQuestion : undefined,
      faqAnswer: typeof body.faqAnswer === "string" ? body.faqAnswer : undefined,
    });
    if (!updated) {
      return NextResponse.json({error: "Tour package not found."}, {status: 404});
    }
    revalidatePath("/", "layout");
    return NextResponse.json({tour: updated});
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not update tour package.";
    return NextResponse.json({error: message}, {status: 400});
  }
}

export async function DELETE(
  _request: Request,
  {params}: {params: Promise<{slug: string}>},
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  const {slug} = await params;
  const removed = await deleteTour(slug);
  if (!removed) {
    return NextResponse.json({error: "Tour package not found."}, {status: 404});
  }
  revalidatePath("/", "layout");
  return NextResponse.json({deleted: true, slug});
}
