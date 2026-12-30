import { NextResponse } from "next/server";
import { getAdminSupabase, verifyAdminAuth } from "@/lib/admin-server";

export async function DELETE(request: Request) {
  const authError = verifyAdminAuth(request);
  if (authError) return authError;

  const { client, error } = getAdminSupabase();
  if (!client) {
    return NextResponse.json({ error: error || "Supabase unavailable" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Upload id is required." }, { status: 400 });
  }

  const { data: existing } = await client
    .from("uploads")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();

  const { error: delErr } = await client.from("uploads").delete().eq("id", id);
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  const imageUrl = existing?.image_url as string | undefined;
  const marker = "/storage/v1/object/public/journal-photos/";
  if (imageUrl && imageUrl.includes(marker)) {
    const objectPath = imageUrl.split(marker)[1]?.split("?")[0];
    if (objectPath) {
      await client.storage.from("journal-photos").remove([decodeURIComponent(objectPath)]);
    }
  }

  return NextResponse.json({ ok: true });
}
