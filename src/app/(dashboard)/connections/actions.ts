"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { requireUser } from "@/lib/session";
import { revokeConnection } from "@/server/connections";

export async function revoke(clientId: string) {
  const user = await requireUser();
  await revokeConnection(user.id, z.string().parse(clientId));
  refresh();
}
