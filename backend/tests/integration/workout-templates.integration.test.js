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
        email: `workout-template.${label}.${suffix}@example.com`,
        password: `${randomBytes(24).toString("base64url")}Aa1!`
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
    canManageTemplates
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
                canManageTemplates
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

function exercisePayload(categoryId, name) {
    return {
        categoryId,
        name,
        targetMuscle: "Pectorals",
        difficultyLevel: "BEGINNER",
        instructions: "Synthetic exercise instructions for template integration tests.",
        safetyGuidance: "Use controlled movement and suitable resistance."
    };
}

function regularTemplatePayload(name, exerciseId, overrides = {}) {
    return {
        name,
        templateType: "REGULAR_GOAL",
        fitnessGoal: "MUSCLE_GAIN",
        fitnessLevel: "BEGINNER",
        totalDays: 2,
        description: "Synthetic reusable workout template.",
        days: [
            {
                dayNumber: 1,
                dayTitle: "Day 1 - Chest",
                isRestDay: false,
                notes: "Perform with controlled form.",
                exercises: [
                    {
                        exerciseId,
                        sortOrder: 1,
                        sets: 3,
                        targetReps: "10-12",
                        recommendedWeightKg: "10.00",
                        restSeconds: 60,
                        customNotes: "Stop if form deteriorates."
                    }
                ]
            },
            {
                dayNumber: 2,
                dayTitle: "Day 2 - Rest",
                isRestDay: true,
                notes: "Recovery day.",
                exercises: []
            }
        ],
        ...overrides
    };
}

function beginner15DayPayload(name, exerciseId) {
    return {
        name,
        templateType: "BEGINNER_15_DAY",
        fitnessLevel: "BEGINNER",
        totalDays: 15,
        description: "Synthetic common 15-day beginner programme.",
        days: Array.from({ length: 15 }, (_, index) => {
            const dayNumber = index + 1;
            const isRestDay = dayNumber === 7 || dayNumber === 14;

            return {
                dayNumber,
                dayTitle: isRestDay ? `Day ${dayNumber} - Rest` : `Day ${dayNumber} - Beginner Circuit`,
                isRestDay,
                notes: isRestDay ? "Planned recovery." : null,
                exercises: isRestDay ? [] : [
                    {
                        exerciseId,
                        sortOrder: 1,
                        sets: 2,
                        targetReps: "8-10",
                        restSeconds: 90
                    }
                ]
            };
        })
    };
}

