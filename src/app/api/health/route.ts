import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const start = Date.now();
  try {
    const { data, error } = await supabase
      .from("site_configs")
      .select("section")
      .limit(1);

    if (error) {
      return NextResponse.json(
        {
          status: "error",
          database: "error",
          message: error.message,
          latencyMs: Date.now() - start,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: "ok",
      database: "connected",
      latencyMs: Date.now() - start,
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        status: "error",
        message: err instanceof Error ? err.message : "Unknown error",
        latencyMs: Date.now() - start,
      },
      { status: 500 }
    );
  }
}
