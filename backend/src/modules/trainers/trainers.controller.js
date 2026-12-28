import {
    createTrainer,
    listTrainers,
    getTrainerById,
    updateTrainer,
    updateTrainerStatus
} from "./trainers.service.js";

import {
    createTrainerSchema,
    updateTrainerSchema,
    trainerStatusSchema,
    trainerListQuerySchema,
    trainerIdSchema
} from "./trainers.schemas.js";

function validationError(res, details) {
    return res.status(400).json({
        success: false,
        error: {
            code: "VALIDATION_ERROR",
            message: "Please provide valid Trainer information.",
            details
        }
    });
}

function validateTrainerId(req, res) {
    const result = trainerIdSchema.safeParse(req.params.id);

    if (!result.success) {
        validationError(res, result.error.flatten().formErrors);
        return null;
    }

    return result.data;
}

export async function createTrainerController(req, res, next) {
    try {
        const validation = createTrainerSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const trainer = await createTrainer(validation.data);

        return res.status(201).json({
            success: true,
            data: { trainer }
        });

    } catch (error) {
        next(error);
    }
}

export async function listTrainersController(req, res, next) {
    try {
        const validation = trainerListQuerySchema.safeParse(req.query);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const result = await listTrainers(validation.data);

        return res.status(200).json({
            success: true,
            data: result
        });

    } catch (error) {
        next(error);
    }
}

export async function getTrainerController(req, res, next) {
    try {
        const trainerId = validateTrainerId(req, res);

        if (!trainerId) return;

        const trainer = await getTrainerById(trainerId);

        return res.status(200).json({
            success: true,
            data: { trainer }
        });

    } catch (error) {
        next(error);
    }
}

export async function updateTrainerController(req, res, next) {
    try {
        const trainerId = validateTrainerId(req, res);

        if (!trainerId) return;

        const validation = updateTrainerSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const trainer = await updateTrainer(
            trainerId,
            validation.data
        );

        return res.status(200).json({
            success: true,
            data: { trainer }
        });

    } catch (error) {
        next(error);
    }
}

export async function updateTrainerStatusController(req, res, next) {
    try {
        const trainerId = validateTrainerId(req, res);

        if (!trainerId) return;

        const validation = trainerStatusSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const trainer = await updateTrainerStatus(
            trainerId,
            validation.data.isActive
        );

        return res.status(200).json({
            success: true,
            data: { trainer }
        });

    } catch (error) {
        next(error);
    }
}