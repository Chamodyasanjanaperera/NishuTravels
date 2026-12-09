import {NextResponse} from "next/server";
import {revalidatePath} from "next/cache";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {deleteGalleryPhoto} from "@/lib/gallery-store";

export async function DELETE(
  _request: Request,
  {params}: {params: Promise<{id: string}>},
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({error: "Admin authentication required."}, {status: 401});
  }

  const {id} = await params;
  const removed = await deleteGalleryPhoto(id);
  if (!removed) {
    return NextResponse.json({error: "Photo not found."}, {status: 404});
  }
  revalidatePath("/", "layout");
  return NextResponse.json({deleted: true, id});
}
