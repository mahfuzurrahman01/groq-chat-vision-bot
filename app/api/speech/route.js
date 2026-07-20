import { groq } from "@/lib/groq";

export const runtime = "nodejs";

// Speech-to-text. POST multipart: audio (File).
export async function POST(req) {
  const form = await req.formData();
  const audio = form.get("audio");

  if (!audio || typeof audio === "string") {
    return Response.json({ error: "audio file required" }, { status: 400 });
  }

  try {
    const res = await groq.audio.transcriptions.create({
      file: audio, // Web File works directly with the SDK
      model: "whisper-large-v3-turbo",
      response_format: "verbose_json",
    });
    return Response.json({ text: res.text, duration: res.duration ?? null });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
