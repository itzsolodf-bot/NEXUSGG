import "server-only";
import Stripe from "stripe";

let stripe: Stripe | null = null;
export function getStripe(): Stripe | null {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  if (!stripe) stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripe;
}

export const PLANS = {
  pro_monthly: { amount: 999, interval: "month" as const, label: "Nexus Pro — Monthly" },
  pro_yearly: { amount: 7999, interval: "year" as const, label: "Nexus Pro — Yearly" },
};
export type PlanKey = keyof typeof PLANS;

export const siteUrl = (req: Request) =>
  process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
