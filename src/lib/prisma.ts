import "dotenv/config";
import net from "node:net";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// Node.js defaults autoSelectFamilyAttemptTimeout to 250ms, which aborts
// legitimate IPv4 TCP handshakes to remote Neon hosts (>250ms RTT) when IPv6
// addresses are unreachable, causing spurious ETIMEDOUT errors in pg.
if (
  typeof net.getDefaultAutoSelectFamilyAttemptTimeout === "function" &&
  typeof net.setDefaultAutoSelectFamilyAttemptTimeout === "function" &&
  net.getDefaultAutoSelectFamilyAttemptTimeout() < 2000
) {
  net.setDefaultAutoSelectFamilyAttemptTimeout(2000);
}

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
  prismaAdapter?: PrismaPg;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  const adapter =
    globalForPrisma.prismaAdapter ?? new PrismaPg({ connectionString });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prismaAdapter = adapter;
  }

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
