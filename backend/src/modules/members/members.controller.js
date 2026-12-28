import { registerMember } from "./members.service.js";
import { registerMemberSchema } from "./members.schemas.js";

export async function registerMemberController(req, res, next) {
    try {
        const validation = registerMemberSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid member registration information.",
                    details: validation.error.flatten().fieldErrors
                }
            });
        }

        const member = await registerMember(
            validation.data,
            {
                userId: req.auth.userId,
                role: req.auth.role
            }
        );

        return res.status(201).json({
            success: true,
            data: {
                member
            }
        });

    } catch (error) {
        next(error);
    }
}