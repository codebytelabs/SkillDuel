import { z } from "zod";

const EnvSchema = z.object({
  DATABASE_URL: z.string().url().default("postgresql://localhost:5432/skillduel_dev"),
  REDIS_URL: z.string().url().default("redis://localhost:6379"),
  STORAGE_DRIVER: z.enum(["local", "r2"]).default("local"),
  LOCAL_R2_DIR: z.string().min(1).default(".local-r2"),
  NEXT_PUBLIC_REALTIME_URL: z.string().url().default("ws://localhost:2567"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(16)
    .default("local-dev-secret-skillduel-2026-change-in-prod"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type AppEnv = z.infer<typeof EnvSchema>;

export function getEnv(overrides: NodeJS.ProcessEnv = process.env): AppEnv {
  return EnvSchema.parse({
    DATABASE_URL: overrides.DATABASE_URL || undefined,
    REDIS_URL: overrides.REDIS_URL || undefined,
    STORAGE_DRIVER: overrides.STORAGE_DRIVER || undefined,
    LOCAL_R2_DIR: overrides.LOCAL_R2_DIR || undefined,
    NEXT_PUBLIC_REALTIME_URL: overrides.NEXT_PUBLIC_REALTIME_URL || undefined,
    BETTER_AUTH_SECRET: overrides.BETTER_AUTH_SECRET || undefined,
    BETTER_AUTH_URL: overrides.BETTER_AUTH_URL || undefined,
    NODE_ENV: overrides.NODE_ENV || undefined,
  });
}
