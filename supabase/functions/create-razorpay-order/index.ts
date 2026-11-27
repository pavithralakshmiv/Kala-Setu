// Edge Function: create-razorpay-order  (FUTURE payment provider – deploy only when you add Razorpay)
// Secrets (never in frontend):  supabase secrets set RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=...
// Flow: client calls this with { order_id } -> we read the order amount from the DB (never from the client),
// create a Razorpay order, store provider_order_id on the pending payment row, return { razorpay_order_id, amount }.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: cors })

    const { order_id } = await req.json()
    // RLS: the user can only read their own orders
    const { data: order } = await userClient.from('orders').select('id,total,customer_id,status').eq('id', order_id).single()
    if (!order || order.customer_id !== user.id || order.status === 'cancelled') return new Response(JSON.stringify({ error: 'Order not found' }), { status: 404, headers: cors })

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(`${Deno.env.get('RAZORPAY_KEY_ID')}:${Deno.env.get('RAZORPAY_KEY_SECRET')}`) },
      body: JSON.stringify({ amount: Math.round(Number(order.total) * 100), currency: 'INR', receipt: order.id }),
    })
    const rp = await res.json()
    if (!res.ok) return new Response(JSON.stringify({ error: rp.error?.description ?? 'Payment provider error' }), { status: 502, headers: cors })

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!) // server-side only
    await admin.from('payments').update({ provider: 'razorpay', provider_order_id: rp.id }).eq('order_id', order.id)
    return new Response(JSON.stringify({ razorpay_order_id: rp.id, amount: rp.amount, key_id: Deno.env.get('RAZORPAY_KEY_ID') }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: cors })
  }
})
