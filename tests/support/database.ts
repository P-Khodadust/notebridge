import { execFileSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import type { TestProject } from "vitest/node";
import { PrismaClient } from "../../src/generated/prisma/client";

/** Creates the test database if needed and brings it up to date, once per run. */
export default async function setup(project: TestProject) {
  const testUrl = project.config.env.DATABASE_URL!;
  const name = new URL(testUrl).pathname.slice(1);

  // `migrate deploy` can't create a database, so connect to the default one to do it.
  const adminUrl = new URL(testUrl);
  adminUrl.pathname = "/postgres";
  const admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: adminUrl.href }) });
  const existing = await admin.$queryRaw<
    unknown[]
  >`SELECT 1 FROM pg_database WHERE datname = ${name}`;
  if (existing.length === 0) await admin.$executeRawUnsafe(`CREATE DATABASE "${name}"`);
  await admin.$disconnect();

  execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: "pipe",
  });
}
