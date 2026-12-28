import {
    createWorkoutTemplate,
    listWorkoutTemplates,
    getWorkoutTemplateById,
    updateWorkoutTemplate,
    archiveWorkoutTemplate
} from "./workout-templates.service.js";

import {
    createWorkoutTemplateSchema,
    updateWorkoutTemplateSchema,
    workoutTemplateListQuerySchema,
    workoutTemplateIdSchema
} from "./workout-templates.schemas.js";

function validationError(res, details) {
    return res.status(400).json({
        success: false,
        error: {
            code: "VALIDATION_ERROR",
            message: "Please provide valid Workout Template information.",
            details
        }
    });
}

function validateId(req, res) {
    const result = workoutTemplateIdSchema.safeParse(req.params.id);

    if (!result.success) {
        validationError(res, result.error.flatten().formErrors);
        return null;
    }

    return result.data;
}

export async function createWorkoutTemplateController(req, res, next) {
    try {
        const validation = createWorkoutTemplateSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const template = await createWorkoutTemplate(
            validation.data,
            { userId: req.auth.userId }
        );

        return res.status(201).json({
            success: true,
            data: { template }
        });
    } catch (error) {
        next(error);
    }
}

export async function listWorkoutTemplatesController(req, res, next) {
    try {
        const validation = workoutTemplateListQuerySchema.safeParse(req.query);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const result = await listWorkoutTemplates(validation.data);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
}

export async function getWorkoutTemplateController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const template = await getWorkoutTemplateById(id);

        return res.status(200).json({
            success: true,
            data: { template }
        });
    } catch (error) {
        next(error);
    }
}

export async function updateWorkoutTemplateController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const validation = updateWorkoutTemplateSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const template = await updateWorkoutTemplate(id, validation.data);

        return res.status(200).json({
            success: true,
            data: { template }
        });
    } catch (error) {
        next(error);
    }
}

export async function archiveWorkoutTemplateController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const template = await archiveWorkoutTemplate(id);

        return res.status(200).json({
            success: true,
            data: { template }
        });
    } catch (error) {
        next(error);
    }
}