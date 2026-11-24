import { Pool } from "pg";
import { createApp } from "./app.js";
import { createPgAuthRepository } from "./auth/repository.js";
import { loadConfig } from "./config/env.js";
import { createPgSalesValidationRepository } from "./sales/repository.js";

const config = loadConfig();
const pool = new Pool({ connectionString: config.databaseUrl });
const app = createApp({
  authRepository: createPgAuthRepository(pool),
  checkDatabase: async () => {
    await pool.query("SELECT 1");
  },
  frontendOrigin: config.frontendOrigin,
  jwtSecret: config.jwtSecret,
  salesValidationRepository: createPgSalesValidationRepository(pool),
});

const server = app.listen(config.port, () => {
  console.info(`Backend listening on port ${config.port}`);
});

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  console.info(`Received ${signal}; shutting down`);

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
