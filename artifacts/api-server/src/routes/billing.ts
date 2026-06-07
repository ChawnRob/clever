import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { getUncachableStripeClient } from "../lib/stripeClient";
import { logger } from "../lib/logger";

const router: IRouter = Router();

interface PriceRow extends Record<string, unknown> {
  price_id: string;
  unit_amount: number | null;
  currency: string;
  interval: string | null;
  product_name: string | null;
}

const CLEVER_PRODUCT_NAME = "Clever Pro";
const CLEVER_EXPECTED_AMOUNT = 1900;
const CLEVER_EXPECTED_CURRENCY = "eur";

/**
 * Returns the canonical Clever Pro monthly plan synced from Stripe, or null if
 * billing isn't configured yet. Deterministically scoped to the Clever Pro
 * product (and expected currency) so a stray cheaper price in the Stripe account
 * can never be selected for checkout. Ties broken by most recently created price.
 */
async function loadMonthlyPlan(): Promise<PriceRow | null> {
  try {
    const result = await db.execute<PriceRow>(sql`
      SELECT
        pr.id AS price_id,
        pr.unit_amount AS unit_amount,
        pr.currency AS currency,
        (pr.recurring->>'interval') AS interval,
        p.name AS product_name
      FROM stripe.prices pr
      JOIN stripe.products p ON p.id = pr.product
      WHERE pr.active = true
        AND p.active = true
        AND (pr.recurring->>'interval') = 'month'
        AND p.name = ${CLEVER_PRODUCT_NAME}
        AND pr.currency = ${CLEVER_EXPECTED_CURRENCY}
      ORDER BY pr.created DESC
      LIMIT 1
    `);
    return result.rows?.[0] ?? null;
  } catch {
    return null;
  }
}

router.get("/billing/plan", async (_req, res): Promise<void> => {
  const plan = await loadMonthlyPlan();
  if (!plan) {
    res.json(null);
    return;
  }
  res.json({
    priceId: plan.price_id,
    productName: plan.product_name ?? "Clever",
    amount: plan.unit_amount ?? 0,
    currency: plan.currency,
    interval: plan.interval ?? "month",
  });
});

function originFromReq(req: {
  protocol: string;
  get: (h: string) => string | undefined;
}): string {
  const domain = process.env.REPLIT_DOMAINS?.split(",")[0];
  if (domain) return `https://${domain}`;
  return `${req.protocol}://${req.get("host")}`;
}

router.post(
  "/billing/checkout",
  requireAuth,
  async (req, res): Promise<void> => {
    const userId = req.userId!;
    const plan = await loadMonthlyPlan();
    if (!plan) {
      res.status(503).json({ error: "Billing not configured" });
      return;
    }

    if (
      plan.unit_amount !== CLEVER_EXPECTED_AMOUNT ||
      plan.currency !== CLEVER_EXPECTED_CURRENCY
    ) {
      logger.error(
        { priceId: plan.price_id, amount: plan.unit_amount, currency: plan.currency },
        "checkout aborted: resolved plan does not match expected Clever Pro price",
      );
      res.status(503).json({ error: "Billing not configured" });
      return;
    }

    try {
      const [user] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, userId));
      if (!user) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }

      const stripe = await getUncachableStripeClient();

      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email ?? undefined,
          metadata: { userId },
        });
        customerId = customer.id;
        await db
          .update(usersTable)
          .set({ stripeCustomerId: customerId })
          .where(eq(usersTable.id, userId));
      }

      const origin = originFromReq(req);
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: "subscription",
        line_items: [{ price: plan.price_id, quantity: 1 }],
        success_url: `${origin}/dashboard?checkout=success`,
        cancel_url: `${origin}/dashboard?checkout=cancel`,
      });

      if (!session.url) {
        res.status(502).json({ error: "Failed to create checkout session" });
        return;
      }
      res.json({ url: session.url });
    } catch (err) {
      logger.error({ err }, "checkout failed");
      res.status(503).json({ error: "Billing not configured" });
    }
  },
);

router.post(
  "/billing/portal",
  requireAuth,
  async (req, res): Promise<void> => {
    const userId = req.userId!;
    try {
      const [user] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, userId));
      if (!user?.stripeCustomerId) {
        res.status(400).json({ error: "No billing account" });
        return;
      }

      const stripe = await getUncachableStripeClient();
      const origin = originFromReq(req);
      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${origin}/dashboard`,
      });
      res.json({ url: session.url });
    } catch (err) {
      logger.error({ err }, "portal failed");
      res.status(503).json({ error: "Billing not configured" });
    }
  },
);

export default router;
