import {NextResponse} from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  isAdminAuthenticated,
  isAdminConfigured,
  verifyAdminPassword,
} from "@/lib/admin-auth";
import {isSupabaseConfigured} from "@/lib/supabase-admin";

export async function GET() {
  const [authenticated] = await Promise.all([isAdminAuthenticated()]);
  return NextResponse.json({
    authenticated,
    configured: isAdminConfigured(),
    storage: isSupabaseConfigured() ? "supabase" : "local",
  });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      {error: "ADMIN_SECRET is not configured on the server."},
      {status: 503},
    );
  }

  let body: {password?: string};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request body."}, {status: 400});
  }

  if (!verifyAdminPassword(String(body.password ?? ""))) {
    return NextResponse.json({error: "Incorrect admin passcode."}, {status: 401});
  }

  const response = NextResponse.json({authenticated: true});
  response.cookies.set(ADMIN_COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({authenticated: false});
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
