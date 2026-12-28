import { env } from "../config/env.js";

import {
    REFRESH_COOKIE,
    CSRF_COOKIE,
    verifyCsrfToken
} from "../modules/auth/auth.cookies.js";

export function requireSameOrigin(req, res, next) {
    if (req.get("origin") !== env.FRONTEND_ORIGIN) {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed."
        });
    }

    next();
}

export function requireCsrf(req, res, next) {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    const csrfCookie = req.cookies?.[CSRF_COOKIE];
    const csrfHeader = req.get("X-CSRF-Token");

    const valid = verifyCsrfToken(
        refreshToken,
        csrfCookie,
        csrfHeader
    );

    if (!valid) {
        return res.status(403).json({
            success: false,
            message: "CSRF validation failed."
        });
    }

    next();
}