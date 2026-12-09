import {NextResponse} from "next/server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {deleteReview, setReviewVisibility} from "@/lib/reviews-store";

export async function PATCH(
  request: Request,
  {params}: {params: Promise<{id: string}>},
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  const {id} = await params;
  let body: {visible?: boolean};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request payload."}, {status: 400});
  }

  if (typeof body.visible !== "boolean") {
    return NextResponse.json({error: "`visible` boolean is required."}, {status: 400});
  }

  const updated = await setReviewVisibility(id, body.visible);
  if (!updated) {
    return NextResponse.json({error: "Review not found."}, {status: 404});
  }

  return NextResponse.json({review: updated});
}

export async function DELETE(
  _request: Request,
  {params}: {params: Promise<{id: string}>},
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  const {id} = await params;
  const removed = await deleteReview(id);
  if (!removed) {
    return NextResponse.json({error: "Review not found."}, {status: 404});
  }

  return NextResponse.json({deleted: true, id});
}
