import { NextResponse } from "next/server";
import { getAdminSupabase, verifyAdminAuth } from "@/lib/admin-server";

export async function PATCH(request: Request) {
  const authError = verifyAdminAuth(request);
  if (authError) return authError;

  const { client, hasServiceKey, error } = getAdminSupabase();
  if (!client) {
    return NextResponse.json({ error: error || "Supabase unavailable" }, { status: 500 });
  }
  if (!hasServiceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required to update merch status." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    const status = String(body.status || "").trim().toUpperCase();

    if (!id || !["QUEUED", "PRINTING", "SHIPPED"].includes(status)) {
      return NextResponse.json({ error: "Valid id and status required." }, { status: 400 });
    }

    const { error: updateErr } = await client
      .from("merch_requests")
      .update({ status })
      .eq("id", id);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update merch request" },
      { status: 500 }
    );
  }
}
