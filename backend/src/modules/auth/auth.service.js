import { randomBytes, randomUUID } from "node:crypto";

import { db } from "../../prisma/db.js";
import { env } from "../../config/env.js";

import {
    verifyPassword,
    hashPassword
} from "./password.service.js";

import {
    createAccessToken,
    generateRefreshToken,
    hashRefreshToken
} from "./token.service.js";

import { createCsrfToken } from "./auth.cookies.js";

const ROTATION_RETRY_GRACE_MS = 10_000;

function isRecentRotation(session, now) {
    if (
        !session ||
        session.revokeReason !== "ROTATED" ||
        !(session.revokedAt instanceof Date)
    ) {
        return false;
    }

    const elapsed = now.getTime() - session.revokedAt.getTime();

    return elapsed >= 0 && elapsed <= ROTATION_RETRY_GRACE_MS;
}

function unauthorized(message = "Invalid authentication credentials.") {
    const error = new Error(message);
    error.statusCode = 401;
    error.code = "AUTH_UNAUTHORIZED";
    return error;
}

function publicUser(user) {
    return {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
    };
}

function sessionExpiry() {
    return new Date(
        Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86400000
    );
}

async function revokeFamily(tx, tokenFamilyId, reason, now) {
    return tx.orm.public.UserSession
        .where({
            tokenFamilyId,
            revokedAt: null
        })
        .updateAndCount({
            revokedAt: now,
            revokeReason: reason
        });
}

// Dummy hash ensures unknown emails still undergo Argon2 verification.
const dummyHashPromise = hashPassword(
    randomBytes(32).toString("base64url")
);

export async function login({ email, password, userAgent }) {
    const user = await db.orm.public.User
        .whereUnique({ email })
        .first();

    const hash = user
        ? user.passwordHash
        : await dummyHashPromise;

    const passwordMatches = await verifyPassword(hash, password);

    if (!user || !user.isActive || !passwordMatches) {
        throw unauthorized("Invalid email or password.");
    }

    const refreshToken = generateRefreshToken();
    const tokenFamilyId = randomUUID();
    const now = new Date();

    const safeUserAgent =
        typeof userAgent === "string"
            ? userAgent.slice(0, 255)
            : null;

    const result = await db.transaction(async tx => {
        // Recheck the account to avoid issuing sessions for
        // deactivated users or after a concurrent password change.
        const currentUser = await tx.orm.public.User
            .whereUnique({ id: user.id })
            .first();

        if (
            !currentUser ||
            !currentUser.isActive ||
            currentUser.passwordHash !== user.passwordHash
        ) {
            return null;
        }

        const updatedUser = await tx.orm.public.User
            .whereUnique({ id: currentUser.id })
            .updateFirst({ lastLoginAt: now });

        const session = await tx.orm.public.UserSession.create({
            userId: currentUser.id,
            tokenFamilyId,
            refreshTokenHash: hashRefreshToken(refreshToken),
            expiresAt: sessionExpiry(),
            userAgent: safeUserAgent
        });

        return {
            user: updatedUser,
            session
        };
    });

    if (!result) {
        throw unauthorized("Invalid email or password.");
    }

    const accessToken = await createAccessToken(
        result.user,
        result.session.id
    );

    return {
        accessToken,
        refreshToken,
        csrfToken: createCsrfToken(refreshToken),
        user: publicUser(result.user)
    };
}

export async function refreshSession({ refreshToken, userAgent }) {
    if (!refreshToken) {
        throw unauthorized("Session is missing or expired.");
    }

    const oldHash = hashRefreshToken(refreshToken);
    const newRefreshToken = generateRefreshToken();
    const now = new Date();

    const safeUserAgent =
        typeof userAgent === "string"
            ? userAgent.slice(0, 255)
            : null;

    const outcome = await db.transaction(async tx => {
        const oldSession = await tx.orm.public.UserSession
            .whereUnique({ refreshTokenHash: oldHash })
            .first();

        if (!oldSession) {
            return { kind: "INVALID" };
        }

        // Previously rotated or revoked token reuse:
        // revoke every remaining active session in its family.
        if (oldSession.revokedAt) {
    // A recently rotated token may have been presented by
    // a second concurrent request from the same client.
    if (isRecentRotation(oldSession, now)) {
        return { kind: "CONCURRENT_RETRY" };
    }

    await revokeFamily(
        tx,
        oldSession.tokenFamilyId,
        "REUSE_DETECTED",
        now
    );

    return { kind: "REUSE" };
}

        if (oldSession.expiresAt <= now) {
            await tx.orm.public.UserSession
                .where({
                    id: oldSession.id,
                    revokedAt: null
                })
                .updateFirst({
                    revokedAt: now,
                    revokeReason: "EXPIRED"
                });

            return { kind: "INVALID" };
        }

        const user = await tx.orm.public.User
            .whereUnique({ id: oldSession.userId })
            .first();

        if (!user || !user.isActive) {
            await revokeFamily(
                tx,
                oldSession.tokenFamilyId,
                "USER_DEACTIVATED",
                now
            );

            return { kind: "INACTIVE" };
        }

        // Atomic conditional update: only one concurrent refresh
        // request can rotate this old token successfully.
        const rotated = await tx.orm.public.UserSession
            .where({
                id: oldSession.id,
                revokedAt: null
            })
            .updateFirst({
                revokedAt: now,
                revokeReason: "ROTATED"
            });

        if (!rotated) {
    // Another transaction may have rotated this token
    // while this request was waiting for the database update.
    const latestOldSession = await tx.orm.public.UserSession
        .whereUnique({ id: oldSession.id })
        .first();

    if (isRecentRotation(latestOldSession, now)) {
        return { kind: "CONCURRENT_RETRY" };
    }

    await revokeFamily(
        tx,
        oldSession.tokenFamilyId,
        "REUSE_DETECTED",
        now
    );

    return { kind: "REUSE" };
}

        const newSession = await tx.orm.public.UserSession.create({
            userId: user.id,
            tokenFamilyId: oldSession.tokenFamilyId,
            refreshTokenHash: hashRefreshToken(newRefreshToken),
            expiresAt: sessionExpiry(),
            userAgent: safeUserAgent
        });

        return {
            kind: "SUCCESS",
            user,
            session: newSession
        };
    });

    if (outcome.kind === "CONCURRENT_RETRY") {
    const error = new Error(
        "A refresh request has already completed. Use the latest session."
    );

    error.statusCode = 409;
    error.code = "AUTH_REFRESH_ALREADY_ROTATED";

    throw error;
}

if (outcome.kind !== "SUCCESS") {
    throw unauthorized(
        "Session is invalid or expired. Please log in again."
    );
}

    return {
        accessToken: await createAccessToken(
            outcome.user,
            outcome.session.id
        ),
        refreshToken: newRefreshToken,
        csrfToken: createCsrfToken(newRefreshToken),
        user: publicUser(outcome.user)
    };
}

export async function logout({ refreshToken }) {
    if (!refreshToken) {
        return;
    }

    const tokenHash = hashRefreshToken(refreshToken);
    const now = new Date();

    await db.transaction(async tx => {
        const session = await tx.orm.public.UserSession
            .whereUnique({ refreshTokenHash: tokenHash })
            .first();

        if (!session) {
            return;
        }

        // Revoke the complete device/session family.
        await revokeFamily(
            tx,
            session.tokenFamilyId,
            "LOGOUT",
            now
        );
    });
}