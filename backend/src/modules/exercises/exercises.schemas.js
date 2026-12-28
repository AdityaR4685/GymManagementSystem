import { z } from "zod";

const text = max => z.string()
    .trim()
    .min(1)
    .max(max);

const difficultySchema = z.enum([
    "BEGINNER",
    "INTERMEDIATE",
    "ADVANCED"
]);

const metValueSchema = z.union([
    z.number().finite(),
    z.string().trim()
])
    .transform(String)
    .refine(
        value => /^\d{1,2}(\.\d{1,2})?$/.test(value),
        "MET value must have at most two decimal places."
    )
    .refine(
        value => Number(value) > 0 && Number(value) <= 99.99,
        "MET value must be between 0.01 and 99.99."
    );

export const createExerciseSchema = z.object({
    categoryId: z.string().uuid(),

    name: text(120),
    targetMuscle: text(100),

    difficultyLevel: difficultySchema.default("BEGINNER"),

    instructions: text(10000),
    safetyGuidance: text(5000).nullable().optional(),

    defaultMetValue: metValueSchema.nullable().optional()
}).strict();

export const updateExerciseSchema = z.object({
    categoryId: z.string().uuid().optional(),

    name: text(120).optional(),
    targetMuscle: text(100).optional(),

    difficultyLevel: difficultySchema.optional(),

    instructions: text(10000).optional(),
    safetyGuidance: text(5000).nullable().optional(),

    defaultMetValue: metValueSchema.nullable().optional()
}).strict().refine(
    data => Object.keys(data).length > 0,
    "At least one field must be provided."
);

export const exerciseListQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(100000).default(0),

    categoryId: z.string().uuid().optional(),
    targetMuscle: text(100).optional(),
    difficultyLevel: difficultySchema.optional(),

    isActive: z.enum(["true", "false"])
        .default("true")
        .transform(value => value === "true")
}).strict();

export const exerciseIdSchema = z.string().uuid();