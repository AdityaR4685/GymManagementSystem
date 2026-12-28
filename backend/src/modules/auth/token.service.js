import { randomBytes, createHash } from "node:crypto";

import { SignJWT, jwtVerify } from "jose";

import { env } from "../../config/env.js";

const jwtKey = Buffer.from(
    env.JWT_ACCESS_SECRET,
    "base64url"
);

if (jwtKey.length < 32) {
    throw new Error("JWT secret must contain at least 32 random bytes.");
}

export async function createAccessToken(user, sessionId) {
    const now = Math.floor(Date.now() / 1000);

    return new SignJWT({
        sid: sessionId,
        role: user.role
    })
        .setProtectedHeader({ alg: "HS256", typ: "JWT" })
        .setSubject(user.id)
        .setIssuer(env.JWT_ISSUER)
        .setAudience(env.JWT_AUDIENCE)
        .setIssuedAt(now)
        .setExpirationTime(now + env.JWT_ACCESS_TTL_SECONDS)
        .sign(jwtKey);
}

export async function verifyAccessToken(token) {
    const { payload } = await jwtVerify(token, jwtKey, {
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
        algorithms: ["HS256"]
    });

    if (
    typeof payload.sub !== "string" ||
    typeof payload.sid !== "string"
) {
    const error = new Error("Invalid authentication token.");
    error.code = "ERR_JWT_INVALID";
    throw error;
}

    return payload;
}

export function generateRefreshToken() {
    return randomBytes(48).toString("base64url");
}

export function hashRefreshToken(token) {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}