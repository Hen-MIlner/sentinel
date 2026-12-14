import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const maxDuration = 30;

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const apiKey = process.env.FISH_AUDIO_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Fish Audio isn't configured yet. Add FISH_AUDIO_API_KEY in Vercel and redeploy." },
      { status: 503 },
    );
  }

  let body: { text?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 1800) {
    return NextResponse.json({ error: "Text must be between 1 and 1,800 characters." }, { status: 400 });
  }

  try {
    const response = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        model: process.env.FISH_AUDIO_MODEL || "s3-pro-free",
      },
      body: JSON.stringify({
        text,
        format: "mp3",
        ...(process.env.FISH_AUDIO_VOICE_ID ? { reference_id: process.env.FISH_AUDIO_VOICE_ID } : {}),
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Fish Audio returned an error (" + response.status + "). Check the API key and voice settings." }, { status: 502 });
    }

    return new Response(await response.arrayBuffer(), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Couldn't connect to Fish Audio. Try again." }, { status: 502 });
  }
}
