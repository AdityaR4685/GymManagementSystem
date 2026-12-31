import { z } from "zod";

const text = max => z.string().trim().min(1).max(max);

const fitnessGoalSchema = z.enum([
    "MUSCLE_GAIN",
    "FAT_LOSS",
    "WEIGHT_GAIN"
]);

const foodPreferenceSchema = z.enum([
    "VEG",
    "NON_VEG"
]);

const mealSlotSchema = z.enum([
    "BREAKFAST",
    "LUNCH",
    "EVENING_SNACKS",
    "DINNER",
    "PRE_WORKOUT",
    "POST_WORKOUT"
]);

export const MANDATORY_MEAL_SLOTS = [
    "BREAKFAST",
    "LUNCH",
    "EVENING_SNACKS",
    "DINNER"
];

const OPTIONAL_MEAL_SLOTS = new Set([
    "PRE_WORKOUT",
    "POST_WORKOUT"
]);

export const dietTemplateMealSchema = z.object({
    mealSlot: mealSlotSchema,
    isOptional: z.boolean().optional(),
    foodItems: text(5000),
    nutritionInfo: z.record(z.string(), z.unknown()).nullable().optional(),
    notes: text(2000).nullable().optional(),
    sortOrder: z.number().int().min(1).max(100).default(1)
}).strict().superRefine((meal, ctx) => {
    if (
        MANDATORY_MEAL_SLOTS.includes(meal.mealSlot) &&
        meal.isOptional === true
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["isOptional"],
            message: `${meal.mealSlot} is a mandatory meal slot and cannot be marked optional.`
        });
    }

    if (
        OPTIONAL_MEAL_SLOTS.has(meal.mealSlot) &&
        meal.isOptional === false
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["isOptional"],
            message: `${meal.mealSlot} is an optional meal slot and must have isOptional set to true.`
        });
    }
}).transform(meal => ({
    ...meal,
    isOptional: meal.isOptional ?? OPTIONAL_MEAL_SLOTS.has(meal.mealSlot)
}));

export function validateMealsCollection(meals, ctx) {
    const presentSlots = new Set(meals.map(meal => meal.mealSlot));

    for (const requiredSlot of MANDATORY_MEAL_SLOTS) {
        if (!presentSlots.has(requiredSlot)) {
            ctx.addIssue({
                code: "custom",
                path: ["meals"],
                message: `Mandatory meal slot ${requiredSlot} is missing.`
            });
        }
    }
}

export const createDietTemplateSchema = z.object({
    name: text(150),
    fitnessGoal: fitnessGoalSchema,
    foodPreference: foodPreferenceSchema,
    description: text(5000).nullable().optional(),
    meals: z.array(dietTemplateMealSchema).min(MANDATORY_MEAL_SLOTS.length).max(50)
}).strict().superRefine((data, ctx) => {
    validateMealsCollection(data.meals, ctx);
});

export const updateDietTemplateSchema = z.object({
    name: text(150).optional(),
    fitnessGoal: fitnessGoalSchema.optional(),
    foodPreference: foodPreferenceSchema.optional(),
    description: text(5000).nullable().optional(),
    meals: z.array(dietTemplateMealSchema).min(MANDATORY_MEAL_SLOTS.length).max(50).optional()
}).strict().superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
        ctx.addIssue({
            code: "custom",
            message: "At least one field must be provided."
        });
        return;
    }

    if (data.meals !== undefined) {
        validateMealsCollection(data.meals, ctx);
    }
});

export const dietTemplateListQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(100000).default(0),
    fitnessGoal: fitnessGoalSchema.optional(),
    foodPreference: foodPreferenceSchema.optional(),
    isActive: z.enum(["true", "false"])
        .default("true")
        .transform(value => value === "true")
}).strict();

export const dietTemplateIdSchema = z.string().uuid();
export const memberIdSchema = z.string().uuid();

export const compatibleDietTemplatesQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(100000).default(0)
}).strict();
