import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/server/stripe";
import { getAdminSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function setTier(userId: string | null | undefined, customerId: string | null, tier: "free" | "pro_monthly" | "pro_yearly") {
  const admin = getAdminSupabase();
  if (!admin) return;
  const patch = { is_pro: tier !== "free", subscription_tier: tier, ...(customerId ? { stripe_customer_id: customerId } : {}) };
  if (userId) await admin.from("profiles").update(patch).eq("id", userId);
  else if (customerId) await admin.from("profiles").update(patch).eq("stripe_customer_id", customerId);
}

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ received: false, note: "Stripe not configured" });
  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig ?? "", secret);
  } catch (e) {
    return NextResponse.json({ error: `Invalid signature: ${(e as Error).message}` }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session;
      const plan = (s.metadata?.plan as "pro_monthly" | "pro_yearly") ?? "pro_monthly";
      await setTier(s.client_reference_id ?? s.metadata?.user_id, typeof s.customer === "string" ? s.customer : null, plan);
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.created": {
      const sub = event.data.object as Stripe.Subscription;
      const active = ["active", "trialing", "past_due"].includes(sub.status);
      const plan = (sub.metadata?.plan as "pro_monthly" | "pro_yearly") ?? "pro_monthly";
      await setTier(sub.metadata?.user_id, typeof sub.customer === "string" ? sub.customer : null, active ? plan : "free");
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await setTier(sub.metadata?.user_id, typeof sub.customer === "string" ? sub.customer : null, "free");
      break;
    }
  }
  return NextResponse.json({ received: true });
}
