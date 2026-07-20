import { groq } from "@/lib/groq";

export const runtime = "nodejs";

// Chat-capable models only. Drop audio / safety / TTS models.
const DROP = /whisper|guard|orpheus|allam|tts/i;

export async function GET() {
  try {
    const list = await groq.models.list();
    const ids = list.data
      .map((m) => m.id)
      .filter((id) => !DROP.test(id))
      .sort();
    return Response.json({ models: ids });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
