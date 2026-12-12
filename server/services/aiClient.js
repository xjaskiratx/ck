// AI fallback for the website chat: used only when the bots' knowledge has no answer.
//
// Settings (server/.env):
//   GEMINI_API_KEY   Google AI Studio key (empty = AI off; the chat still answers from knowledge)
//   AI_MODEL         default gemini-2.5-flash-lite (cheapest Gemini that handles Hinglish well)
//
// Cost (Dec 2026 list price): $0.10 per 1M input + $0.40 per 1M output tokens; one reply is about
// 1,500 input + 150 output tokens, so roughly ₹18 per 1,000 AI replies. Token use is logged per reply.

const DEFAULT_MODEL = 'gemini-2.5-flash-lite';
const TIMEOUT_MS = 8000;

export const aiEnabled = () => Boolean(process.env.GEMINI_API_KEY);

/**
 * @param {object} args
 * @param {string} args.system        instructions + business facts
 * @param {string} args.message       the customer's message (with context appended)
 * @param {{role:'user'|'bot', text:string}[]} args.history  earlier turns, oldest first
 * @returns {Promise<string|null>}    reply text, or null when AI is off or fails
 */
export async function aiReply({ system, message, history = [] }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.AI_MODEL || DEFAULT_MODEL;
  const contents = [
    ...history.slice(-6).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: String(m.text).slice(0, 600) }] })),
    { role: 'user', parts: [{ text: message }] },
  ];
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.3, maxOutputTokens: 350 },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.warn(`aiClient: ${model} HTTP ${response.status}`);
      return null;
    }
    const data = await response.json();
    const usage = data?.usageMetadata;
    if (usage) console.log(`aiClient: ${model} tokens in=${usage.promptTokenCount ?? '?'} out=${usage.candidatesTokenCount ?? '?'}`);
    const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    return text || null;
  } catch (error) {
    console.warn(`aiClient: ${model} failed (${error.name}: ${error.message})`);
    return null;
  }
}
