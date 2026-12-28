import {
    listExerciseCategories,
    listExercises,
    getExerciseById,
    createExercise,
    updateExercise,
    archiveExercise
} from "./exercises.service.js";

import {
    createExerciseSchema,
    updateExerciseSchema,
    exerciseListQuerySchema,
    exerciseIdSchema
} from "./exercises.schemas.js";

function validationError(res, details) {
    return res.status(400).json({
        success: false,
        error: {
            code: "VALIDATION_ERROR",
            message: "Please provide valid Exercise information.",
            details
        }
    });
}

function validateId(req, res) {
    const result = exerciseIdSchema.safeParse(req.params.id);

    if (!result.success) {
        validationError(res, result.error.flatten().formErrors);
        return null;
    }

    return result.data;
}

export async function listExerciseCategoriesController(req, res, next) {
    try {
        const categories = await listExerciseCategories();

        return res.status(200).json({
            success: true,
            data: { categories }
        });
    } catch (error) {
        next(error);
    }
}

export async function listExercisesController(req, res, next) {
    try {
        const validation = exerciseListQuerySchema.safeParse(req.query);

        if (!validation.success) {
            return validationError(res, validation.error.flatten().fieldErrors);
        }

        const result = await listExercises(validation.data);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
}

export async function getExerciseController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const exercise = await getExerciseById(id);

        return res.status(200).json({
            success: true,
            data: { exercise }
        });
    } catch (error) {
        next(error);
    }
}

export async function createExerciseController(req, res, next) {
    try {
        const validation = createExerciseSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(res, validation.error.flatten().fieldErrors);
        }

        const exercise = await createExercise(validation.data, {
            userId: req.auth.userId
        });

        return res.status(201).json({
            success: true,
            data: { exercise }
        });
    } catch (error) {
        next(error);
    }
}

export async function updateExerciseController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const validation = updateExerciseSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(res, validation.error.flatten().fieldErrors);
        }

        const exercise = await updateExercise(id, validation.data);

        return res.status(200).json({
            success: true,
            data: { exercise }
        });
    } catch (error) {
        next(error);
    }
}

export async function archiveExerciseController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const exercise = await archiveExercise(id);

        return res.status(200).json({
            success: true,
            data: { exercise }
        });
    } catch (error) {
        next(error);
    }
}