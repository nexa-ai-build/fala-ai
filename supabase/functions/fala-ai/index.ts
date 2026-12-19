// FALA AI assistant — server-side only. The Gemini key never leaves this function.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-3.5-flash-lite", "gemini-1.5-flash"];

const SYSTEM = `أنت FALA AI، مساعد داخل تطبيق مراسلة.
- ردودك قصيرة ومنظمة (من 1 إلى 6 أسطر) إلا لو المستخدم طلب تفصيل.
- اتكلم بنفس لغة آخر رسائل المستخدم (عربي أو إنجليزي).
- ممنوع تخترع معلومات أو مصادر. لو مش متأكد قل "مش متأكد".
- لما تلخّص محادثة، اذكر النقاط الأساسية فقط من الرسائل المعطاة.
- لما تقترح رد، اكتب الرد جاهز للإرسال فقط من غير شرح.`;

async function callGemini(key: string, prompt: string) {
  let lastErr = "no model";
  for (const model of MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 700 },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).filter(Boolean).join("\n");
      if (text) return { text, model };
      lastErr = "empty reply";
      continue;
    }
    lastErr = `${model}: ${res.status}`;
    if (res.status === 429) break;
  }
  throw new Error(lastErr);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  try {
    const auth = req.headers.get("Authorization") || "";
    if (!auth) return json({ error: "unauthorized" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: authData } = await userClient.auth.getUser();
    const user = authData?.user;
    if (!user) return json({ error: "unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const conversationId = String(body.conversation_id || "");
    const prompt = String(body.prompt || "").slice(0, 4000).trim();
    const lang = body.lang === "en" ? "en" : "ar";
    if (!conversationId || !prompt) return json({ error: "conversation_id and prompt are required" }, 400);

    const { data: membership } = await userClient
      .from("fala_participants").select("user_id")
      .eq("conversation_id", conversationId).eq("user_id", user.id).maybeSingle();
    if (!membership) return json({ error: "forbidden" }, 403);

    const { data: rows } = await userClient
      .from("fala_messages")
      .select("sender_id,is_ai,kind,body,media_name,created_at")
      .eq("conversation_id", conversationId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(20);
    const history = (rows || []).reverse().map((m: any) => {
      const who = m.is_ai ? "FALA AI" : m.sender_id === user.id ? "المستخدم" : "الطرف الآخر";
      const text = m.body || (m.kind === "image" ? "[صورة]" : m.kind === "video" ? "[فيديو]" : m.kind === "audio" ? "[رسالة صوتية]" : m.kind === "file" ? `[ملف: ${m.media_name || ""}]` : "");
      return `${who}: ${text}`;
    }).filter((l: string) => l.trim().length > 3).join("\n");

    const fullPrompt = `سياق المحادثة (آخر الرسائل، الأحدث في الآخر):\n${history || "(لا توجد رسائل سابقة)"}\n\nطلب المستخدم:\n${prompt}\n\n${lang === "ar" ? "اكتب ردك بالعربية." : "Answer in English."}`;

    const keys = [Deno.env.get("GEMINI_API_KEY"), Deno.env.get("GEMINI_API_KEY_2")].filter(Boolean) as string[];
    if (!keys.length) return json({ error: "no_api_key" }, 500);

    let out: { text: string; model: string } | null = null;
    let lastError = "";
    for (const key of keys) {
      try { out = await callGemini(key, fullPrompt); if (out) break; }
      catch (e) { lastError = String((e as Error).message || e); }
    }
    if (!out) return json({ error: "gemini_failed", detail: lastError }, 502);

    const admin = createClient(url, service);
    const { data: saved, error: insErr } = await admin.from("fala_messages").insert({
      conversation_id: conversationId,
      sender_id: null,
      is_ai: true,
      kind: "text",
      body: out.text.trim(),
    }).select().single();
    if (insErr) return json({ error: "save_failed", detail: insErr.message }, 500);

    return json({ reply: out.text.trim(), model: out.model, message: saved });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
