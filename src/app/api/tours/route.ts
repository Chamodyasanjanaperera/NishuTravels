import {NextResponse} from "next/server";
import {revalidatePath} from "next/cache";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {createTour, listTours, type TourInput} from "@/lib/tours-store";

export async function GET() {
  const tours = await listTours();
  return NextResponse.json({tours});
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  let body: TourInput;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request payload."}, {status: 400});
  }

  try {
    const tour = await createTour({
      slug: body.slug,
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
    revalidatePath("/", "layout");
    return NextResponse.json({tour}, {status: 201});
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not create tour package.";
    return NextResponse.json({error: message}, {status: 400});
  }
}
