import { db } from "../../prisma/db.js";

function httpError(statusCode, code, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

function templateNotFound() {
    return httpError(
        404,
        "WORKOUT_TEMPLATE_NOT_FOUND",
        "Workout template not found."
    );
}

async function validateExercises(tx, days) {
    const exerciseIds = new Set(
        days.flatMap(day =>
            day.exercises.map(item => item.exerciseId)
        )
    );

    for (const exerciseId of exerciseIds) {
        const exercise = await tx.orm.public.Exercise
            .whereUnique({ id: exerciseId })
            .first();

        if (!exercise || !exercise.isActive) {
            throw httpError(
                404,
                "EXERCISE_NOT_FOUND",
                `Exercise ${exerciseId} does not exist or is inactive.`
            );
        }
    }
}

async function loadTemplateDetails(client, templateId) {
    const template = await client.orm.public.WorkoutTemplate
        .whereUnique({ id: templateId })
        .first();

    if (!template) {
        throw templateNotFound();
    }

    const days = await client.orm.public.WorkoutTemplateDay
        .where({ workoutTemplateId: templateId })
        .orderBy(day => day.dayNumber.asc())
        .all();

    const detailedDays = [];

    for (const day of days) {
        const prescriptions = await client.orm.public.WorkoutTemplateExercise
            .where({ workoutTemplateDayId: day.id })
            .orderBy(item => item.sortOrder.asc())
            .all();

        const detailedExercises = [];

        for (const prescription of prescriptions) {
            const exercise = await client.orm.public.Exercise
                .whereUnique({ id: prescription.exerciseId })
                .first();

            detailedExercises.push({
                ...prescription,
                exercise
            });
        }

        detailedDays.push({
            ...day,
            exercises: detailedExercises
        });
    }

    return {
        ...template,
        days: detailedDays
    };
}

export async function createWorkoutTemplate(data, actor) {
    const templateId = await db.transaction(async tx => {
        await validateExercises(tx, data.days);

        const template = await tx.orm.public.WorkoutTemplate.create({
            name: data.name,
            templateType: data.templateType,
            fitnessGoal: data.fitnessGoal ?? null,
            fitnessLevel: data.fitnessLevel,
            totalDays: data.totalDays,
            description: data.description ?? null,
            createdByUserId: actor.userId
        });

        for (const day of data.days) {
            const createdDay = await tx.orm.public.WorkoutTemplateDay.create({
                workoutTemplateId: template.id,
                dayNumber: day.dayNumber,
                dayTitle: day.dayTitle,
                isRestDay: day.isRestDay,
                notes: day.notes ?? null
            });

            for (const item of day.exercises) {
                await tx.orm.public.WorkoutTemplateExercise.create({
                    workoutTemplateDayId: createdDay.id,
                    exerciseId: item.exerciseId,
                    sortOrder: item.sortOrder,
                    sets: item.sets,
                    targetReps: item.targetReps ?? null,
                    recommendedWeightKg:
                        item.recommendedWeightKg ?? null,
                    durationSeconds: item.durationSeconds ?? null,
                    restSeconds: item.restSeconds,
                    customNotes: item.customNotes ?? null
                });
            }
        }

        return template.id;
    });

    return loadTemplateDetails(db, templateId);
}

export async function listWorkoutTemplates({
    limit,
    offset,
    templateType,
    fitnessGoal,
    fitnessLevel,
    isActive
}) {
    const filters = { isActive };

    if (templateType) filters.templateType = templateType;
    if (fitnessGoal) filters.fitnessGoal = fitnessGoal;
    if (fitnessLevel) filters.fitnessLevel = fitnessLevel;

    const rows = await db.orm.public.WorkoutTemplate
        .where(filters)
        .orderBy(template => template.createdAt.desc())
        .limit(limit + 1)
        .offset(offset)
        .all();

    return {
        templates: rows.slice(0, limit),
        pagination: {
            limit,
            offset,
            hasMore: rows.length > limit
        }
    };
}

export async function getWorkoutTemplateById(templateId) {
    return loadTemplateDetails(db, templateId);
}

export async function updateWorkoutTemplate(templateId, data) {
    await db.transaction(async tx => {
        const existing = await tx.orm.public.WorkoutTemplate
            .whereUnique({ id: templateId })
            .first();

        if (!existing) {
            throw templateNotFound();
        }

        const nextGoal = data.fitnessGoal !== undefined
            ? data.fitnessGoal
            : existing.fitnessGoal;

        const nextLevel = data.fitnessLevel ?? existing.fitnessLevel;

        if (
            existing.templateType === "REGULAR_GOAL" &&
            !nextGoal
        ) {
            throw httpError(
                400,
                "WORKOUT_GOAL_REQUIRED",
                "Regular workout templates must have a fitness goal."
            );
        }

        if (
            existing.templateType === "BEGINNER_15_DAY" &&
            (nextLevel !== "BEGINNER" || existing.totalDays !== 15)
        ) {
            throw httpError(
                400,
                "INVALID_BEGINNER_TEMPLATE",
                "A 15-day beginner template must remain 15 days and BEGINNER level."
            );
        }

        await tx.orm.public.WorkoutTemplate
            .whereUnique({ id: templateId })
            .updateFirst(data);
    });

    return loadTemplateDetails(db, templateId);
}

export async function archiveWorkoutTemplate(templateId) {
    const existing = await db.orm.public.WorkoutTemplate
        .whereUnique({ id: templateId })
        .first();

    if (!existing) {
        throw templateNotFound();
    }

    if (existing.isActive) {
        await db.orm.public.WorkoutTemplate
            .whereUnique({ id: templateId })
            .updateFirst({ isActive: false });
    }

    return loadTemplateDetails(db, templateId);
}