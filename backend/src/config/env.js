import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),

    PORT: z.coerce.number()
        .int()
        .min(1)
        .max(65535)
        .default(4000),

    FRONTEND_ORIGIN: z.string()
        .url()
        .default("http://localhost:5173"),

    LOG_LEVEL: z
        .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
        .default("debug"),

    APP_DATABASE_URL: z.string().url(),

    JWT_ACCESS_SECRET: z.string().min(32),

    JWT_ISSUER: z.string().min(1)
        .default("gym-management-api"),

    JWT_AUDIENCE: z.string().min(1)
        .default("gym-management-web"),

    JWT_ACCESS_TTL_SECONDS: z.coerce.number()
        .int()
        .min(300)
        .max(1800)
        .default(900),

    REFRESH_TOKEN_TTL_DAYS: z.coerce.number()
        .int()
        .min(1)
        .max(30)
        .default(7),

        CSRF_SECRET: z.string()
        .min(43)
        .refine(
            value => Buffer.from(value, "base64url").length >= 32,
            "CSRF_SECRET must contain at least 32 random bytes"
        )
}).superRefine((config, ctx) => {
    const origin = new URL(config.FRONTEND_ORIGIN);

    // FRONTEND_ORIGIN must be an origin, not a URL containing a path.
    if (origin.origin !== config.FRONTEND_ORIGIN) {
        ctx.addIssue({
            code: "custom",
            path: ["FRONTEND_ORIGIN"],
            message: "FRONTEND_ORIGIN must contain only the scheme, host and port."
        });
    }

    if (config.NODE_ENV === "production") {
        if (!process.env.FRONTEND_ORIGIN) {
            ctx.addIssue({
                code: "custom",
                path: ["FRONTEND_ORIGIN"],
                message: "FRONTEND_ORIGIN must be explicitly configured in production."
            });
        }

        if (origin.protocol !== "https:") {
            ctx.addIssue({
                code: "custom",
                path: ["FRONTEND_ORIGIN"],
                message: "Production frontend origin must use HTTPS."
            });
        }
    }
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
    console.error("Invalid environment configuration:");
    console.error(result.error.flatten().fieldErrors);
    process.exit(1);
}

export const env = result.data;