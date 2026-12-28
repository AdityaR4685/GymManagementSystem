import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Load dedicated test configuration before importing the application.
const envPath = fileURLToPath(
    new URL("../../.env.test", import.meta.url)
);

const config = dotenv.config({
    path: envPath,
    override: true,
    quiet: true
});

if (config.error) {
    throw new Error("Unable to load .env.test.");
}

if (process.env.NODE_ENV !== "test") {
    throw new Error("Integration tests require NODE_ENV=test.");
}

const runtimeUrl = new URL(process.env.APP_DATABASE_URL);

if (
    runtimeUrl.pathname !== "/gym_management_test_db" ||
    decodeURIComponent(runtimeUrl.username) !== "gym_app_runtime"
) {
    throw new Error(
        "Unsafe test database configuration. Refusing to run."
    );
}

const ownerEmail = process.env.TEST_OWNER_EMAIL;
const ownerPassword = process.env.TEST_OWNER_PASSWORD;
const frontendOrigin = process.env.FRONTEND_ORIGIN;

if (!ownerEmail || !ownerPassword) {
    throw new Error("Synthetic Owner credentials are missing.");
}

if (!frontendOrigin) {
    throw new Error("Test frontend origin is missing.");
}

// Import only after loading and validating test configuration.
const { default: app } = await import("../../src/app.js");
const { db } = await import("../../src/prisma/db.js");

const {
    REFRESH_COOKIE,
    CSRF_COOKIE
} = await import("../../src/modules/auth/auth.cookies.js");

const { hashRefreshToken } =
    await import("../../src/modules/auth/token.service.js");

// Cookie jar for testing browser-like refresh cookie behavior.
function updateCookieJar(response, jar) {
    const headers = response.headers.getSetCookie();

    for (const header of headers) {
        const [cookiePair, ...attributes] = header.split(";");
        const separator = cookiePair.indexOf("=");

        if (separator < 1) continue;

        const name = cookiePair.slice(0, separator);
        const value = cookiePair.slice(separator + 1);

        const maxAgeZero = attributes.some(attribute =>
            /^max-age\s*=\s*0$/i.test(attribute.trim())
        );

        const expiresAttribute = attributes.find(attribute =>
            /^expires=/i.test(attribute.trim())
        );

        const expiresValue = expiresAttribute
            ? expiresAttribute.trim().slice(8)
            : null;

        const expiredByDate = expiresValue
            ? Date.parse(expiresValue) <= Date.now()
            : false;

        if (maxAgeZero || expiredByDate) {
            jar.delete(name);
        } else {
            jar.set(name, value);
        }
    }
}

function cookieHeader(jar) {
    return [...jar.entries()]
        .map(([name, value]) => `${name}=${value}`)
        .join("; ");
}

async function apiRequest(baseUrl, path, options = {}) {
    const headers = new Headers();

    if (options.origin !== null) {
        headers.set(
            "Origin",
            options.origin ?? frontendOrigin
        );
    }

    if (options.accessToken) {
        headers.set(
            "Authorization",
            `Bearer ${options.accessToken}`
        );
    }

    if (options.json !== undefined) {
        headers.set("Content-Type", "application/json");
    }

    if (options.cookieJar?.size) {
        headers.set(
            "Cookie",
            cookieHeader(options.cookieJar)
        );
    }

    if (options.csrfToken !== undefined) {
        headers.set("X-CSRF-Token", options.csrfToken);
    }

    const response = await fetch(`${baseUrl}${path}`, {
        method: options.method ?? "GET",
        headers,
        ...(options.json !== undefined && {
            body: JSON.stringify(options.json)
        })
    });

    const text = await response.text();
    let body;

    try {
        body = text ? JSON.parse(text) : null;
    } catch {
        throw new Error(
            `Expected JSON from ${path}; received: ${text.slice(0, 200)}`
        );
    }

    if (options.cookieJar) {
        updateCookieJar(response, options.cookieJar);
    }

    return { response, body };
}

const loginBody = {
    email: ownerEmail,
    password: ownerPassword
};

