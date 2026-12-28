import { z } from "zod";

const fullNameSchema = z.string()
    .trim()
    .min(1)
    .max(120);

const emailSchema = z.string()
    .trim()
    .email()
    .max(180)
    .transform(value => value.toLowerCase());

const passwordSchema = z.string()
    .min(12)
    .max(1024)
    .refine(
        value => Buffer.byteLength(value, "utf8") <= 1024,
        "Password must not exceed 1024 UTF-8 bytes."
    );

const phoneSchema = z.string()
    .regex(/^\+[1-9]\d{7,14}$/, "Phone number must use E.164 format.")
    .nullable();

const specialisationSchema = z.string()
    .trim()
    .min(1)
    .max(120)
    .nullable();

const permissionFields = {
    canManageExercises: z.boolean().optional(),
    canManageTemplates: z.boolean().optional(),
    canApproveReports: z.boolean().optional()
};

export const createTrainerSchema = z.object({
    fullName: fullNameSchema,
    email: emailSchema,
    password: passwordSchema,

    phoneE164: phoneSchema.optional(),
    specialisation: specialisationSchema.optional(),

    ...permissionFields
}).strict();

export const updateTrainerSchema = z.object({
    fullName: fullNameSchema.optional(),
    email: emailSchema.optional(),

    phoneE164: phoneSchema.optional(),
    specialisation: specialisationSchema.optional(),

    ...permissionFields
}).strict().refine(
    data => Object.keys(data).length > 0,
    "At least one field must be provided."
);

export const trainerStatusSchema = z.object({
    isActive: z.boolean()
}).strict();

export const trainerListQuerySchema = z.object({
    limit: z.coerce.number()
        .int()
        .min(1)
        .max(100)
        .default(50),

    offset: z.coerce.number()
        .int()
        .min(0)
        .max(100000)
        .default(0)
}).strict();

export const trainerIdSchema = z.string().uuid();