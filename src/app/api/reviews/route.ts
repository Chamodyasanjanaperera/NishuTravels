import {NextResponse} from "next/server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {addReview, listReviews} from "@/lib/reviews-store";

export async function GET(request: Request) {
  const {searchParams} = new URL(request.url);
  const wantAll = searchParams.get("all") === "1";
  const isAdmin = wantAll ? await isAdminAuthenticated() : false;

  const reviews = await listReviews({includeHidden: isAdmin});
  return NextResponse.json({reviews, isAdmin});
}

export async function POST(request: Request) {
  let body: {name?: string; trip?: string; rating?: number; message?: string};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request payload."}, {status: 400});
  }

  try {
    const review = await addReview({
      name: String(body.name ?? ""),
      trip: typeof body.trip === "string" ? body.trip : "",
      rating: Number(body.rating ?? 5),
      message: String(body.message ?? ""),
    });
    return NextResponse.json({review}, {status: 201});
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not save review.";
    return NextResponse.json({error: message}, {status: 400});
  }
}
