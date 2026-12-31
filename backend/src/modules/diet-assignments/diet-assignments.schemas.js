import { z } from "zod";

import {
    dietTemplateMealSchema,
    validateMealsCollection,
    MANDATORY_MEAL_SLOTS
} from "../diet-templates/diet-templates.schemas.js";

const text = max => z.string().trim().min(1).max(max);

export const dateOnlySchema = z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .refine(value => {
        const date = new Date(`${value}T00:00:00.000Z`);

        return (
            !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === value
        );
    }, "Invalid calendar date.");

export const assignDietSchema = z.object({
    sourceTemplateId: z.string().uuid().nullable().optional(),
    planName: text(150).optional(),
    startedAt: dateOnlySchema,
    replaceActive: z.boolean().default(false),
    allergyOverrideNote: text(2000).nullable().optional(),
    meals: z.array(dietTemplateMealSchema).min(MANDATORY_MEAL_SLOTS.length).max(50).optional()
}).strict().superRefine((data, ctx) => {
    const hasTemplate = typeof data.sourceTemplateId === "string";

    if (!hasTemplate) {
        if (!data.planName) {
            ctx.addIssue({
                code: "custom",
                path: ["planName"],
                message: "planName is required when creating a custom diet without a source template."
            });
        }

        if (!data.meals) {
            ctx.addIssue({
                code: "custom",
                path: ["meals"],
                message: "meals are required when creating a custom diet without a source template."
            });
        }
    }

    if (data.meals !== undefined) {
        validateMealsCollection(data.meals, ctx);
    }
});

export const listMemberDietAssignmentsQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(100000).default(0),
    status: z.enum(["ACTIVE", "COMPLETED", "SUPERSEDED", "ARCHIVED"]).optional(),
    includeMeals: z.enum(["true", "false"])
        .default("true")
        .transform(value => value === "true")
}).strict();

export const updateDietAssignmentSchema = z.object({
    planName: text(150).optional(),
    allergyOverrideNote: text(2000).nullable().optional(),
    meals: z.array(dietTemplateMealSchema).min(MANDATORY_MEAL_SLOTS.length).max(50).optional()
}).strict().superRefine((data, ctx) => {
    if (
        data.planName === undefined &&
        data.allergyOverrideNote === undefined &&
        data.meals === undefined
    ) {
        ctx.addIssue({
            code: "custom",
            message: "At least one updatable field must be provided."
        });
        return;
    }

    if (data.meals !== undefined) {
        validateMealsCollection(data.meals, ctx);
    }
});

export const uuidParamSchema = z.string().uuid();
