import { z } from "zod";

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

export const memberWorkoutExerciseSchema = z.object({
    exerciseId: z.string().uuid(),
    sortOrder: z.number().int().min(1).max(100),
    sets: z.number().int().min(1).max(50),
    targetReps: text(30).nullable().optional(),
    recommendedWeightKg: weightSchema.nullable().optional(),
    durationSeconds: z.number().int().min(1).max(86400).nullable().optional(),
    restSeconds: z.number().int().min(0).max(3600).default(60),
    customInstructions: text(2000).nullable().optional()
}).strict();

export const memberWorkoutDaySchema = z.object({
    dayNumber: z.number().int().min(1).max(31),
    dayTitle: text(100),
    isRestDay: z.boolean().default(false),
    scheduledDate: dateOnlySchema.nullable().optional(),
    notes: text(2000).nullable().optional(),
    exercises: z.array(memberWorkoutExerciseSchema).max(100).default([])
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

function validateDaysCollection(days, ctx, expectedCount = null) {
    if (expectedCount !== null && days.length !== expectedCount) {
        ctx.addIssue({
            code: "custom",
            path: ["days"],
            message: `Exactly ${expectedCount} programme days are required.`
        });
    }

    const dayNumbers = days.map(day => day.dayNumber);

    if (new Set(dayNumbers).size !== dayNumbers.length) {
        ctx.addIssue({
            code: "custom",
            path: ["days"],
            message: "Day numbers must be unique."
        });
    }

    const totalDays = expectedCount ?? days.length;

    for (let day = 1; day <= totalDays; day++) {
        if (!dayNumbers.includes(day)) {
            ctx.addIssue({
                code: "custom",
                path: ["days"],
                message: `Day ${day} is missing from the schedule.`
            });
            break;
        }
    }
}

export const assignWorkoutSchema = z.object({
    sourceTemplateId: z.string().uuid(),
    assignmentType: z.enum(["BEGINNER_15_DAY", "REGULAR_GOAL"]).default("BEGINNER_15_DAY"),
    planName: text(150).optional(),
    startedAt: dateOnlySchema,
    replaceActive: z.boolean().default(false),
    days: z.array(memberWorkoutDaySchema).min(1).max(31).optional()
}).strict().superRefine((data, ctx) => {
    if (data.days) {
        validateDaysCollection(
            data.days,
            ctx,
            data.assignmentType === "BEGINNER_15_DAY" ? 15 : null
        );
    }
});

export const listMemberAssignmentsQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(100000).default(0),
    status: z.enum(["ACTIVE", "COMPLETED", "SUPERSEDED", "ARCHIVED"]).optional(),
    assignmentType: z.enum(["BEGINNER_15_DAY", "REGULAR_GOAL", "CUSTOM"]).optional(),
    includeDays: z.enum(["true", "false"])
        .default("false")
        .transform(value => value === "true")
}).strict();

export const updateWorkoutAssignmentSchema = z.object({
    planName: text(150).optional(),
    createNewVersion: z.boolean().default(false),
    days: z.array(memberWorkoutDaySchema).min(1).max(31).optional()
}).strict().superRefine((data, ctx) => {
    if (data.planName === undefined && data.days === undefined) {
        ctx.addIssue({
            code: "custom",
            message: "At least one updatable field must be provided."
        });
    }

    if (data.days) {
        validateDaysCollection(data.days, ctx);
    }
});

export const updateWorkoutAssignmentDaySchema = z.object({
    dayTitle: text(100).optional(),
    isRestDay: z.boolean().optional(),
    scheduledDate: dateOnlySchema.nullable().optional(),
    notes: text(2000).nullable().optional(),
    exercises: z.array(memberWorkoutExerciseSchema).max(100).optional()
}).strict().superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
        ctx.addIssue({
            code: "custom",
            message: "At least one day field must be provided."
        });
        return;
    }

    if (
        data.isRestDay === true &&
        data.exercises !== undefined &&
        data.exercises.length > 0
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["exercises"],
            message: "Rest days cannot contain exercises."
        });
    }

    if (
        data.isRestDay === false &&
        data.exercises !== undefined &&
        data.exercises.length === 0
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["exercises"],
            message: "Workout days must contain at least one exercise."
        });
    }

    if (data.exercises) {
        const orders = data.exercises.map(item => item.sortOrder);

        if (new Set(orders).size !== orders.length) {
            ctx.addIssue({
                code: "custom",
                path: ["exercises"],
                message: "Exercise sort orders must be unique within a day."
            });
        }
    }
});

export const completeBeginnerSchema = z.object({
    endedAt: dateOnlySchema,
    nextTemplateId: z.string().uuid().nullable().optional(),
    nextPlanName: text(150).optional(),
    nextStartedAt: dateOnlySchema.optional()
}).strict().superRefine((data, ctx) => {
    if (data.nextPlanName !== undefined && !data.nextTemplateId) {
        ctx.addIssue({
            code: "custom",
            path: ["nextPlanName"],
            message: "nextPlanName requires nextTemplateId."
        });
    }

    if (data.nextStartedAt !== undefined && !data.nextTemplateId) {
        ctx.addIssue({
            code: "custom",
            path: ["nextStartedAt"],
            message: "nextStartedAt requires nextTemplateId."
        });
    }

    if (data.nextStartedAt && data.nextStartedAt < data.endedAt) {
        ctx.addIssue({
            code: "custom",
            path: ["nextStartedAt"],
            message: "Next programme start date cannot precede completion date."
        });
    }
});

export const uuidParamSchema = z.string().uuid();
export const dayNumberParamSchema = z.coerce.number().int().min(1).max(31);
