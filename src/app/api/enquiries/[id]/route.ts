import {NextResponse} from "next/server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {deleteEnquiry, updateEnquiryStatus} from "@/lib/enquiries-store";

export async function PATCH(
  request: Request,
  {params}: {params: Promise<{id: string}>},
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  const {id} = await params;
  let body: {status?: string};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request payload."}, {status: 400});
  }

  try {
    const updated = await updateEnquiryStatus(id, String(body.status ?? ""));
    if (!updated) return NextResponse.json({error: "Enquiry not found."}, {status: 404});
    return NextResponse.json({enquiry: updated});
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not update enquiry.";
    return NextResponse.json({error: message}, {status: 400});
  }
}

export async function DELETE(
  _request: Request,
  {params}: {params: Promise<{id: string}>},
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  const {id} = await params;
  const removed = await deleteEnquiry(id);
  if (!removed) return NextResponse.json({error: "Enquiry not found."}, {status: 404});
  return NextResponse.json({deleted: true, id});
}
