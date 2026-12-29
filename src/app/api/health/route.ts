import { NextResponse, connection } from "next/server";
import { ensureSchema, getDbInfo, pool } from "@/lib/db";
import { logError } from "@/lib/logger";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  await connection();
  try {
    const postgresConfigured = Boolean(process.env.DATABASE_URL);
    if (postgresConfigured) {
      await ensureSchema();
      await pool.query("SELECT 1");
    }
    return NextResponse.json({
      ok: true,
      app: "snooker-tracker",
      firebaseConfigured: isFirebaseConfigured,
      supabaseConfigured: isSupabaseConfigured,
      postgresConfigured,
      ...getDbInfo(),
    });
  } catch (err) {
    logError("Health check failed", err, { route: "/api/health" });
    return NextResponse.json(
      { ok: false, app: "snooker-tracker", error: String(err) },
      { status: 500 }
    );
  }
}
