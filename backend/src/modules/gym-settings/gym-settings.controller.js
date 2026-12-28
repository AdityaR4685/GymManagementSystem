import {
    getGymSettings,
    updateGymSettings
} from "./gym-settings.service.js";

import {
    updateGymSettingsSchema
} from "./gym-settings.schemas.js";

export async function getGymSettingsController(req, res, next) {
    try {
        const settings = await getGymSettings();

        return res.status(200).json({
            success: true,
            data: {
                settings
            }
        });
    } catch (error) {
        next(error);
    }
}

export async function updateGymSettingsController(req, res, next) {
    try {
        const validation = updateGymSettingsSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid gym settings.",
                    details: validation.error.flatten().fieldErrors
                }
            });
        }

        const settings = await updateGymSettings(
            validation.data,
            req.auth.userId
        );

        return res.status(200).json({
            success: true,
            data: {
                settings
            }
        });
    } catch (error) {
        next(error);
    }
}