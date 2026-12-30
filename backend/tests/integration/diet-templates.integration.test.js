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
const { updateDietTemplate } = await import(
    "../../src/modules/diet-templates/diet-templates.service.js"
);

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
        email: `diet-template.${label}.${suffix}@example.com`,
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

    const { response } = await apiRequest(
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

    return { ...session, cookies };
}

function syntheticMeals({ includeOptional = false, withNutrition = false } = {}) {
    // Deliberately generic synthetic placeholders (no invented real diet advice).
    const base = [
        {
            mealSlot: "DINNER",
            foodItems: "Synthetic dinner placeholder item",
            nutritionInfo: withNutrition ? { placeholderKey: "dinner-meta" } : null,
            notes: "Synthetic dinner note",
            sortOrder: 4
        },
        {
            mealSlot: "BREAKFAST",
            foodItems: "Synthetic breakfast placeholder item",
            nutritionInfo: withNutrition ? { placeholderKey: "breakfast-meta" } : null,
            notes: "Synthetic breakfast note",
            sortOrder: 1
        },
        {
            mealSlot: "EVENING_SNACKS",
            foodItems: "Synthetic evening placeholder item",
            nutritionInfo: null,
            sortOrder: 3
        },
        {
            mealSlot: "LUNCH",
            foodItems: "Synthetic lunch placeholder item",
            nutritionInfo: withNutrition ? { placeholderKey: "lunch-meta" } : null,
            notes: "Synthetic lunch note",
            sortOrder: 2
        }
    ];

    if (includeOptional) {
        base.push(
            {
                mealSlot: "PRE_WORKOUT",
                foodItems: "Synthetic pre-workout placeholder item",
                sortOrder: 5
            },
            {
                mealSlot: "POST_WORKOUT",
                foodItems: "Synthetic post-workout placeholder item",
                sortOrder: 6
            }
        );
    }

    return base;
}

