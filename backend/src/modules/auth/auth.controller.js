import {
    login,
    refreshSession,
    logout
} from "./auth.service.js";

import { loginSchema } from "./auth.schemas.js";

import {
    REFRESH_COOKIE,
    setAuthCookies,
    clearAuthCookies
} from "./auth.cookies.js";

export async function loginController(req, res, next) {
    try {
        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Please provide a valid email and password.",
                    details: validation.error.flatten().fieldErrors
                }
            });
        }

        const result = await login({
            ...validation.data,
            userAgent: req.get("user-agent")
        });

        const csrfToken = setAuthCookies(res, result.refreshToken);

        return res.status(200).json({
            success: true,
            data: {
                accessToken: result.accessToken,
                csrfToken,
                user: result.user
            }
        });

    } catch (error) {
        next(error);
    }
}

export async function refreshController(req, res, next) {
    try {
        const result = await refreshSession({
            refreshToken: req.cookies?.[REFRESH_COOKIE],
            userAgent: req.get("user-agent")
        });

        const csrfToken = setAuthCookies(res, result.refreshToken);

        return res.status(200).json({
            success: true,
            data: {
                accessToken: result.accessToken,
                csrfToken,
                user: result.user
            }
        });

    } catch (error) {
    // Clear cookies only for terminal authentication failures.
    // Do not clear them for duplicate refreshes or server errors.
    if (error?.code === "AUTH_UNAUTHORIZED") {
        clearAuthCookies(res);
    }

    next(error);
}
}

export async function logoutController(req, res, next) {
    try {
        await logout({
            refreshToken: req.cookies?.[REFRESH_COOKIE]
        });

        clearAuthCookies(res);

        return res.status(200).json({
            success: true,
            message: "You have been logged out successfully."
        });

    } catch (error) {
        next(error);
    }
}

export function meController(req, res) {
    return res.status(200).json({
        success: true,
        data: {
            user: {
                id: req.auth.userId,
                fullName: req.auth.fullName,
                email: req.auth.email,
                role: req.auth.role
            }
        }
    });
}