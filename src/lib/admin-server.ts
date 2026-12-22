import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export function verifyAdminAuth(request: Request): NextResponse | null {
  const configuredPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!configuredPassword) {
    return NextResponse.json(
      {
        error:
          "ADMIN_PASSWORD is not configured on the server. Add ADMIN_PASSWORD to .env.local or Vercel Environment Variables.",
      },
      { status: 500 }
    );
  }

  const provided = request.headers.get("x-admin-password")?.trim() || "";
  if (!provided || provided !== configuredPassword) {
    return NextResponse.json({ error: "Invalid admin passcode" }, { status: 401 });
  }

  return null;
}

export function getAdminSupabase(): {
  client: SupabaseClient | null;
  hasServiceKey: boolean;
  error?: string;
} {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const url = rawUrl?.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url) {
    return {
      client: null,
      hasServiceKey: false,
      error: "NEXT_PUBLIC_SUPABASE_URL is not configured.",
    };
  }

  if (serviceKey) {
    return {
      client: createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
      hasServiceKey: true,
    };
  }

  if (anonKey) {
    return {
      client: createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
      hasServiceKey: false,
    };
  }

  return {
    client: null,
    hasServiceKey: false,
    error: "Supabase keys are not configured.",
  };
}