test("MOD-09 Diet Template Management HTTP integration tests", async t => {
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
    let reader;
    let manager;
    let primaryTemplate;
    let trainerTemplate;

    const suffix = randomBytes(6).toString("hex");

    try {
        await t.test("Unauthenticated requests cannot read or modify diet templates", async () => {
            const getRes = await apiRequest(baseUrl, "/api/v1/diet-templates");
            assert.equal(getRes.response.status, 401);
            assert.equal(getRes.body.error.code, "AUTH_REQUIRED");
        });

        await t.test("Owner login succeeds", async () => {
            owner = await login(
                baseUrl,
                ownerEmail,
                ownerPassword,
                ownerCookies
            );
            assert.equal(owner.role, "OWNER");
        });

        await t.test("CSRF and Origin protections are enforced on mutations", async () => {
            const badOrigin = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates",
                {
                    method: "POST",
                    origin: "https://evil.example.com",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        name: `Bad Origin ${suffix}`,
                        fitnessGoal: "MUSCLE_GAIN",
                        foodPreference: "VEG",
                        meals: syntheticMeals()
                    }
                }
            );
            assert.equal(badOrigin.response.status, 403);

            const missingCsrf = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    json: {
                        name: `Missing CSRF ${suffix}`,
                        fitnessGoal: "MUSCLE_GAIN",
                        foodPreference: "VEG",
                        meals: syntheticMeals()
                    }
                }
            );
            assert.equal(missingCsrf.response.status, 403);
        });

        await t.test("Owner can create templates for all six goal and food preference combinations", async () => {
            const goals = ["MUSCLE_GAIN", "FAT_LOSS", "WEIGHT_GAIN"];
            const preferences = ["VEG", "NON_VEG"];

            for (const fitnessGoal of goals) {
                for (const foodPreference of preferences) {
                    const { response, body } = await apiRequest(
                        baseUrl,
                        "/api/v1/diet-templates",
                        {
                            method: "POST",
                            accessToken: owner.accessToken,
                            cookieJar: ownerCookies,
                            csrfToken: owner.csrfToken,
                            json: {
                                name: `MOD09 ${fitnessGoal} ${foodPreference} ${suffix}`,
                                fitnessGoal,
                                foodPreference,
                                description: "Synthetic diet template.",
                                meals: syntheticMeals({
                                    includeOptional:
                                        fitnessGoal === "MUSCLE_GAIN" &&
                                        foodPreference === "VEG",
                                    withNutrition:
                                        fitnessGoal === "MUSCLE_GAIN" &&
                                        foodPreference === "VEG"
                                })
                            }
                        }
                    );

                    assert.equal(response.status, 201);
                    assert.equal(body.success, true);

                    const tpl = body.data.template;
                    assert.equal(tpl.fitnessGoal, fitnessGoal);
                    assert.equal(tpl.foodPreference, foodPreference);
                    assert.equal(tpl.createdByUserId, owner.userId);
                    assert.equal(tpl.isActive, true);

                    // Verify meals are returned in sortOrder ascending regardless of input order
                    assert.deepEqual(
                        tpl.meals.map(m => m.sortOrder),
                        tpl.meals.map((_, idx) => idx + 1)
                    );

                    if (
                        fitnessGoal === "MUSCLE_GAIN" &&
                        foodPreference === "VEG"
                    ) {
                        primaryTemplate = tpl;
                        assert.equal(tpl.meals.length, 6);
                        assert.equal(tpl.meals[0].mealSlot, "BREAKFAST");
                        assert.equal(tpl.meals[0].isOptional, false);
                        assert.deepEqual(tpl.meals[0].nutritionInfo, {
                            placeholderKey: "breakfast-meta"
                        });
                        assert.equal(tpl.meals[2].nutritionInfo, null);
                        assert.equal(tpl.meals[4].mealSlot, "PRE_WORKOUT");
                        assert.equal(tpl.meals[4].isOptional, true);
                        assert.equal(tpl.meals[5].mealSlot, "POST_WORKOUT");
                        assert.equal(tpl.meals[5].isOptional, true);
                    }
                }
            }
        });

        await t.test("Validation rejects invalid enums, missing mandatory slots, optional mandatory slots, required optional slots, and injected createdByUserId", async () => {
            const badGoal = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `Bad Goal ${suffix}`,
                    fitnessGoal: "STRENGTH",
                    foodPreference: "VEG",
                    meals: syntheticMeals()
                }
            });
            assert.equal(badGoal.response.status, 400);
            assert.equal(badGoal.body.error.code, "VALIDATION_ERROR");

            const badPref = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `Bad Pref ${suffix}`,
                    fitnessGoal: "FAT_LOSS",
                    foodPreference: "VEGAN",
                    meals: syntheticMeals()
                }
            });
            assert.equal(badPref.response.status, 400);

            const badSlot = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `Bad Slot ${suffix}`,
                    fitnessGoal: "FAT_LOSS",
                    foodPreference: "VEG",
                    meals: syntheticMeals().map((m, i) =>
                        i === 0 ? { ...m, mealSlot: "MIDNIGHT_SNACK" } : m
                    )
                }
            });
            assert.equal(badSlot.response.status, 400);

            const missingDinner = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `Missing Dinner ${suffix}`,
                    fitnessGoal: "FAT_LOSS",
                    foodPreference: "VEG",
                    meals: [
                        ...syntheticMeals().filter(m => m.mealSlot !== "DINNER"),
                        {
                            mealSlot: "PRE_WORKOUT",
                            foodItems: "Synthetic pre",
                            sortOrder: 4
                        }
                    ]
                }
            });
            assert.equal(missingDinner.response.status, 400);

            const optionalMandatory = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `Optional Mandatory ${suffix}`,
                    fitnessGoal: "FAT_LOSS",
                    foodPreference: "VEG",
                    meals: syntheticMeals().map(m =>
                        m.mealSlot === "BREAKFAST" ? { ...m, isOptional: true } : m
                    )
                }
            });
            assert.equal(optionalMandatory.response.status, 400);

            const requiredPreWorkout = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `Required PreWorkout ${suffix}`,
                    fitnessGoal: "FAT_LOSS",
                    foodPreference: "VEG",
                    meals: [
                        ...syntheticMeals(),
                        {
                            mealSlot: "PRE_WORKOUT",
                            isOptional: false,
                            foodItems: "Synthetic pre-workout item"
                        }
                    ]
                }
            });
            assert.equal(requiredPreWorkout.response.status, 400);

            const requiredPostWorkout = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `Required PostWorkout ${suffix}`,
                    fitnessGoal: "FAT_LOSS",
                    foodPreference: "VEG",
                    meals: [
                        ...syntheticMeals(),
                        {
                            mealSlot: "POST_WORKOUT",
                            isOptional: false,
                            foodItems: "Synthetic post-workout item"
                        }
                    ]
                }
            });
            assert.equal(requiredPostWorkout.response.status, 400);

            const injectedCreator = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `Injected Creator ${suffix}`,
                    fitnessGoal: "FAT_LOSS",
                    foodPreference: "VEG",
                    createdByUserId: "00000000-0000-4000-8000-000000000001",
                    meals: syntheticMeals()
                }
            });
            assert.equal(injectedCreator.response.status, 400);
        });

        await t.test("Duplicate meal sortOrder values are accepted and missing sortOrder defaults to 1", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        name: `MOD09 Default & Dup Sort ${suffix}`,
                        fitnessGoal: "FAT_LOSS",
                        foodPreference: "VEG",
                        meals: [
                            { mealSlot: "BREAKFAST", foodItems: "Synthetic breakfast" },
                            { mealSlot: "LUNCH", foodItems: "Synthetic lunch", sortOrder: 1 },
                            { mealSlot: "EVENING_SNACKS", foodItems: "Synthetic snack", sortOrder: 2 },
                            { mealSlot: "DINNER", foodItems: "Synthetic dinner", sortOrder: 2 },
                            { mealSlot: "PRE_WORKOUT", foodItems: "Synthetic pre-workout" },
                            { mealSlot: "POST_WORKOUT", foodItems: "Synthetic post-workout" }
                        ]
                    }
                }
            );

            assert.equal(response.status, 201);
            const tpl = body.data.template;
            assert.equal(tpl.meals.length, 6);
            assert.deepEqual(
                tpl.meals.map(m => m.sortOrder),
                [1, 1, 1, 1, 2, 2]
            );
            const pre = tpl.meals.find(m => m.mealSlot === "PRE_WORKOUT");
            const post = tpl.meals.find(m => m.mealSlot === "POST_WORKOUT");
            assert.equal(pre.isOptional, true);
            assert.equal(post.isOptional, true);
        });

        await t.test("List filtering, detail retrieval, invalid ID, and 404 handling work", async () => {
            const listRes = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates?fitnessGoal=MUSCLE_GAIN&foodPreference=VEG",
                { accessToken: owner.accessToken }
            );
            assert.equal(listRes.response.status, 200);
            assert.ok(
                listRes.body.data.templates.some(t => t.id === primaryTemplate.id)
            );

            const badFilter = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates?foodPreference=KETO",
                { accessToken: owner.accessToken }
            );
            assert.equal(badFilter.response.status, 400);

            const detailRes = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${primaryTemplate.id}`,
                { accessToken: owner.accessToken }
            );
            assert.equal(detailRes.response.status, 200);
            assert.equal(detailRes.body.data.template.meals.length, 6);

            const badId = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates/not-a-uuid",
                { accessToken: owner.accessToken }
            );
            assert.equal(badId.response.status, 400);

            const missing = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates/00000000-0000-4000-8000-000000000001",
                { accessToken: owner.accessToken }
            );
            assert.equal(missing.response.status, 404);
            assert.equal(missing.body.error.code, "DIET_TEMPLATE_NOT_FOUND");
        });

        await t.test("Update metadata preserves meals; PATCH with meals replaces meals cleanly and PUT is unavailable", async () => {
            const metaRes = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${primaryTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        name: `MOD09 Primary Updated ${suffix}`,
                        description: "Updated synthetic description."
                    }
                }
            );
            assert.equal(metaRes.response.status, 200);
            assert.equal(metaRes.body.data.template.name, `MOD09 Primary Updated ${suffix}`);
            assert.equal(metaRes.body.data.template.meals.length, 6);

            const emptyUpdate = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${primaryTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {}
                }
            );
            assert.equal(emptyUpdate.response.status, 400);

            const putRemoved = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${primaryTemplate.id}`,
                {
                    method: "PUT",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        meals: syntheticMeals({ includeOptional: false, withNutrition: false })
                    }
                }
            );
            assert.equal(putRemoved.response.status, 404);

            const replaceRes = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${primaryTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        meals: syntheticMeals({ includeOptional: false, withNutrition: false })
                    }
                }
            );
            assert.equal(replaceRes.response.status, 200);
            assert.equal(replaceRes.body.data.template.meals.length, 4);
            assert.deepEqual(
                replaceRes.body.data.template.meals.map(m => m.sortOrder),
                [1, 2, 3, 4]
            );
            assert.equal(replaceRes.body.data.template.meals[0].nutritionInfo, null);
        });

        await t.test("Meal replacement rolls back atomically when DB insert fails", async () => {
            // Force a PostgreSQL CHECK constraint failure inside the transaction
            await assert.rejects(
                updateDietTemplate(primaryTemplate.id, {
                    name: "Should Roll Back Name",
                    meals: [
                        {
                            mealSlot: "INVALID_DB_SLOT",
                            isOptional: false,
                            foodItems: "Synthetic item",
                            nutritionInfo: null,
                            notes: null,
                            sortOrder: 1
                        }
                    ]
                })
            );

            const verify = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${primaryTemplate.id}`,
                { accessToken: owner.accessToken }
            );
            assert.equal(verify.response.status, 200);
            assert.equal(verify.body.data.template.name, `MOD09 Primary Updated ${suffix}`);
            assert.equal(verify.body.data.template.meals.length, 4);
        });

        await t.test("Trainer permissions enforce canManageTemplates strictly", async () => {
            reader = await createTrainer(
                baseUrl,
                owner,
                ownerCookies,
                "diet-reader",
                false
            );
            manager = await createTrainer(
                baseUrl,
                owner,
                ownerCookies,
                "diet-manager",
                true
            );

            const readerList = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates",
                { accessToken: reader.accessToken }
            );
            assert.equal(readerList.response.status, 200);

            const readerCreate = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates",
                {
                    method: "POST",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: {
                        name: `Denied Create ${suffix}`,
                        fitnessGoal: "FAT_LOSS",
                        foodPreference: "VEG",
                        meals: syntheticMeals()
                    }
                }
            );
            assert.equal(readerCreate.response.status, 403);
            assert.equal(readerCreate.body.error.code, "TEMPLATE_PERMISSION_REQUIRED");
            assert.equal(
                readerCreate.body.error.message,
                "You do not have permission to manage templates."
            );

            const readerPatch = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${primaryTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: { name: "Denied Update" }
                }
            );
            assert.equal(readerPatch.response.status, 403);

            const readerArchive = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${primaryTemplate.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: reader.accessToken,
                    cookieJar: reader.cookies,
                    csrfToken: reader.csrfToken,
                    json: {}
                }
            );
            assert.equal(readerArchive.response.status, 403);

            const managerCreate = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates",
                {
                    method: "POST",
                    accessToken: manager.accessToken,
                    cookieJar: manager.cookies,
                    csrfToken: manager.csrfToken,
                    json: {
                        name: `Manager Diet Template ${suffix}`,
                        fitnessGoal: "WEIGHT_GAIN",
                        foodPreference: "NON_VEG",
                        meals: syntheticMeals({ includeOptional: true })
                    }
                }
            );
            assert.equal(managerCreate.response.status, 201);
            trainerTemplate = managerCreate.body.data.template;
            assert.equal(trainerTemplate.createdByUserId, manager.userId);

            const managerArchive = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${trainerTemplate.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: manager.accessToken,
                    cookieJar: manager.cookies,
                    csrfToken: manager.csrfToken,
                    json: {}
                }
            );
            assert.equal(managerArchive.response.status, 200);
            assert.equal(managerArchive.body.data.template.isActive, false);
            assert.equal(managerArchive.body.data.template.meals.length, 6);
        });

        await t.test("Archived templates are excluded by default and visible with isActive=false", async () => {
            const activeList = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates",
                { accessToken: owner.accessToken }
            );
            assert.equal(activeList.response.status, 200);
            assert.equal(
                activeList.body.data.templates.some(t => t.id === trainerTemplate.id),
                false
            );

            const archivedList = await apiRequest(
                baseUrl,
                "/api/v1/diet-templates?isActive=false",
                { accessToken: owner.accessToken }
            );
            assert.equal(archivedList.response.status, 200);
            assert.ok(
                archivedList.body.data.templates.some(t => t.id === trainerTemplate.id)
            );
        });

    } finally {
        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();
    }
});
