// Edge Function: verify-razorpay-payment  (FUTURE payment provider)
// A payment is marked "paid" ONLY after the HMAC-SHA256 signature from Razorpay is verified here, on the server.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' }

async function hmacHex(secret: string, data: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: cors })

    const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json()
    const { data: order } = await userClient.from('orders').select('id,customer_id').eq('id', order_id).single()
    if (!order || order.customer_id !== user.id) return new Response(JSON.stringify({ error: 'Order not found' }), { status: 404, headers: cors })

    const expected = await hmacHex(Deno.env.get('RAZORPAY_KEY_SECRET')!, `${razorpay_order_id}|${razorpay_payment_id}`)
    if (expected !== razorpay_signature) return new Response(JSON.stringify({ verified: false }), { status: 400, headers: cors })

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    await admin.from('payments').update({ status: 'paid', provider_payment_id: razorpay_payment_id }).eq('order_id', order.id).eq('provider_order_id', razorpay_order_id)
    return new Response(JSON.stringify({ verified: true }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: cors })
  }
})
