import Joi from "joi";

const schema = Joi.object({
  NODE_ENV: Joi.string().valid("development", "test", "production").default("development"),
  PORT: Joi.number().port().default(4000),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ["postgres", "postgresql"] })
    .required(),
  JWT_SECRET: Joi.string().min(32).required(),
  FRONTEND_ORIGIN: Joi.string()
    .uri({ scheme: ["http", "https"] })
    .required(),
}).unknown(true);

export interface AppConfig {
  databaseUrl: string;
  frontendOrigin: string;
  jwtSecret: string;
  nodeEnv: "development" | "test" | "production";
  port: number;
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
    databaseUrl: value.DATABASE_URL,
    frontendOrigin: value.FRONTEND_ORIGIN,
    jwtSecret: value.JWT_SECRET,
    nodeEnv: value.NODE_ENV,
    port: value.PORT,
  };
}
