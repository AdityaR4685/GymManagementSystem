import { db } from "../../prisma/db.js";

export async function requireTemplateManagementPermission(req, res, next) {
    try {
        if (req.auth?.role === "OWNER") {
            return next();
        }

        if (req.auth?.role !== "TRAINER") {
            return res.status(403).json({
                success: false,
                error: {
                    code: "FORBIDDEN",
                    message: "You cannot manage workout templates."
                }
            });
        }

        const trainer = await db.orm.public.Trainer
            .whereUnique({ userId: req.auth.userId })
            .first();

        if (!trainer || trainer.canManageTemplates !== true) {
            return res.status(403).json({
                success: false,
                error: {
                    code: "TEMPLATE_PERMISSION_REQUIRED",
                    message: "You do not have permission to manage workout templates."
                }
            });
        }

        return next();

    } catch (error) {
        return next(error);
    }
}