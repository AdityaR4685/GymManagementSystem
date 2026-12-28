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
    throw new Error("Integration tests require NODE_ENV=test.");
}

if (!process.env.APP_DATABASE_URL) {
    throw new Error("APP_DATABASE_URL is missing.");
}

const runtimeUrl = new URL(process.env.APP_DATABASE_URL);

if (
    runtimeUrl.pathname !== "/gym_management_test_db" ||
    decodeURIComponent(runtimeUrl.username) !== "gym_app_runtime"
) {
    throw new Error("Unsafe test database configuration. Refusing to run.");
}

const ownerEmail = process.env.TEST_OWNER_EMAIL;
const ownerPassword = process.env.TEST_OWNER_PASSWORD;
const frontendOrigin = process.env.FRONTEND_ORIGIN;

if (!ownerEmail || !ownerPassword || !frontendOrigin) {
    throw new Error("Synthetic Owner configuration is incomplete.");
}

const { default: app } = await import("../../src/app.js");
const { db } = await import("../../src/prisma/db.js");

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
        headers.set("Origin", options.origin ?? frontendOrigin);
    }

    if (options.accessToken) {
        headers.set("Authorization", `Bearer ${options.accessToken}`);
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

    const responseText = await response.text();
    let body;

    try {
        body = responseText ? JSON.parse(responseText) : null;
    } catch {
        throw new Error(
            `Expected JSON from ${path}; received: ${responseText.slice(0, 200)}`
        );
    }

    if (options.cookieJar) {
        updateCookieJar(response, options.cookieJar);
    }

    return { response, body };
}

function credentials(label) {
    const suffix = randomBytes(8).toString("hex");

    return {
        email: `exercise.${label}.${suffix}@example.com`,
        password: `${randomBytes(24).toString("base64url")}Aa1!`
    };
}

function exercisePayload(categoryId, name, overrides = {}) {
    return {
        categoryId,
        name,
        targetMuscle: "Pectorals",
        difficultyLevel: "BEGINNER",
        instructions: "Synthetic integration-test instructions.",
        safetyGuidance: "Use controlled movement and safe form.",
        defaultMetValue: "5.00",
        ...overrides
    };
}

async function login(baseUrl, email, password, cookieJar) {
    const { response, body } = await apiRequest(
        baseUrl,
        "/api/v1/auth/login",
        {
            method: "POST",
            json: { email, password },
            cookieJar
        }
    );

    assert.equal(response.status, 200, `Login failed for ${email}.`);
    assert.equal(body.success, true);

    return {
        accessToken: body.data.accessToken,
        csrfToken: body.data.csrfToken,
        userId: body.data.user.id,
        role: body.data.user.role
    };
}

async function createTrainer(
    baseUrl,
    owner,
    ownerCookies,
    label,
    canManageExercises
) {
    const account = credentials(label);

    const { response, body } = await apiRequest(
        baseUrl,
        "/api/v1/trainers",
        {
            method: "POST",
            accessToken: owner.accessToken,
            cookieJar: ownerCookies,
            csrfToken: owner.csrfToken,
            json: {
                fullName: `Synthetic ${label} Trainer`,
                email: account.email,
                password: account.password,
                canManageExercises
            }
        }
    );

    assert.equal(response.status, 201, `Could not create ${label} Trainer.`);

    const cookies = new Map();
    const session = await login(
        baseUrl,
        account.email,
        account.password,
        cookies
    );

    assert.equal(session.role, "TRAINER");

    return { ...session, cookies, profileId: body.data.trainer.id };
}

