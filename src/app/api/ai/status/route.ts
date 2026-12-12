import { NextResponse } from "next/server";
import { aiConfigured } from "@/lib/ai/deepseek";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json({ configured: aiConfigured() });
}
