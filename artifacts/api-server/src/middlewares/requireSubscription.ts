import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { getSubscriptionState } from "../lib/subscription";

/**
 * Gates routes behind an active subscription. Must run after `requireAuth`.
 */
export async function requireSubscription(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = req.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  const state = await getSubscriptionState(user?.stripeCustomerId ?? null);
  if (!state.active) {
    res.status(402).json({ error: "Subscription required" });
    return;
  }
  next();
}
