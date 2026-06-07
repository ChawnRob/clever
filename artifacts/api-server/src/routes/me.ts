import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { GetMeResponse } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { getSubscriptionState } from "../lib/subscription";

const router: IRouter = Router();

router.get("/me", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId!;
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  const state = await getSubscriptionState(user?.stripeCustomerId ?? null);

  res.json(
    GetMeResponse.parse({
      id: userId,
      email: user?.email ?? null,
      subscriptionActive: state.active,
      subscriptionStatus: state.status,
    }),
  );
});

export default router;
