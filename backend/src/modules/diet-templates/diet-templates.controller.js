import {
    createDietTemplate,
    listDietTemplates,
    getDietTemplateById,
    updateDietTemplate,
    archiveDietTemplate
} from "./diet-templates.service.js";

import {
    createDietTemplateSchema,
    updateDietTemplateSchema,
    dietTemplateListQuerySchema,
    dietTemplateIdSchema
} from "./diet-templates.schemas.js";

function validationError(res, details) {
    return res.status(400).json({
        success: false,
        error: {
            code: "VALIDATION_ERROR",
            message: "Please provide valid Diet Template information.",
            details
        }
    });
}

function validateId(req, res) {
    const result = dietTemplateIdSchema.safeParse(req.params.id);

    if (!result.success) {
        validationError(res, result.error.flatten().formErrors);
        return null;
    }

    return result.data;
}

export async function createDietTemplateController(req, res, next) {
    try {
        const validation = createDietTemplateSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const template = await createDietTemplate(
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

export async function listDietTemplatesController(req, res, next) {
    try {
        const validation = dietTemplateListQuerySchema.safeParse(req.query);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const result = await listDietTemplates(validation.data);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
}

export async function getDietTemplateController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const template = await getDietTemplateById(id);

        return res.status(200).json({
            success: true,
            data: { template }
        });
    } catch (error) {
        next(error);
    }
}

export async function updateDietTemplateController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const validation = updateDietTemplateSchema.safeParse(req.body);

        if (!validation.success) {
            return validationError(
                res,
                validation.error.flatten().fieldErrors
            );
        }

        const template = await updateDietTemplate(id, validation.data);

        return res.status(200).json({
            success: true,
            data: { template }
        });
    } catch (error) {
        next(error);
    }
}

export async function archiveDietTemplateController(req, res, next) {
    try {
        const id = validateId(req, res);
        if (!id) return;

        const template = await archiveDietTemplate(id);

        return res.status(200).json({
            success: true,
            data: { template }
        });
    } catch (error) {
        next(error);
    }
}
