import { z } from "zod";

const text = max => z.string().trim().min(1).max(max);

const fitnessGoal = z.enum([
    "MUSCLE_GAIN",
    "FAT_LOSS",
    "WEIGHT_GAIN"
]);

const fitnessLevel = z.enum([
    "BEGINNER",
    "INTERMEDIATE",
    "ADVANCED"
]);

const templateType = z.enum([
    "REGULAR_GOAL",
    "BEGINNER_15_DAY"
]);

const weightSchema = z.union([
    z.number().finite(),
    z.string().trim()
])
    .transform(String)
    .refine(
        value => /^\d{1,4}(\.\d{1,2})?$/.test(value),
        "Maximum two decimal places are allowed."
    )
    .refine(
        value => Number(value) > 0 && Number(value) <= 9999.99,
        "Weight must be between 0.01 and 9999.99 kg."
    );

const workoutExerciseSchema = z.object({
    exerciseId: z.string().uuid(),
    sortOrder: z.number().int().min(1).max(100),
    sets: z.number().int().min(1).max(50),
    targetReps: text(30).nullable().optional(),
    recommendedWeightKg: weightSchema.nullable().optional(),
    durationSeconds: z.number().int().min(1).max(86400).nullable().optional(),
    restSeconds: z.number().int().min(0).max(3600).default(60),
    customNotes: text(2000).nullable().optional()
}).strict();

const workoutDaySchema = z.object({
    dayNumber: z.number().int().min(1).max(31),
    dayTitle: text(100),
    isRestDay: z.boolean().default(false),
    notes: text(2000).nullable().optional(),
    exercises: z.array(workoutExerciseSchema).max(100).default([])
}).strict().superRefine((day, ctx) => {
    if (day.isRestDay && day.exercises.length > 0) {
        ctx.addIssue({
            code: "custom",
            path: ["exercises"],
            message: "Rest days cannot contain exercises."
        });
    }

    if (!day.isRestDay && day.exercises.length === 0) {
        ctx.addIssue({
            code: "custom",
            path: ["exercises"],
            message: "Workout days must contain at least one exercise."
        });
    }

    const orders = day.exercises.map(item => item.sortOrder);

    if (new Set(orders).size !== orders.length) {
        ctx.addIssue({
            code: "custom",
            path: ["exercises"],
            message: "Exercise sort orders must be unique within a day."
        });
    }
});

export const createWorkoutTemplateSchema = z.object({
    name: text(150),
    templateType: templateType.default("REGULAR_GOAL"),
    fitnessGoal: fitnessGoal.nullable().optional(),
    fitnessLevel: fitnessLevel.default("BEGINNER"),
    totalDays: z.number().int().min(1).max(31),
    description: text(5000).nullable().optional(),
    days: z.array(workoutDaySchema).min(1).max(31)
}).strict().superRefine((data, ctx) => {
    if (
        data.templateType === "REGULAR_GOAL" &&
        !data.fitnessGoal
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["fitnessGoal"],
            message: "Regular workout templates require a fitness goal."
        });
    }

    if (
        data.templateType === "BEGINNER_15_DAY" &&
        (
            data.totalDays !== 15 ||
            data.fitnessLevel !== "BEGINNER"
        )
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["totalDays"],
            message: "Beginner programmes must have exactly 15 days and BEGINNER level."
        });
    }

    if (data.days.length !== data.totalDays) {
        ctx.addIssue({
            code: "custom",
            path: ["days"],
            message: "The number of workout days must match totalDays."
        });
    }

    const dayNumbers = data.days.map(day => day.dayNumber);

    if (new Set(dayNumbers).size !== dayNumbers.length) {
        ctx.addIssue({
            code: "custom",
            path: ["days"],
            message: "Day numbers must be unique."
        });
    }

    for (let day = 1; day <= data.totalDays; day++) {
        if (!dayNumbers.includes(day)) {
            ctx.addIssue({
                code: "custom",
                path: ["days"],
                message: `Day ${day} is missing from the template.`
            });
            break;
        }
    }
});

export const updateWorkoutTemplateSchema = z.object({
    name: text(150).optional(),
    fitnessGoal: fitnessGoal.nullable().optional(),
    fitnessLevel: fitnessLevel.optional(),
    description: text(5000).nullable().optional()
}).strict().refine(
    data => Object.keys(data).length > 0,
    "At least one field must be provided."
);

export const workoutTemplateListQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(100000).default(0),
    templateType: templateType.optional(),
    fitnessGoal: fitnessGoal.optional(),
    fitnessLevel: fitnessLevel.optional(),
    isActive: z.enum(["true", "false"])
        .default("true")
        .transform(value => value === "true")
}).strict();

export const workoutTemplateIdSchema = z.string().uuid();