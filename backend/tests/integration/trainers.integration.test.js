import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import dotenv from "dotenv";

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
    throw new Error("Tests require NODE_ENV=test.");
}

const runtimeUrl = new URL(process.env.APP_DATABASE_URL);

if (
    runtimeUrl.pathname !== "/gym_management_test_db" ||
    decodeURIComponent(runtimeUrl.username) !== "gym_app_runtime"
) {
    throw new Error("Unsafe test database configuration.");
}

const frontendOrigin = process.env.FRONTEND_ORIGIN;
const ownerEmail = process.env.TEST_OWNER_EMAIL;
const ownerPassword = process.env.TEST_OWNER_PASSWORD;

if (!ownerEmail || !ownerPassword || !frontendOrigin) {
    throw new Error("Test Owner configuration is incomplete.");
}

const trainerEmail =
    `trainer.integration.${randomBytes(8).toString("hex")}@example.com`;
const trainerPassword =
    `${randomBytes(24).toString("base64url")}Aa1!`;

const { default: app } = await import("../../src/app.js");
const { db } = await import("../../src/prisma/db.js");

const {
    REFRESH_COOKIE,
    CSRF_COOKIE
} = await import("../../src/modules/auth/auth.cookies.js");

function updateCookieJar(response, jar) {
    for (const header of response.headers.getSetCookie()) {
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
        headers.set("Cookie", cookieHeader(options.cookieJar));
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
        throw new Error(`Non-JSON response from ${path}.`);
    }

    if (options.cookieJar) {
        updateCookieJar(response, options.cookieJar);
    }

    return { response, body };
}

test("Trainer Management HTTP integration tests", async t => {
    // Prevent accidental reuse of a previous test account.
    const existing = await db.orm.public.User
        .whereUnique({ email: trainerEmail })
        .first();

    if (existing) {
    throw new Error(
        `Unexpected test Trainer collision: ${trainerEmail}`
    );
}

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

    const ownerCookies = new Map();
    const trainerCookies = new Map();

    let ownerToken;
    let ownerCsrf;
    let trainerToken;
    let trainerCsrf;
    let trainerId;

    try {
        await t.test("Owner login succeeds", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/login",
                {
                    method: "POST",
                    json: {
                        email: ownerEmail,
                        password: ownerPassword
                    },
                    cookieJar: ownerCookies
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.user.role, "OWNER");

            ownerToken = body.data.accessToken;
            ownerCsrf = body.data.csrfToken;

            assert.ok(ownerCookies.has(REFRESH_COOKIE));
            assert.ok(ownerCookies.has(CSRF_COOKIE));
        });

        await t.test("Owner can create a Trainer", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/trainers",
                {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: {
                        fullName: "Integration Test Trainer",
                        email: trainerEmail,
                        password: trainerPassword,
                        specialisation: "Strength Training",
                        canManageExercises: true,
                        canManageTemplates: false,
                        canApproveReports: true
                    }
                }
            );

            assert.equal(response.status, 201);
            assert.equal(body.success, true);

            const trainer = body.data.trainer;

            trainerId = trainer.id;

            assert.ok(trainerId);
            assert.equal(trainer.email, trainerEmail);
            assert.equal(trainer.fullName, "Integration Test Trainer");
            assert.equal(trainer.isActive, true);
            assert.equal(trainer.specialisation, "Strength Training");
            assert.equal(trainer.canManageExercises, true);
            assert.equal(trainer.canManageTemplates, false);
        });

        await t.test("Duplicate Trainer email is rejected", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/trainers",
                {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: {
                        fullName: "Duplicate Trainer",
                        email: trainerEmail,
                        password: trainerPassword
                    }
                }
            );

            assert.equal(response.status, 409);
            assert.equal(body.error.code, "TRAINER_CONFLICT");
        });

        await t.test("Owner can list Trainers", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/trainers?limit=10&offset=0",
                {
                    accessToken: ownerToken
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.success, true);
            assert.ok(Array.isArray(body.data.trainers));

            const trainer = body.data.trainers.find(
                item => item.id === trainerId
            );

            assert.ok(trainer);
            assert.equal(trainer.email, trainerEmail);
        });

        await t.test("Owner can retrieve Trainer details", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/trainers/${trainerId}`,
                {
                    accessToken: ownerToken
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.trainer.id, trainerId);
            assert.equal(body.data.trainer.email, trainerEmail);
        });

        await t.test("Invalid Trainer ID is rejected", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/trainers/not-a-uuid",
                {
                    accessToken: ownerToken
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Non-existent Trainer returns 404", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/trainers/00000000-0000-4000-8000-000000000000",
                {
                    accessToken: ownerToken
                }
            );

            assert.equal(response.status, 404);
            assert.equal(body.error.code, "TRAINER_NOT_FOUND");
        });

        await t.test("Owner can update Trainer information", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/trainers/${trainerId}`,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: {
                        fullName: "Updated Integration Trainer",
                        specialisation: "Personal Training",
                        canManageTemplates: true
                    }
                }
            );

            assert.equal(response.status, 200);

            const trainer = body.data.trainer;

            assert.equal(trainer.fullName, "Updated Integration Trainer");
            assert.equal(trainer.specialisation, "Personal Training");
            assert.equal(trainer.canManageTemplates, true);
            assert.equal(trainer.email, trainerEmail);
        });

        await t.test("Created Trainer can log in", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/login",
                {
                    method: "POST",
                    json: {
                        email: trainerEmail,
                        password: trainerPassword
                    },
                    cookieJar: trainerCookies
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.user.role, "TRAINER");

            trainerToken = body.data.accessToken;
            trainerCsrf = body.data.csrfToken;
        });

        await t.test("Trainer cannot access Owner-only Gym Settings", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/gym-settings",
                {
                    accessToken: trainerToken
                }
            );

            assert.equal(response.status, 403);
            assert.equal(body.error.code, "FORBIDDEN");
        });

        await t.test("Trainer cannot list other Trainers", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/trainers",
                {
                    accessToken: trainerToken
                }
            );

            assert.equal(response.status, 403);
            assert.equal(body.error.code, "FORBIDDEN");
        });

        await t.test("Owner can deactivate Trainer", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/trainers/${trainerId}/status`,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: {
                        isActive: false
                    }
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.trainer.isActive, false);
        });

        await t.test("Trainer session is revoked after deactivation", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/me",
                {
                    accessToken: trainerToken,
                    origin: null
                }
            );

            assert.equal(response.status, 401);
            assert.equal(body.error.code, "SESSION_INVALID");
        });

        await t.test("Inactive Trainer cannot log in", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/login",
                {
                    method: "POST",
                    json: {
                        email: trainerEmail,
                        password: trainerPassword
                    }
                }
            );

            assert.equal(response.status, 401);
            assert.equal(body.error.code, "AUTH_UNAUTHORIZED");
        });

        await t.test("Owner can reactivate Trainer", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/trainers/${trainerId}/status`,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: {
                        isActive: true
                    }
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.trainer.isActive, true);
        });

        await t.test("Reactivated Trainer can log in with a fresh session", async () => {
            trainerCookies.clear();

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/auth/login",
                {
                    method: "POST",
                    json: {
                        email: trainerEmail,
                        password: trainerPassword
                    },
                    cookieJar: trainerCookies
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.user.role, "TRAINER");

            const freshToken = body.data.accessToken;

            const me = await apiRequest(
                baseUrl,
                "/api/v1/auth/me",
                {
                    accessToken: freshToken
                }
            );

            assert.equal(me.response.status, 200);
            assert.equal(me.body.data.user.role, "TRAINER");
        });

    } finally {
        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();
    }
});
