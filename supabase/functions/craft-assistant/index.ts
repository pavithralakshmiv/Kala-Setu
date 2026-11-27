// Edge Function: craft-assistant  (OPTIONAL AI answers – the app works without it using its built-in craft guide)
// Works with ANY free/self-hosted OpenAI-compatible endpoint. Configure secrets:
//   supabase secrets set LLM_BASE_URL=https://.../v1 LLM_API_KEY=... LLM_MODEL=...
// If not configured it returns { answer: null } and the frontend falls back to the built-in guide.
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const base = Deno.env.get('LLM_BASE_URL'), key = Deno.env.get('LLM_API_KEY'), model = Deno.env.get('LLM_MODEL')
  if (!base || !key || !model) return new Response(JSON.stringify({ answer: null }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  try {
    const { question } = await req.json()
    if (typeof question !== 'string' || question.length > 400) return new Response(JSON.stringify({ answer: null }), { headers: cors })
    const r = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model, max_tokens: 300,
        messages: [
          { role: 'system', content: 'You are the KalaSetu craft guide. Answer briefly (under 120 words) about Indian handicrafts. Be accurate; if unsure, say so. Do not invent historical dates or artisan names.' },
          { role: 'user', content: question },
        ],
      }),
    })
    const j = await r.json()
    return new Response(JSON.stringify({ answer: j.choices?.[0]?.message?.content ?? null }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch {
    return new Response(JSON.stringify({ answer: null }), { headers: cors })
  }
})
