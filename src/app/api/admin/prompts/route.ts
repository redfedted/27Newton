import { NextResponse } from "next/server";
import { getAdminSupabase, verifyAdminAuth } from "@/lib/admin-server";

export async function POST(request: Request) {
  const authError = verifyAdminAuth(request);
  if (authError) return authError;

  const { client, hasServiceKey, error } = getAdminSupabase();
  if (!client) {
    return NextResponse.json({ error: error || "Supabase unavailable" }, { status: 500 });
  }
  if (!hasServiceKey) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY is required on the server to create prompts (RLS blocks anon writes).",
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const code = String(body.code || "").trim();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const vibe = String(body.vibe || "CHILL").toUpperCase();
    const cadence = body.cadence === "weekly" ? "weekly" : "daily";
    const isFeatured = Boolean(body.isFeatured);

    if (!code || !title || !description) {
      return NextResponse.json(
        { error: "Code, title, and description are required." },
        { status: 400 }
      );
    }

    if (isFeatured) {
      await client.from("prompts").update({ is_featured: false }).neq("id", "");
    }

    const id = "p_" + Date.now();
    const { data, error: insertError } = await client
      .from("prompts")
      .insert({
        id,
        code: code.startsWith("#") ? code : `#${code}`,
        title,
        vibe,
        cadence,
        description,
        is_featured: isFeatured,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ prompt: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create prompt" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const authError = verifyAdminAuth(request);
  if (authError) return authError;

  const { client, hasServiceKey, error } = getAdminSupabase();
  if (!client) {
    return NextResponse.json({ error: error || "Supabase unavailable" }, { status: 500 });
  }
  if (!hasServiceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required to update prompts." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Prompt id is required." }, { status: 400 });
    }

    if (body.isFeatured === true) {
      await client.from("prompts").update({ is_featured: false }).neq("id", id);
      const { error: updateErr } = await client
        .from("prompts")
        .update({ is_featured: true })
        .eq("id", id);
      if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    if (body.cadence === "daily" || body.cadence === "weekly") {
      const { error: updateErr } = await client
        .from("prompts")
        .update({ cadence: body.cadence })
        .eq("id", id);
      if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update prompt" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const authError = verifyAdminAuth(request);
  if (authError) return authError;

  const { client, hasServiceKey, error } = getAdminSupabase();
  if (!client) {
    return NextResponse.json({ error: error || "Supabase unavailable" }, { status: 500 });
  }
  if (!hasServiceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required to delete prompts." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Prompt id is required." }, { status: 400 });
  }

  const { error: delErr } = await client.from("prompts").delete().eq("id", id);
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