test("Authentication HTTP integration tests", async t => {
    const server = createServer(app);

    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();

    if (!address || typeof address === "string") {
        throw new Error("Unable to determine test server address.");
    }

    const baseUrl = `http://127.0.0.1:${address.port}`;

    let cookies = new Map();
    let accessToken;
    let csrfToken;
    let refreshedAccessToken;

    try {
        await t.test("Login rejects an unapproved Origin", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/login",
                {
                    method: "POST",
                    origin: "http://unapproved.example",
                    json: loginBody
                }
            );

            assert.equal(response.status, 403);
            assert.equal(body.success, false);
            assert.equal(body.message, "Origin not allowed.");
        });

        await t.test("Login rejects incorrect credentials", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/login",
                {
                    method: "POST",
                    json: {
                        email: ownerEmail,
                        password: `${ownerPassword}-incorrect`
                    }
                }
            );

            assert.equal(response.status, 401);
            assert.equal(body.success, false);
            assert.equal(body.error.code, "AUTH_UNAUTHORIZED");
        });

        await t.test("Owner login succeeds and sets authentication cookies", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/login",
                {
                    method: "POST",
                    json: loginBody,
                    cookieJar: cookies
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.success, true);
            assert.equal(body.data.user.role, "OWNER");
            assert.equal(
                body.data.user.email,
                ownerEmail.toLowerCase()
            );

            assert.equal(typeof body.data.accessToken, "string");
            assert.equal(typeof body.data.csrfToken, "string");

            accessToken = body.data.accessToken;
            csrfToken = body.data.csrfToken;

            assert.ok(cookies.has(REFRESH_COOKIE));
            assert.ok(cookies.has(CSRF_COOKIE));

            assert.equal(
                cookies.get(CSRF_COOKIE),
                csrfToken
            );
        });

        await t.test("GET /auth/me accepts the valid Owner session", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/me",
                { accessToken }
            );

            assert.equal(response.status, 200);
            assert.equal(body.success, true);
            assert.equal(body.data.user.role, "OWNER");
            assert.equal(
                body.data.user.email,
                ownerEmail.toLowerCase()
            );
        });

        await t.test("GET /auth/me rejects a missing access token", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/me"
            );

            assert.equal(response.status, 401);
            assert.equal(body.error.code, "AUTH_REQUIRED");
        });

        await t.test("Refresh rejects missing and incorrect CSRF tokens", async () => {
            const missing = await apiRequest(
                baseUrl,
                "/api/v1/auth/refresh",
                {
                    method: "POST",
                    cookieJar: cookies
                }
            );

            assert.equal(missing.response.status, 403);

            const incorrect = await apiRequest(
                baseUrl,
                "/api/v1/auth/refresh",
                {
                    method: "POST",
                    cookieJar: cookies,
                    csrfToken: "deliberately-invalid-csrf-token"
                }
            );

            assert.equal(incorrect.response.status, 403);
        });

        await t.test("Refresh rotates the refresh token and access token", async () => {
            const previousAccessToken = accessToken;
            const previousRefreshToken = cookies.get(REFRESH_COOKIE);

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/refresh",
                {
                    method: "POST",
                    cookieJar: cookies,
                    csrfToken
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.success, true);
            assert.equal(body.data.user.role, "OWNER");

            refreshedAccessToken = body.data.accessToken;
            csrfToken = body.data.csrfToken;

            assert.notEqual(refreshedAccessToken, previousAccessToken);
            assert.notEqual(
                cookies.get(REFRESH_COOKIE),
                previousRefreshToken
            );

            assert.equal(cookies.get(CSRF_COOKIE), csrfToken);
        });

        await t.test("Old access token is rejected and new token works", async () => {
            const oldSession = await apiRequest(
                baseUrl,
                "/api/v1/auth/me",
                {
                    accessToken,
                    origin: null
                }
            );

            assert.equal(oldSession.response.status, 401);
            assert.equal(
                oldSession.body.error.code,
                "SESSION_INVALID"
            );

            const newSession = await apiRequest(
                baseUrl,
                "/api/v1/auth/me",
                {
                    accessToken: refreshedAccessToken,
                    origin: null
                }
            );

            assert.equal(newSession.response.status, 200);
            assert.equal(newSession.body.data.user.role, "OWNER");
        });

        await t.test("Logout revokes the session and clears cookies", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/logout",
                {
                    method: "POST",
                    cookieJar: cookies,
                    csrfToken
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.success, true);

            assert.equal(cookies.has(REFRESH_COOKIE), false);
            assert.equal(cookies.has(CSRF_COOKIE), false);

            const oldSession = await apiRequest(
                baseUrl,
                "/api/v1/auth/me",
                {
                    accessToken: refreshedAccessToken,
                    origin: null
                }
            );

            assert.equal(oldSession.response.status, 401);
            assert.equal(
                oldSession.body.error.code,
                "SESSION_INVALID"
            );
        });

        await t.test(
            "Refresh replay observes grace period and then detects reuse",
            async () => {
                const replayCookies = new Map();

                // Establish a separate refresh-token family.
                const login = await apiRequest(
                    baseUrl,
                    "/api/v1/auth/login",
                    {
                        method: "POST",
                        json: loginBody,
                        cookieJar: replayCookies
                    }
                );

                assert.equal(login.response.status, 200);

                const originalCookies = new Map(replayCookies);
                const originalCsrf = login.body.data.csrfToken;
                const originalRefresh = originalCookies.get(REFRESH_COOKIE);

                // Rotate the original refresh token.
                const rotation = await apiRequest(
                    baseUrl,
                    "/api/v1/auth/refresh",
                    {
                        method: "POST",
                        cookieJar: replayCookies,
                        csrfToken: originalCsrf
                    }
                );

                assert.equal(rotation.response.status, 200);

                const replacementAccess = rotation.body.data.accessToken;
                const replacementRefresh = replayCookies.get(REFRESH_COOKIE);

                assert.notEqual(originalRefresh, replacementRefresh);

                // A retry during the configured 10-second grace period
                // must return 409 without revoking the active replacement.
                const graceReplay = await apiRequest(
                    baseUrl,
                    "/api/v1/auth/refresh",
                    {
                        method: "POST",
                        cookieJar: originalCookies,
                        csrfToken: originalCsrf
                    }
                );

                assert.equal(graceReplay.response.status, 409);
                assert.equal(
                    graceReplay.body.error.code,
                    "AUTH_REFRESH_ALREADY_ROTATED"
                );

                const replacementStillValid = await apiRequest(
                    baseUrl,
                    "/api/v1/auth/me",
                    {
                        accessToken: replacementAccess,
                        origin: null
                    }
                );

                assert.equal(replacementStillValid.response.status, 200);

                // Wait until the retry grace period has definitely elapsed.
                await new Promise(resolve => setTimeout(resolve, 10_150));

                // Replaying the old token after the grace period
                // must revoke all remaining active sessions in its family.
                const replay = await apiRequest(
                    baseUrl,
                    "/api/v1/auth/refresh",
                    {
                        method: "POST",
                        cookieJar: originalCookies,
                        csrfToken: originalCsrf
                    }
                );

                assert.equal(replay.response.status, 401);
                assert.equal(
                    replay.body.error.code,
                    "AUTH_UNAUTHORIZED"
                );

                const revokedSession = await apiRequest(
                    baseUrl,
                    "/api/v1/auth/me",
                    {
                        accessToken: replacementAccess,
                        origin: null
                    }
                );

                assert.equal(revokedSession.response.status, 401);
                assert.equal(
                    revokedSession.body.error.code,
                    "SESSION_INVALID"
                );

                // Confirm that the active replacement session was revoked
                // specifically because the old refresh token was reused.
                const replacementRecord = await db.orm.public.UserSession
                    .whereUnique({
                        refreshTokenHash: hashRefreshToken(replacementRefresh)
                    })
                    .first();

                assert.ok(replacementRecord);
                assert.equal(
                    replacementRecord.revokeReason,
                    "REUSE_DETECTED"
                );
            }
        );
    } finally {
        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();
    }
});
