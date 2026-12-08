const BASE_URL = process.env.EXPO_PUBLIC_HUSIKA_BASE_URL;
const API_KEY = process.env.EXPO_PUBLIC_HUSIKA_API_KEY;

export interface SynthesisResult {
  audioBase64: string;
  /** Engine that actually produced the audio, e.g. "toposa_vits". */
  engine: string;
}

export async function synthesizeSpeechDetailed(
  text: string,
  lang_code: string,
  speed = 1,
): Promise<SynthesisResult> {
  const res = await fetch(`${BASE_URL}/tts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': API_KEY!,
    },
    body: JSON.stringify({ text, lang_code, speed }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Husika API error ${res.status}: ${errText}`);
  }

  const raw = await res.text();
  const data = JSON.parse(raw);

  if (!data || !data.audio_base64) {
    throw new Error(`Bad response: ${raw.slice(0, 200)}`);
  }

  return { audioBase64: data.audio_base64 as string, engine: String(data.engine ?? '') };
}

export async function synthesizeSpeech(
  text: string,
  lang_code: string,
  speed = 1,
): Promise<string> {
  return (await synthesizeSpeechDetailed(text, lang_code, speed)).audioBase64;
}

/**
 * Language codes the server can really serve right now. A fine-tuned model
 * only counts when its engine is enabled on the server; otherwise the server
 * would quietly answer with another voice.
 */
export async function fetchServedCodes(): Promise<Set<string>> {
  const res = await fetch(`${BASE_URL}/languages`, {
    headers: { 'X-API-Key': API_KEY! },
  });
  if (!res.ok) throw new Error(`Husika API error ${res.status}`);
  const data = (await res.json()) as Record<string, { engines_available?: string[] }>;
  const served = new Set<string>();
  for (const [code, info] of Object.entries(data)) {
    if ((info.engines_available ?? []).length > 0) served.add(code);
  }
  return served;
}
