import { z } from "zod";

export const loginSchema = z.object({
    email: z.string()
        .trim()
        .email()
        .max(180)
        .transform(value => value.toLowerCase()),

    password: z.string()
    .min(12)
    .max(1024)
    .refine(
        value => Buffer.byteLength(value, "utf8") <= 1024,
        "Password must not exceed 1024 UTF-8 bytes."
    )
}).strict();