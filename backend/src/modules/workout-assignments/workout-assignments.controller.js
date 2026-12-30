import {
    assignWorkoutProgramme,
    listMemberWorkoutAssignments,
    getWorkoutAssignmentById,
    updateWorkoutAssignment,
    updateWorkoutAssignmentDay,
    completeBeginnerProgramme
} from "./workout-assignments.service.js";

import {
    assignWorkoutSchema,
    listMemberAssignmentsQuerySchema,
    updateWorkoutAssignmentSchema,
    updateWorkoutAssignmentDaySchema,
    completeBeginnerSchema,
    uuidParamSchema,
    dayNumberParamSchema
} from "./workout-assignments.schemas.js";

function validationError(res, details) {
    return res.status(400).json({
        success: false,
        error: {
            code: "VALIDATION_ERROR",
            message: "Please provide valid workout assignment information.",
            details
        }
    });
}

function validateUuidParam(res, value) {
    const result = uuidParamSchema.safeParse(value);

    if (!result.success) {
        validationError(res, result.error.flatten().formErrors);
        return null;
    }

    return result.data;
}

function actorFromRequest(req) {
    return {
        userId: req.auth.userId,
        role: req.auth.role
    };
}

export async function assignWorkoutController(req, res, next) {
    try {
        const memberId = validateUuidParam(res, req.params.memberId);
        if (!memberId) return;

        const validation = assignWorkoutSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const assignment = await assignWorkoutProgramme(
            memberId,
            validation.data,
            actorFromRequest(req)
        );

        return res.status(201).json({
            success: true,
            data: { assignment }
        });
    } catch (error) {
        next(error);
    }
}

export async function listMemberAssignmentsController(req, res, next) {
    try {
        const memberId = validateUuidParam(res, req.params.memberId);
        if (!memberId) return;

        const validation = listMemberAssignmentsQuerySchema.safeParse(req.query);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const result = await listMemberWorkoutAssignments(
            memberId,
            validation.data,
            actorFromRequest(req)
        );

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
}

export async function getWorkoutAssignmentController(req, res, next) {
    try {
        const assignmentId = validateUuidParam(res, req.params.id);
        if (!assignmentId) return;

        const assignment = await getWorkoutAssignmentById(
            assignmentId,
            actorFromRequest(req)
        );

        return res.status(200).json({
            success: true,
            data: { assignment }
        });
    } catch (error) {
        next(error);
    }
}

export async function updateWorkoutAssignmentController(req, res, next) {
    try {
        const assignmentId = validateUuidParam(res, req.params.id);
        if (!assignmentId) return;

        const validation = updateWorkoutAssignmentSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const assignment = await updateWorkoutAssignment(
            assignmentId,
            validation.data,
            actorFromRequest(req)
        );

        return res.status(200).json({
            success: true,
            data: { assignment }
        });
    } catch (error) {
        next(error);
    }
}

export async function updateWorkoutAssignmentDayController(req, res, next) {
    try {
        const assignmentId = validateUuidParam(res, req.params.id);
        if (!assignmentId) return;

        const dayValidation = dayNumberParamSchema.safeParse(req.params.dayNumber);

        if (!dayValidation.success) {
            return validationError(
                res,
                dayValidation.error.flatten().formErrors
            );
        }

        const validation = updateWorkoutAssignmentDaySchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const assignment = await updateWorkoutAssignmentDay(
            assignmentId,
            dayValidation.data,
            validation.data,
            actorFromRequest(req)
        );

        return res.status(200).json({
            success: true,
            data: { assignment }
        });
    } catch (error) {
        next(error);
    }
}

export async function completeBeginnerController(req, res, next) {
    try {
        const assignmentId = validateUuidParam(res, req.params.id);
        if (!assignmentId) return;

        const validation = completeBeginnerSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const result = await completeBeginnerProgramme(
            assignmentId,
            validation.data,
            actorFromRequest(req)
        );

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
}