test("Workout Template HTTP integration tests", async t => {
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
    let exercise;
    let ownerTemplate;
    let managerTemplate;
    let beginnerTemplate;

    const suffix = randomBytes(6).toString("hex");
    const exerciseName = `Synthetic Template Exercise ${suffix}`;
    const ownerTemplateName = `Synthetic Muscle Gain Template ${suffix}`;
    const managerTemplateName = `Synthetic Trainer Template ${suffix}`;
    const beginnerTemplateName = `Synthetic Beginner 15 Day ${suffix}`;

    try {
        await t.test("Unauthenticated requests cannot read workout templates", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates"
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

        await t.test("Owner creates a synthetic active Exercise for template references", async () => {
            const categories = await apiRequest(
                baseUrl,
                "/api/v1/exercises/categories",
                { accessToken: owner.accessToken }
            );

            assert.equal(categories.response.status, 200);
            chestCategory = categories.body.data.categories.find(
                category => category.slug === "chest"
            );
            assert.ok(chestCategory, "Chest category must be seeded in the test database.");

            const created = await apiRequest(
                baseUrl,
                "/api/v1/exercises",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: exercisePayload(chestCategory.id, exerciseName)
                }
            );

            assert.equal(created.response.status, 201);
            exercise = created.body.data.exercise;
            assert.ok(exercise.id);
            assert.equal(exercise.isActive, true);
        });

        await t.test("Regular template creation rejects a missing fitness goal", async () => {
            const payload = regularTemplatePayload(
                `Invalid Missing Goal ${suffix}`,
                exercise.id,
                { fitnessGoal: null }
            );

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: payload
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Owner can create a regular goal-based template with nested days and exercises", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: regularTemplatePayload(ownerTemplateName, exercise.id)
                }
            );

            assert.equal(response.status, 201);
            assert.equal(body.success, true);

            ownerTemplate = body.data.template;
            assert.ok(ownerTemplate.id);
            assert.equal(ownerTemplate.name, ownerTemplateName);
            assert.equal(ownerTemplate.templateType, "REGULAR_GOAL");
            assert.equal(ownerTemplate.fitnessGoal, "MUSCLE_GAIN");
            assert.equal(ownerTemplate.totalDays, 2);
            assert.equal(ownerTemplate.createdByUserId, owner.userId);
            assert.equal(ownerTemplate.days.length, 2);
            assert.equal(ownerTemplate.days[0].exercises.length, 1);
            assert.equal(ownerTemplate.days[0].exercises[0].exerciseId, exercise.id);
            assert.equal(ownerTemplate.days[0].exercises[0].exercise.id, exercise.id);
            assert.equal(ownerTemplate.days[1].isRestDay, true);
            assert.equal(ownerTemplate.days[1].exercises.length, 0);
            assert.equal(Number(ownerTemplate.days[0].exercises[0].recommendedWeightKg), 10);
        });

        await t.test("Nested template rows are persisted", async () => {
            const persistedTemplate = await db.orm.public.WorkoutTemplate
                .whereUnique({ id: ownerTemplate.id })
                .first();
            const persistedDays = await db.orm.public.WorkoutTemplateDay
                .where({ workoutTemplateId: ownerTemplate.id })
                .all();

            assert.ok(persistedTemplate);
            assert.equal(persistedTemplate.createdByUserId, owner.userId);
            assert.equal(persistedDays.length, 2);

            const persistedExercises = await db.orm.public.WorkoutTemplateExercise
                .where({ workoutTemplateDayId: persistedDays[0].id })
                .all();

            assert.equal(persistedExercises.length, 1);
            assert.equal(persistedExercises[0].exerciseId, exercise.id);
        });

        await t.test("Owner can retrieve a template with ordered nested structure", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${ownerTemplate.id}`,
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.template.id, ownerTemplate.id);
            assert.deepEqual(
                body.data.template.days.map(day => day.dayNumber),
                [1, 2]
            );
        });

        await t.test("Owner can filter templates by type, goal and level", async () => {
            const query = new URLSearchParams({
                templateType: "REGULAR_GOAL",
                fitnessGoal: "MUSCLE_GAIN",
                fitnessLevel: "BEGINNER"
            });

            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates?${query}`,
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 200);
            assert.ok(
                body.data.templates.some(item => item.id === ownerTemplate.id)
            );
        });

        await t.test("Template listing rejects invalid filters", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates?fitnessLevel=EXPERT",
                { accessToken: owner.accessToken }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Template creation rejects duplicate day numbers", async () => {
            const payload = regularTemplatePayload(
                `Invalid Duplicate Days ${suffix}`,
                exercise.id
            );
            payload.days[1].dayNumber = 1;

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: payload
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Rest days cannot contain exercises", async () => {
            const payload = regularTemplatePayload(
                `Invalid Rest Day ${suffix}`,
                exercise.id
            );
            payload.days[1].exercises = [{
                exerciseId: exercise.id,
                sortOrder: 1,
                sets: 2,
                restSeconds: 60
            }];

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: payload
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Workout days must contain at least one exercise", async () => {
            const payload = regularTemplatePayload(
                `Invalid Empty Workout Day ${suffix}`,
                exercise.id
            );
            payload.days[0].exercises = [];

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: payload
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("Template creation rejects unknown or inactive exercises", async () => {
            const payload = regularTemplatePayload(
                `Invalid Exercise Reference ${suffix}`,
                "00000000-0000-4000-8000-000000000001"
            );

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: payload
                }
            );

            assert.equal(response.status, 404);
            assert.equal(body.error.code, "EXERCISE_NOT_FOUND");
        });

        await t.test("Owner can update template metadata without changing its day structure", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${ownerTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        name: `${ownerTemplateName} Updated`,
                        description: "Updated synthetic description."
                    }
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.template.name, `${ownerTemplateName} Updated`);
            assert.equal(body.data.template.days.length, 2);
            assert.equal(body.data.template.days[0].exercises.length, 1);
        });

        await t.test("Regular template cannot be updated with a null fitness goal", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${ownerTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: { fitnessGoal: null }
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "WORKOUT_GOAL_REQUIRED");
        });

        await t.test("Common 15-day beginner template accepts a null fitness goal", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: beginner15DayPayload(beginnerTemplateName, exercise.id)
                }
            );

            assert.equal(response.status, 201);
            beginnerTemplate = body.data.template;
            assert.equal(beginnerTemplate.templateType, "BEGINNER_15_DAY");
            assert.equal(beginnerTemplate.fitnessGoal, null);
            assert.equal(beginnerTemplate.fitnessLevel, "BEGINNER");
            assert.equal(beginnerTemplate.totalDays, 15);
            assert.equal(beginnerTemplate.days.length, 15);
            assert.equal(beginnerTemplate.days[6].isRestDay, true);
            assert.equal(beginnerTemplate.days[6].exercises.length, 0);
        });

        await t.test("Trainer without template permission can read templates", async () => {
            reader = await createTrainer(
                baseUrl,
                owner,
                ownerCookies,
                "template-reader",
                false
            );

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                { accessToken: reader.accessToken }
            );

            assert.equal(response.status, 200);
            assert.ok(body.data.templates.some(item => item.id === ownerTemplate.id));
        });

        await t.test("Trainer without template permission cannot create, update or archive templates", async () => {
            const create = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: regularTemplatePayload(
                        `Denied Template ${suffix}`,
                        exercise.id
                    )
                }
            );

            assert.equal(create.response.status, 403);
            assert.equal(create.body.error.code, "TEMPLATE_PERMISSION_REQUIRED");

            const update = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${ownerTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: { name: "Unauthorised Template Update" }
                }
            );

            assert.equal(update.response.status, 403);

            const archive = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${ownerTemplate.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: {}
                }
            );

            assert.equal(archive.response.status, 403);
        });

        await t.test("Trainer with template permission can create, update and archive templates", async () => {
            manager = await createTrainer(
                baseUrl,
                owner,
                ownerCookies,
                "template-manager",
                true
            );

            const create = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: manager.accessToken,
                    cookieJar: manager.cookies,
                    csrfToken: manager.csrfToken,
                    json: regularTemplatePayload(managerTemplateName, exercise.id)
                }
            );

            assert.equal(create.response.status, 201);
            managerTemplate = create.body.data.template;
            assert.equal(managerTemplate.createdByUserId, manager.userId);

            const update = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${managerTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: manager.accessToken,
                    cookieJar: manager.cookies,
                    csrfToken: manager.csrfToken,
                    json: { description: "Updated by authorised Trainer." }
                }
            );

            assert.equal(update.response.status, 200);
            assert.equal(
                update.body.data.template.description,
                "Updated by authorised Trainer."
            );

            const archive = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${managerTemplate.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: manager.accessToken,
                    cookieJar: manager.cookies,
                    csrfToken: manager.csrfToken,
                    json: {}
                }
            );

            assert.equal(archive.response.status, 200);
            assert.equal(archive.body.data.template.isActive, false);
        });

        await t.test("Archived templates are excluded by default and available on explicit request", async () => {
            const defaultList = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                { accessToken: owner.accessToken }
            );

            assert.equal(defaultList.response.status, 200);
            assert.equal(
                defaultList.body.data.templates.some(
                    item => item.id === managerTemplate.id
                ),
                false
            );

            const archivedList = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates?isActive=false",
                { accessToken: owner.accessToken }
            );

            assert.equal(archivedList.response.status, 200);
            assert.ok(
                archivedList.body.data.templates.some(
                    item => item.id === managerTemplate.id
                )
            );
        });

        await t.test("Owner can archive a template without deleting nested structure", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${ownerTemplate.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {}
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.template.isActive, false);
            assert.equal(body.data.template.days.length, 2);
            assert.equal(body.data.template.days[0].exercises.length, 1);

            const persisted = await db.orm.public.WorkoutTemplate
                .whereUnique({ id: ownerTemplate.id })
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
