import Joi from "joi";

function normalizeAiServiceUrl(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }
  const url = new URL(trimmed);
  const path = url.pathname.replace(/\/+$/, "");

  if (!path || path === "/") {
    url.pathname = "/chat";
  } else if (path !== "/chat" && !path.endsWith("/chat")) {
    url.pathname = `${path}/chat`;
  } else {
    url.pathname = path;
  }

  return url.toString().replace(/\/$/, "");
}

const schema = Joi.object({
  NODE_ENV: Joi.string().valid("development", "test", "production").default("development"),
  PORT: Joi.number().port().default(4000),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ["postgres", "postgresql"] })
    .required(),
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_TTL_SECONDS: Joi.number().integer().min(300).max(604800).default(28800),
  FRONTEND_ORIGIN: Joi.string()
    .uri({ scheme: ["http", "https"] })
    .required(),
  AI_SERVICE_URL: Joi.string()
    .uri({ scheme: ["http", "https"] })
    .allow("")
    .default(""),
  SERVICE_API_TOKEN: Joi.string().allow("").default(""),
}).unknown(true);

export interface AppConfig {
  aiServiceUrl: string;
  databaseUrl: string;
  frontendOrigin: string;
  jwtAccessTtlSeconds: number;
  jwtSecret: string;
  nodeEnv: "development" | "test" | "production";
  port: number;
  serviceApiToken: string;
}

export function loadConfig(environment: NodeJS.ProcessEnv = process.env): AppConfig {
  const { error, value } = schema.validate(environment, {
    abortEarly: false,
    convert: true,
  });

  if (error) {
    const invalidKeys = error.details.map(({ context }) => context?.key).filter(Boolean);
    throw new Error(`Invalid environment configuration: ${invalidKeys.join(", ")}`);
  }

  return {
    aiServiceUrl: normalizeAiServiceUrl(value.AI_SERVICE_URL),
    databaseUrl: value.DATABASE_URL,
    frontendOrigin: value.FRONTEND_ORIGIN,
    jwtAccessTtlSeconds: value.JWT_ACCESS_TTL_SECONDS,
    jwtSecret: value.JWT_SECRET,
    nodeEnv: value.NODE_ENV,
    port: value.PORT,
    serviceApiToken: value.SERVICE_API_TOKEN,
  };
}
