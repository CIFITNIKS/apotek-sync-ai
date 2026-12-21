import { Pool } from "pg";
import { createApp } from "./app.js";
import { createPgAuthRepository } from "./auth/repository.js";
import { loadConfig } from "./config/env.js";
import { createPgInventoryRepository } from "./inventory/repository.js";
import { createPgInsightsRepository } from "./insights/repository.js";
import { createPgSalesRepository } from "./sales/repository.js";
import { RealtimeHub } from "./realtime/hub.js";

const config = loadConfig();
const realtimeHub = new RealtimeHub();
const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  query_timeout: 20_000,
  statement_timeout: 15_000,
});
const app = createApp({
  aiService: {
    serviceUrl: config.aiServiceUrl,
    serviceToken: config.serviceApiToken,
    timeoutMs: 15_000,
  },
  authRepository: createPgAuthRepository(pool),
  checkDatabase: async () => {
    await pool.query("SELECT 1");
  },
  frontendOrigin: config.frontendOrigin,
  insightsRepository: createPgInsightsRepository(pool),
  inventoryRepository: createPgInventoryRepository(pool),
  jwtAccessTtlSeconds: config.jwtAccessTtlSeconds,
  jwtSecret: config.jwtSecret,
  salesRepository: createPgSalesRepository(pool),
  realtimeHub,
  pool,
});

const server = app.listen(config.port, () => {
  console.info(`Backend listening on port ${config.port}`);
});

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  console.info(`Received ${signal}; shutting down`);

  realtimeHub.closeAll();
  server.close(async (error) => {
    try {
      await pool.end();
    } catch (poolError) {
      console.error("Failed to close database pool", poolError);
      process.exitCode = 1;
    }

    if (error) {
      console.error("Failed to close HTTP server", error);
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
