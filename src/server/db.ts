import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseUrl } from "@/lib/database-url";

const globalDb = globalThis as typeof globalThis & { senacDb?: PrismaClient };

export function getDb() {
  if (globalDb.senacDb) return globalDb.senacDb;

  const connectionString = databaseUrl();
  if (!connectionString) throw new Error("Configure a conexão com o PostgreSQL.");

  const adapter = new PrismaPg({ connectionString, connectionTimeoutMillis: 5000 });
  globalDb.senacDb = new PrismaClient({ adapter });
  return globalDb.senacDb;
}
