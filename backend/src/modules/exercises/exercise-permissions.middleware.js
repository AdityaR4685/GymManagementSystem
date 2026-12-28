import { db } from "../../prisma/db.js";

export async function requireExerciseManagementPermission(req, res, next) {
    try {
        if (req.auth?.role === "OWNER") {
            return next();
        }

        if (req.auth?.role !== "TRAINER") {
            return res.status(403).json({
                success: false,
                error: {
                    code: "FORBIDDEN",
                    message: "You cannot manage exercises."
                }
            });
        }

        const trainer = await db.orm.public.Trainer
            .whereUnique({ userId: req.auth.userId })
            .first();

        if (!trainer || trainer.canManageExercises !== true) {
            return res.status(403).json({
                success: false,
                error: {
                    code: "EXERCISE_PERMISSION_REQUIRED",
                    message: "You do not have permission to manage exercises."
                }
            });
        }

        return next();

    } catch (error) {
        return next(error);
    }
}