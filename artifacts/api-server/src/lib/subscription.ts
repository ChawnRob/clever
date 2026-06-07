import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

export interface SubscriptionState {
  active: boolean;
  status: string | null;
}

const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

/**
 * Resolve the subscription state for a user by querying the Stripe-synced
 * schema. Returns inactive if Stripe isn't configured yet (schema missing)
 * or the user has no customer record.
 */
export async function getSubscriptionState(
  stripeCustomerId: string | null,
): Promise<SubscriptionState> {
  if (!stripeCustomerId) {
    return { active: false, status: null };
  }

  try {
    const result = await db.execute<{ status: string }>(sql`
      SELECT status
      FROM stripe.subscriptions
      WHERE customer = ${stripeCustomerId}
      ORDER BY created DESC
      LIMIT 1
    `);
    const row = result.rows?.[0];
    if (!row) {
      return { active: false, status: null };
    }
    return { active: ACTIVE_STATUSES.has(row.status), status: row.status };
  } catch {
    // Stripe schema not provisioned yet.
    return { active: false, status: null };
  }
}
