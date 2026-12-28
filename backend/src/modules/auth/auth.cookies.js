import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.js";

const production = env.NODE_ENV === "production";

export const REFRESH_COOKIE = production
    ? "__Host-gym_refresh"
    : "gym_refresh";

export const CSRF_COOKIE = production
    ? "__Host-gym_csrf"
    : "gym_csrf";

const cookieBaseOptions = {
    secure: production,
    sameSite: "strict",
    path: "/"
};

export const refreshCookieOptions = {
    ...cookieBaseOptions,
    httpOnly: true,
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86400000
};

export const csrfCookieOptions = {
    ...cookieBaseOptions,
    httpOnly: false,
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86400000
};

export function createCsrfToken(refreshToken) {
    return createHmac("sha256", env.CSRF_SECRET)
        .update(refreshToken)
        .digest("base64url");
}

export function verifyCsrfToken(refreshToken, cookieToken, headerToken) {
    if (
        typeof refreshToken !== "string" ||
        typeof cookieToken !== "string" ||
        typeof headerToken !== "string"
    ) {
        return false;
    }

    const expected = Buffer.from(
        createCsrfToken(refreshToken)
    );

    const cookie = Buffer.from(cookieToken);
    const header = Buffer.from(headerToken);

    if (
        expected.length !== cookie.length ||
        cookie.length !== header.length
    ) {
        return false;
    }

    return (
        timingSafeEqual(expected, cookie) &&
        timingSafeEqual(cookie, header)
    );
}

export function setAuthCookies(res, refreshToken) {
    const csrfToken = createCsrfToken(refreshToken);

    res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
    res.cookie(CSRF_COOKIE, csrfToken, csrfCookieOptions);

    return csrfToken;
}

export function clearAuthCookies(res) {
    res.clearCookie(REFRESH_COOKIE, {
        ...cookieBaseOptions,
        httpOnly: true
    });

    res.clearCookie(CSRF_COOKIE, {
        ...cookieBaseOptions,
        httpOnly: false
    });
}