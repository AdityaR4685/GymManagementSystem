import { db } from "../../prisma/db.js";

function httpError(statusCode, code, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

function exerciseConflict() {
    return httpError(
        409,
        "EXERCISE_CONFLICT",
        "An exercise with this name already exists."
    );
}

function exerciseNotFound() {
    return httpError(404, "EXERCISE_NOT_FOUND", "Exercise not found.");
}

async function ensureUniqueName(client, name, excludeId = null) {
    const existing = await client.orm.public.Exercise
        .whereUnique({ name })
        .first();

    if (existing && existing.id !== excludeId) {
        throw exerciseConflict();
    }
}

async function ensureActiveCategory(client, categoryId) {
    const category = await client.orm.public.ExerciseCategory
        .whereUnique({ id: categoryId })
        .first();

    if (!category || !category.isActive) {
        throw httpError(
            404,
            "EXERCISE_CATEGORY_NOT_FOUND",
            "Active exercise category not found."
        );
    }
}

export async function listExerciseCategories() {
    return db.orm.public.ExerciseCategory
        .where({ isActive: true })
        .orderBy(category => category.sortOrder.asc())
        .all();
}

export async function listExercises({
    limit,
    offset,
    categoryId,
    targetMuscle,
    difficultyLevel,
    isActive
}) {
    const filters = { isActive };

    if (categoryId) filters.categoryId = categoryId;
    if (targetMuscle) filters.targetMuscle = targetMuscle;
    if (difficultyLevel) filters.difficultyLevel = difficultyLevel;

    const rows = await db.orm.public.Exercise
        .where(filters)
        .include("category")
        .orderBy(exercise => exercise.name.asc())
        .limit(limit + 1)
        .offset(offset)
        .all();

    return {
        exercises: rows.slice(0, limit),
        pagination: {
            limit,
            offset,
            hasMore: rows.length > limit
        }
    };
}

export async function getExerciseById(id) {
    const exercise = await db.orm.public.Exercise
        .include("category")
        .whereUnique({ id })
        .first();

    if (!exercise) throw exerciseNotFound();

    return exercise;
}

export async function createExercise(data, actor) {
    try {
        const exercise = await db.transaction(async tx => {
            await ensureActiveCategory(tx, data.categoryId);
            await ensureUniqueName(tx, data.name);

            return tx.orm.public.Exercise.create({
                ...data,
                createdByUserId: actor.userId
            });
        });

        return getExerciseById(exercise.id);

    } catch (error) {
        if (error.statusCode) throw error;

        const existing = await db.orm.public.Exercise
            .whereUnique({ name: data.name })
            .first();

        if (existing) throw exerciseConflict();

        throw error;
    }
}

export async function updateExercise(id, data) {
    try {
        await db.transaction(async tx => {
            const existing = await tx.orm.public.Exercise
                .whereUnique({ id })
                .first();

            if (!existing) throw exerciseNotFound();

            if (data.categoryId !== undefined) {
                await ensureActiveCategory(tx, data.categoryId);
            }

            if (data.name !== undefined) {
                await ensureUniqueName(tx, data.name, id);
            }

            await tx.orm.public.Exercise
                .whereUnique({ id })
                .updateFirst(data);
        });

        return getExerciseById(id);

    } catch (error) {
        if (error.statusCode) throw error;

        if (data.name !== undefined) {
            const existing = await db.orm.public.Exercise
                .whereUnique({ name: data.name })
                .first();

            if (existing && existing.id !== id) {
                throw exerciseConflict();
            }
        }

        throw error;
    }
}

export async function archiveExercise(id) {
    const existing = await db.orm.public.Exercise
        .whereUnique({ id })
        .first();

    if (!existing) throw exerciseNotFound();

    if (existing.isActive) {
        await db.orm.public.Exercise
            .whereUnique({ id })
            .updateFirst({ isActive: false });
    }

    return getExerciseById(id);
}