test("Exercise Library HTTP integration tests", async t => {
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

    let owner;
    let manager;
    let reader;
    let chestCategory;
    let ownerExercise;
    let managerExercise;

    const suffix = randomBytes(6).toString("hex");
    const ownerExerciseName = `Synthetic Bench Press ${suffix}`;
    const managerExerciseName = `Synthetic Cable Row ${suffix}`;

    try {
        await t.test("Unauthenticated requests cannot read the Exercise Library", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises/categories"
            );

            assert.equal(response.status, 401);
            assert.equal(body.error.code, "AUTH_REQUIRED");
        });

        await t.test("Owner login succeeds", async () => {
            owner = await login(
                baseUrl,
                ownerEmail,
                ownerPassword,
                ownerCookies
            );

            assert.equal(owner.role, "OWNER");
            assert.ok(owner.accessToken);
            assert.ok(owner.csrfToken);
        });

        await t.test("Owner can list the nine seeded exercise categories", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises/categories",
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 200);
            assert.equal(body.success, true);
            assert.equal(body.data.categories.length, 9);

            chestCategory = body.data.categories.find(
                category => category.slug === "chest"
            );

            assert.ok(chestCategory);
            assert.equal(chestCategory.isActive, true);
            assert.deepEqual(
                body.data.categories.map(category => category.sortOrder),
                [1, 2, 3, 4, 5, 6, 7, 8, 9]
            );
        });

        await t.test("Exercise list rejects invalid query parameters", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises?difficultyLevel=EXPERT",
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Owner can create an Exercise", async () => {
            const payload = exercisePayload(
                chestCategory.id,
                ownerExerciseName
            );

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: payload
                }
            );

            assert.equal(response.status, 201);
            assert.equal(body.success, true);

            ownerExercise = body.data.exercise;

            assert.ok(ownerExercise.id);
            assert.equal(ownerExercise.name, ownerExerciseName);
            assert.equal(ownerExercise.categoryId, chestCategory.id);
            assert.equal(ownerExercise.targetMuscle, "Pectorals");
            assert.equal(ownerExercise.difficultyLevel, "BEGINNER");
            assert.equal(ownerExercise.createdByUserId, owner.userId);
            assert.equal(ownerExercise.isActive, true);
            assert.equal(Number(ownerExercise.defaultMetValue), 5);
            assert.equal(ownerExercise.category.id, chestCategory.id);
        });

        await t.test("Created Exercise is persisted with its creator", async () => {
            const persisted = await db.orm.public.Exercise
                .whereUnique({ id: ownerExercise.id })
                .first();

            assert.ok(persisted);
            assert.equal(persisted.name, ownerExerciseName);
            assert.equal(persisted.createdByUserId, owner.userId);
            assert.equal(persisted.categoryId, chestCategory.id);
            assert.equal(persisted.isActive, true);
        });

        await t.test("Owner can filter Exercises by category, muscle and difficulty", async () => {
            const query = new URLSearchParams({
                categoryId: chestCategory.id,
                targetMuscle: "Pectorals",
                difficultyLevel: "BEGINNER"
            });

            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/exercises?${query}`,
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 200);
            assert.ok(
                body.data.exercises.some(item => item.id === ownerExercise.id)
            );
            assert.equal(body.data.pagination.hasMore, false);
        });

        await t.test("Owner can retrieve Exercise details", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${ownerExercise.id}`,
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.exercise.id, ownerExercise.id);
            assert.equal(body.data.exercise.name, ownerExerciseName);
        });

        await t.test("Invalid Exercise ID is rejected", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises/not-a-uuid",
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Non-existent Exercise returns 404", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises/00000000-0000-4000-8000-000000000000",
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 404);
            assert.equal(body.error.code, "EXERCISE_NOT_FOUND");
        });

        await t.test("Duplicate Exercise name is rejected", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: exercisePayload(chestCategory.id, ownerExerciseName)
                }
            );

            assert.equal(response.status, 409);
            assert.equal(body.error.code, "EXERCISE_CONFLICT");
        });

        await t.test("Exercise creation rejects an inactive or unknown category", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: exercisePayload(
                        "00000000-0000-4000-8000-000000000000",
                        `Invalid Category ${suffix}`
                    )
                }
            );

            assert.equal(response.status, 404);
            assert.equal(body.error.code, "EXERCISE_CATEGORY_NOT_FOUND");
        });

        await t.test("Invalid Exercise body is rejected", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: exercisePayload(chestCategory.id, `Invalid Body ${suffix}`, {
                        difficultyLevel: "EXPERT"
                    })
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Owner can update Exercise information", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${ownerExercise.id}`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        targetMuscle: "Chest",
                        difficultyLevel: "INTERMEDIATE",
                        safetyGuidance: "Use a spotter for heavy sets."
                    }
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.exercise.targetMuscle, "Chest");
            assert.equal(body.data.exercise.difficultyLevel, "INTERMEDIATE");
            assert.equal(
                body.data.exercise.safetyGuidance,
                "Use a spotter for heavy sets."
            );
            assert.equal(body.data.exercise.name, ownerExerciseName);
        });

        await t.test("Owner can create Trainers with and without exercise permission", async () => {
            manager = await createTrainer(
                baseUrl,
                owner,
                ownerCookies,
                "manager",
                true
            );

            reader = await createTrainer(
                baseUrl,
                owner,
                ownerCookies,
                "reader",
                false
            );

            assert.ok(manager.profileId);
            assert.ok(reader.profileId);
            assert.notEqual(manager.userId, reader.userId);
        });

        await t.test("Trainer without exercise permission can read categories and exercises", async () => {
            const categories = await apiRequest(
                baseUrl,
                "/api/v1/exercises/categories",
                { accessToken: reader.accessToken }
            );

            assert.equal(categories.response.status, 200);

            const exercises = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${ownerExercise.id}`,
                { accessToken: reader.accessToken }
            );

            assert.equal(exercises.response.status, 200);
            assert.equal(exercises.body.data.exercise.id, ownerExercise.id);
        });

        await t.test("Trainer without exercise permission cannot create, edit or archive", async () => {
            const create = await apiRequest(
                baseUrl,
                "/api/v1/exercises",
                {
                    method: "POST",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: exercisePayload(chestCategory.id, `Reader Forbidden ${suffix}`)
                }
            );

            assert.equal(create.response.status, 403);
            assert.equal(
                create.body.error.code,
                "EXERCISE_PERMISSION_REQUIRED"
            );

            const update = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${ownerExercise.id}`,
                {
                    method: "PATCH",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: { targetMuscle: "Must Not Change" }
                }
            );

            assert.equal(update.response.status, 403);
            assert.equal(
                update.body.error.code,
                "EXERCISE_PERMISSION_REQUIRED"
            );

            const archive = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${ownerExercise.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: {}
                }
            );

            assert.equal(archive.response.status, 403);
            assert.equal(
                archive.body.error.code,
                "EXERCISE_PERMISSION_REQUIRED"
            );
        });

        await t.test("Trainer with exercise permission can create an Exercise", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/exercises",
                {
                    method: "POST",
                    accessToken: manager.accessToken,
                    cookieJar: manager.cookies,
                    csrfToken: manager.csrfToken,
                    json: exercisePayload(chestCategory.id, managerExerciseName, {
                        targetMuscle: "Back",
                        difficultyLevel: "INTERMEDIATE"
                    })
                }
            );

            assert.equal(response.status, 201);
            managerExercise = body.data.exercise;
            assert.ok(managerExercise.id);
            assert.equal(managerExercise.createdByUserId, manager.userId);
            assert.equal(managerExercise.name, managerExerciseName);
        });

        await t.test("Trainer with exercise permission can edit and archive an Exercise", async () => {
            const update = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${managerExercise.id}`,
                {
                    method: "PATCH",
                    accessToken: manager.accessToken,
                    cookieJar: manager.cookies,
                    csrfToken: manager.csrfToken,
                    json: { targetMuscle: "Latissimus Dorsi" }
                }
            );

            assert.equal(update.response.status, 200);
            assert.equal(
                update.body.data.exercise.targetMuscle,
                "Latissimus Dorsi"
            );

            const archive = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${managerExercise.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: manager.accessToken,
                    cookieJar: manager.cookies,
                    csrfToken: manager.csrfToken,
                    json: {}
                }
            );

            assert.equal(archive.response.status, 200);
            assert.equal(archive.body.data.exercise.isActive, false);
        });

        await t.test("Archived Exercises are excluded from the default list", async () => {
            const defaultList = await apiRequest(
                baseUrl,
                "/api/v1/exercises",
                { accessToken: owner.accessToken }
            );

            assert.equal(defaultList.response.status, 200);
            assert.equal(
                defaultList.body.data.exercises.some(
                    item => item.id === managerExercise.id
                ),
                false
            );

            const archivedList = await apiRequest(
                baseUrl,
                "/api/v1/exercises?isActive=false",
                { accessToken: owner.accessToken }
            );

            assert.equal(archivedList.response.status, 200);
            assert.ok(
                archivedList.body.data.exercises.some(
                    item => item.id === managerExercise.id
                )
            );
        });

        await t.test("Owner can archive an Exercise without deleting its history", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${ownerExercise.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {}
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.exercise.isActive, false);

            const persisted = await db.orm.public.Exercise
                .whereUnique({ id: ownerExercise.id })
                .first();

            assert.ok(persisted);
            assert.equal(persisted.isActive, false);
        });

    } finally {
        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();
    }
});
