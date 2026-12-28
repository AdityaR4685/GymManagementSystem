import { db } from "../prisma/db.js";
import { verifyAccessToken } from "../modules/auth/token.service.js";

export async function authenticate(req, res, next) {
    try {
        const authorization = req.get("authorization");

        if (!authorization?.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "AUTH_REQUIRED",
                    message: "Authentication is required."
                }
            });
        }

        const token = authorization.slice(7).trim();

        if (!token) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "INVALID_TOKEN",
                    message: "Invalid authentication token."
                }
            });
        }

        const payload = await verifyAccessToken(token);

        const session = await db.orm.public.UserSession
            .whereUnique({ id: payload.sid })
            .first();

        if (
            !session ||
            session.revokedAt !== null ||
            session.expiresAt <= new Date() ||
            session.userId !== payload.sub
        ) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "SESSION_INVALID",
                    message: "Your session is invalid or expired."
                }
            });
        }

        const user = await db.orm.public.User
            .whereUnique({ id: payload.sub })
            .first();

        if (
            !user ||
            !user.isActive ||
            user.role !== payload.role
        ) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "ACCOUNT_INACTIVE",
                    message: "Your account is unavailable. Please log in again."
                }
            });
        }

        req.auth = {
            userId: user.id,
            sessionId: session.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role
        };

        next();

    } catch (error) {
        if (
            typeof error?.code === "string" &&
            (
                error.code.startsWith("ERR_JWT_") ||
                error.code.startsWith("ERR_JWS_")
            )
        ) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "INVALID_TOKEN",
                    message: "Invalid or expired access token."
                }
            });
        }

        next(error);
    }
}