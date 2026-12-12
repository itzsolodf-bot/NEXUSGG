import { NextResponse } from "next/server";
import { getStripe, PLANS, siteUrl, type PlanKey } from "@/lib/server/stripe";
import { getServerUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { plan } = (await req.json().catch(() => ({}))) as { plan?: PlanKey };
  if (!plan || !(plan in PLANS)) return NextResponse.json({ error: "invalid plan" }, { status: 400 });
  const stripe = getStripe();
  // No Stripe key → simulated checkout so the full Pro flow is testable immediately.
  if (!stripe) return NextResponse.json({ simulated: true, plan });

  const { sb, user } = await getServerUser();
  let customer: string | undefined;
  if (sb && user) {
    const { data } = await sb.from("profiles").select("stripe_customer_id").eq("id", user.id).maybeSingle();
    customer = data?.stripe_customer_id ?? undefined;
  }
  const p = PLANS[plan];
  const base = siteUrl(req);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    ...(customer ? { customer } : user?.email ? { customer_email: user.email } : {}),
    client_reference_id: user?.id,
    metadata: { user_id: user?.id ?? "", plan },
    subscription_data: { trial_period_days: 7, metadata: { user_id: user?.id ?? "", plan } },
    allow_promotion_codes: true,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: p.amount,
        recurring: { interval: p.interval },
        product_data: { name: p.label, description: "Unlimited AI War Room, Live Voice Coach, VOD Analyzer, Squad sync, PC/Binds optimizer, unlimited Grind Card exports." },
      },
    }],
    success_url: `${base}/settings?checkout=success&plan=${plan}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/settings?checkout=cancelled`,
  });
  return NextResponse.json({ url: session.url });
}

/** Verify a completed session (used on the success redirect when the webhook is slow or not configured). */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("session_id");
  const stripe = getStripe();
  if (!stripe || !id) return NextResponse.json({ active: false });
  const s = await stripe.checkout.sessions.retrieve(id);
  const active = s.status === "complete";
  return NextResponse.json({ active, plan: s.metadata?.plan ?? null });
}
