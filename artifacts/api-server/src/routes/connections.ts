import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, connectionsTable, type Connection } from "@workspace/db";
import {
  CreateConnectionBody,
  UpdateConnectionBody,
  GetConnectionParams,
  GetConnectionResponse,
  ListConnectionsResponse,
  RunConnectionActionBody,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { requireSubscription } from "../middlewares/requireSubscription";
import { encryptJson } from "../lib/crypto";
import { checkHealth, runAction } from "../lib/instanceProxy";

const router: IRouter = Router();

router.use("/connections", requireAuth);

function toDto(connection: Connection) {
  return {
    id: connection.id,
    kind: connection.kind,
    label: connection.label,
    baseUrl: connection.baseUrl,
    hasCredentials: Boolean(connection.credentialsEncrypted),
    createdAt: connection.createdAt,
  };
}

async function loadOwned(
  userId: string,
  id: number,
): Promise<Connection | undefined> {
  const [row] = await db
    .select()
    .from(connectionsTable)
    .where(
      and(eq(connectionsTable.id, id), eq(connectionsTable.userId, userId)),
    );
  return row;
}

router.get("/connections", async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(connectionsTable)
    .where(eq(connectionsTable.userId, req.userId!))
    .orderBy(connectionsTable.createdAt);
  res.json(ListConnectionsResponse.parse(rows.map(toDto)));
});

router.post(
  "/connections",
  requireSubscription,
  async (req, res): Promise<void> => {
    const parsed = CreateConnectionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const { kind, label, baseUrl, apiKey } = parsed.data;
    const [row] = await db
      .insert(connectionsTable)
      .values({
        userId: req.userId!,
        kind,
        label,
        baseUrl,
        credentialsEncrypted: apiKey ? encryptJson({ apiKey }) : null,
      })
      .returning();
    res.status(201).json(GetConnectionResponse.parse(toDto(row)));
  },
);

router.get("/connections/:id", async (req, res): Promise<void> => {
  const params = GetConnectionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const row = await loadOwned(req.userId!, params.data.id);
  if (!row) {
    res.status(404).json({ error: "Connection not found" });
    return;
  }
  res.json(GetConnectionResponse.parse(toDto(row)));
});

router.patch("/connections/:id", async (req, res): Promise<void> => {
  const params = GetConnectionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateConnectionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const existing = await loadOwned(req.userId!, params.data.id);
  if (!existing) {
    res.status(404).json({ error: "Connection not found" });
    return;
  }

  const updates: Partial<typeof connectionsTable.$inferInsert> = {};
  if (parsed.data.label !== undefined) updates.label = parsed.data.label;
  if (parsed.data.baseUrl !== undefined) updates.baseUrl = parsed.data.baseUrl;
  if (parsed.data.apiKey !== undefined) {
    updates.credentialsEncrypted = parsed.data.apiKey
      ? encryptJson({ apiKey: parsed.data.apiKey })
      : null;
  }

  const [row] = await db
    .update(connectionsTable)
    .set(updates)
    .where(eq(connectionsTable.id, params.data.id))
    .returning();
  res.json(GetConnectionResponse.parse(toDto(row)));
});

router.delete("/connections/:id", async (req, res): Promise<void> => {
  const params = GetConnectionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .delete(connectionsTable)
    .where(
      and(
        eq(connectionsTable.id, params.data.id),
        eq(connectionsTable.userId, req.userId!),
      ),
    )
    .returning();
  if (!row) {
    res.status(404).json({ error: "Connection not found" });
    return;
  }
  res.sendStatus(204);
});

router.get(
  "/connections/:id/health",
  requireSubscription,
  async (req, res): Promise<void> => {
    const params = GetConnectionParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const row = await loadOwned(req.userId!, params.data.id);
    if (!row) {
      res.status(404).json({ error: "Connection not found" });
      return;
    }
    const result = await checkHealth(row);
    res.json(result);
  },
);

router.post(
  "/connections/:id/action",
  requireSubscription,
  async (req, res): Promise<void> => {
    const params = GetConnectionParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = RunConnectionActionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const row = await loadOwned(req.userId!, params.data.id);
    if (!row) {
      res.status(404).json({ error: "Connection not found" });
      return;
    }
    const result = await runAction(
      row,
      parsed.data.action,
      (parsed.data.params as Record<string, unknown>) ?? {},
    );
    res.json(result);
  },
);

export default router;
