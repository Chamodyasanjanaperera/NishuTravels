import {NextResponse} from "next/server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {addEnquiry, listEnquiries} from "@/lib/enquiries-store";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }
  const enquiries = await listEnquiries();
  return NextResponse.json({enquiries});
}

export async function POST(request: Request) {
  let body: {
    name?: string;
    travelDate?: string;
    travelers?: number;
    pickup?: string;
    tour?: string;
    duration?: string;
    requirements?: string;
    contactInfo?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request payload."}, {status: 400});
  }

  try {
    const enquiry = await addEnquiry({
      name: String(body.name ?? ""),
      travelDate: typeof body.travelDate === "string" ? body.travelDate : "",
      travelers: Number(body.travelers ?? 1),
      pickup: typeof body.pickup === "string" ? body.pickup : "",
      tour: typeof body.tour === "string" ? body.tour : "",
      duration: typeof body.duration === "string" ? body.duration : "",
      requirements: typeof body.requirements === "string" ? body.requirements : "",
      contactInfo: typeof body.contactInfo === "string" ? body.contactInfo : "",
    });
    return NextResponse.json({enquiry}, {status: 201});
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not save enquiry.";
    return NextResponse.json({error: message}, {status: 400});
  }
}
