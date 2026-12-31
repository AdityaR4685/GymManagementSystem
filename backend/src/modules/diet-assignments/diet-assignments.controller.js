import {
    assignDietPlan,
    listMemberDietAssignments,
    getDietAssignmentById,
    updateDietAssignment
} from "./diet-assignments.service.js";

import {
    assignDietSchema,
    listMemberDietAssignmentsQuerySchema,
    updateDietAssignmentSchema,
    uuidParamSchema
} from "./diet-assignments.schemas.js";

function validationError(res, details) {
    return res.status(400).json({
        success: false,
        error: {
            code: "VALIDATION_ERROR",
            message: "Please provide valid diet assignment information.",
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

export async function assignDietController(req, res, next) {
    try {
        const memberId = validateUuidParam(res, req.params.memberId);
        if (!memberId) return;

        const validation = assignDietSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const result = await assignDietPlan(
            memberId,
            validation.data,
            actorFromRequest(req)
        );

        return res.status(201).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
}

export async function listMemberDietAssignmentsController(req, res, next) {
    try {
        const memberId = validateUuidParam(res, req.params.memberId);
        if (!memberId) return;

        const validation = listMemberDietAssignmentsQuerySchema.safeParse(req.query);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const result = await listMemberDietAssignments(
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

export async function getDietAssignmentController(req, res, next) {
    try {
        const assignmentId = validateUuidParam(res, req.params.id);
        if (!assignmentId) return;

        const result = await getDietAssignmentById(
            assignmentId,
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

export async function updateDietAssignmentController(req, res, next) {
    try {
        const assignmentId = validateUuidParam(res, req.params.id);
        if (!assignmentId) return;

        const validation = updateDietAssignmentSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const result = await updateDietAssignment(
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
