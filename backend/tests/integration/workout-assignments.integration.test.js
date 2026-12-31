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
        email: `beginner-prog.${label}.${suffix}@example.com`,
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

    return { ...session, cookies, profileId: body.data.trainer.id };
}

function uniquePhoneNumber() {
    const digits = [...randomBytes(7)]
        .map(byte => String(byte % 10))
        .join("");

    return `+1555${digits}`;
}

async function registerMember(
    baseUrl,
    actor,
    actorCookies,
    overrides = {}
) {
    const joiningDate = "2026-12-01";
    const { response, body } = await apiRequest(
        baseUrl,
        "/api/v1/members",
        {
            method: "POST",
            accessToken: actor.accessToken,
            cookieJar: actorCookies,
            csrfToken: actor.csrfToken,
            json: {
                fullName: "Synthetic Beginner Member",
                whatsappNumberE164: uniquePhoneNumber(),
                joiningDate,
                ageYears: 24,
                activeFitnessGoal: "MUSCLE_GAIN",
                fitnessLevel: "BEGINNER",
                foodPreference: "VEG",
                consents: {
                    whatsappMessaging: true,
                    progressPhotos: true,
                    healthData: false
                },
                ...overrides
            }
        }
    );

    assert.equal(response.status, 201, "Member registration failed.");
    return body.data.member;
}

function buildBeginner15DayDays(
    primaryExerciseId,
    secondaryExerciseId,
    notesField = "customNotes"
) {
    return Array.from({ length: 15 }, (_, index) => {
        const dayNumber = index + 1;
        const isRestDay = dayNumber === 5 || dayNumber === 10 || dayNumber === 15;

        return {
            dayNumber,
            dayTitle: isRestDay
                ? `Day ${dayNumber} - Rest`
                : `Day ${dayNumber} - Foundation`,
            isRestDay,
            notes: isRestDay ? "Active recovery." : `Controlled tempo day ${dayNumber}.`,
            exercises: isRestDay
                ? []
                : [
                    {
                        exerciseId: primaryExerciseId,
                        sortOrder: 1,
                        sets: 2,
                        targetReps: "10-12",
                        recommendedWeightKg: "10.00",
                        restSeconds: 60,
                        [notesField]: "Keep shoulders down."
                    },
                    {
                        exerciseId: secondaryExerciseId,
                        sortOrder: 2,
                        sets: 2,
                        targetReps: "12",
                        durationSeconds: 45,
                        restSeconds: 45,
                        [notesField]: "Maintain neutral spine."
                    }
                ]
        };
    });
}

test("MOD-08 15-Day Beginner Programme HTTP integration tests", async t => {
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
    let trainerA;
    let trainerB;
    let exerciseA;
    let exerciseB;
    let inactiveExercise;
    let beginnerTemplate;
    let archivedBeginnerTemplate;
    let regularTemplate;
    let memberA;
    let memberB;
    let inactiveMember;
    let memberAAssignment;
    let memberBAssignment;

    const suffix = randomBytes(6).toString("hex");

    try {
        await t.test("Owner login succeeds", async () => {
            owner = await login(
                baseUrl,
                ownerEmail,
                ownerPassword,
                ownerCookies
            );

            assert.equal(owner.role, "OWNER");
        });

        await t.test("Setup: create exercises, trainers, templates, and members", async () => {
            const categories = await apiRequest(
                baseUrl,
                "/api/v1/exercises/categories",
                { accessToken: owner.accessToken }
            );
            assert.equal(categories.response.status, 200);
            const category = categories.body.data.categories[0];
            assert.ok(category);

            const exARes = await apiRequest(baseUrl, "/api/v1/exercises", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    categoryId: category.id,
                    name: `MOD08 Push Press ${suffix}`,
                    targetMuscle: "Shoulders",
                    difficultyLevel: "BEGINNER",
                    instructions: "Press smoothly overhead.",
                    safetyGuidance: "Brace core throughout."
                }
            });
            assert.equal(exARes.response.status, 201);
            exerciseA = exARes.body.data.exercise;

            const exBRes = await apiRequest(baseUrl, "/api/v1/exercises", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    categoryId: category.id,
                    name: `MOD08 Plank Hold ${suffix}`,
                    targetMuscle: "Core",
                    difficultyLevel: "BEGINNER",
                    instructions: "Hold forearm plank.",
                    safetyGuidance: "Do not sag hips."
                }
            });
            assert.equal(exBRes.response.status, 201);
            exerciseB = exBRes.body.data.exercise;

            const exInactiveRes = await apiRequest(baseUrl, "/api/v1/exercises", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    categoryId: category.id,
                    name: `MOD08 Inactive Ex ${suffix}`,
                    targetMuscle: "Chest",
                    difficultyLevel: "BEGINNER",
                    instructions: "Inactive test exercise."
                }
            });
            assert.equal(exInactiveRes.response.status, 201);
            inactiveExercise = exInactiveRes.body.data.exercise;

            const archiveExRes = await apiRequest(
                baseUrl,
                `/api/v1/exercises/${inactiveExercise.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {}
                }
            );
            assert.equal(archiveExRes.response.status, 200);

            trainerA = await createTrainer(
                baseUrl,
                owner,
                ownerCookies,
                "mod08-a",
                true
            );
            trainerB = await createTrainer(
                baseUrl,
                owner,
                ownerCookies,
                "mod08-b",
                false
            );

            // Trainer with canManageTemplates: true creates the 15-day beginner template
            const begTplRes = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        name: `MOD08 Master 15-Day ${suffix}`,
                        templateType: "BEGINNER_15_DAY",
                        fitnessLevel: "BEGINNER",
                        totalDays: 15,
                        description: "Master 15-day onboarding programme.",
                        days: buildBeginner15DayDays(exerciseA.id, exerciseB.id)
                    }
                }
            );
            assert.equal(begTplRes.response.status, 201);
            beginnerTemplate = begTplRes.body.data.template;
            assert.equal(beginnerTemplate.days.length, 15);

            // Trainer without canManageTemplates cannot create a 15-day beginner template
            const deniedTplRes = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: {
                        name: `MOD08 Denied 15-Day ${suffix}`,
                        templateType: "BEGINNER_15_DAY",
                        fitnessLevel: "BEGINNER",
                        totalDays: 15,
                        days: buildBeginner15DayDays(exerciseA.id, exerciseB.id)
                    }
                }
            );
            assert.equal(deniedTplRes.response.status, 403);
            assert.equal(deniedTplRes.body.error.code, "TEMPLATE_PERMISSION_REQUIRED");

            // Create and archive another 15-day beginner template
            const archTplRes = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        name: `MOD08 Archived 15-Day ${suffix}`,
                        templateType: "BEGINNER_15_DAY",
                        fitnessLevel: "BEGINNER",
                        totalDays: 15,
                        days: buildBeginner15DayDays(exerciseA.id, exerciseB.id)
                    }
                }
            );
            assert.equal(archTplRes.response.status, 201);
            archivedBeginnerTemplate = archTplRes.body.data.template;

            const archDone = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${archivedBeginnerTemplate.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {}
                }
            );
            assert.equal(archDone.response.status, 200);

            // Create a regular MOD-07 template
            const regTplRes = await apiRequest(
                baseUrl,
                "/api/v1/workout-templates",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        name: `MOD08 Regular Plan ${suffix}`,
                        templateType: "REGULAR_GOAL",
                        fitnessGoal: "MUSCLE_GAIN",
                        fitnessLevel: "INTERMEDIATE",
                        totalDays: 2,
                        days: [
                            {
                                dayNumber: 1,
                                dayTitle: "Day 1 - Upper",
                                isRestDay: false,
                                exercises: [
                                    {
                                        exerciseId: exerciseA.id,
                                        sortOrder: 1,
                                        sets: 4,
                                        targetReps: "8-10",
                                        recommendedWeightKg: "20.00",
                                        restSeconds: 90
                                    }
                                ]
                            },
                            {
                                dayNumber: 2,
                                dayTitle: "Day 2 - Rest",
                                isRestDay: true,
                                exercises: []
                            }
                        ]
                    }
                }
            );
            assert.equal(regTplRes.response.status, 201);
            regularTemplate = regTplRes.body.data.template;

            memberA = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `Beginner Member A ${suffix}`,
                assignedTrainerId: trainerA.profileId
            });

            memberB = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `Beginner Member B ${suffix}`,
                assignedTrainerId: trainerB.profileId
            });

            inactiveMember = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `Inactive Member ${suffix}`,
                assignedTrainerId: trainerA.profileId
            });

            // Transition inactiveMember to INACTIVE in DB to test eligibility rejection
            await db.orm.public.Member
                .whereUnique({ id: inactiveMember.id })
                .updateFirst({ membershipStatus: "INACTIVE" });

            // Ensure gym_settings enforces ASSIGNED_ONLY for trainer scope tests
            const scopePatch = await apiRequest(
                baseUrl,
                "/api/v1/gym-settings",
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: { trainerMemberScope: "ASSIGNED_ONLY" }
                }
            );
            assert.equal(scopePatch.response.status, 200);
        });

        await t.test("Security: unauthenticated, missing CSRF, and unapproved origin requests are rejected", async () => {
            const unauth = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`
            );
            assert.equal(unauth.response.status, 401);
            assert.equal(unauth.body.error.code, "AUTH_REQUIRED");

            const badOrigin = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    origin: "https://evil.example.com",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(badOrigin.response.status, 403);

            const missingCsrf = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(missingCsrf.response.status, 403);
        });

        await t.test("Validation rejects invalid UUIDs, unexpected fields, non-beginner templates, and inactive templates", async () => {
            const badMemberId = await apiRequest(
                baseUrl,
                "/api/v1/members/not-a-uuid/workout-assignments",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(badMemberId.response.status, 400);
            assert.equal(badMemberId.body.error.code, "VALIDATION_ERROR");

            const extraField = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05",
                        unexpectedProp: true
                    }
                }
            );
            assert.equal(extraField.response.status, 400);
            assert.equal(extraField.body.error.code, "VALIDATION_ERROR");

            const invalidType = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        assignmentType: "INVALID_TYPE",
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(invalidType.response.status, 400);

            const nonBeginnerTpl = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: regularTemplate.id,
                        assignmentType: "BEGINNER_15_DAY",
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(nonBeginnerTpl.response.status, 400);
            assert.equal(nonBeginnerTpl.body.error.code, "INVALID_TEMPLATE_TYPE");

            const archivedTpl = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: archivedBeginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(archivedTpl.response.status, 404);
            assert.equal(archivedTpl.body.error.code, "WORKOUT_TEMPLATE_NOT_FOUND");
        });

        await t.test("Missing, inactive, and inaccessible Members are rejected", async () => {
            const missingMember = await apiRequest(
                baseUrl,
                "/api/v1/members/00000000-0000-4000-8000-000000000001/workout-assignments",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(missingMember.response.status, 404);
            assert.equal(missingMember.body.error.code, "MEMBER_NOT_FOUND");

            const inactiveRes = await apiRequest(
                baseUrl,
                `/api/v1/members/${inactiveMember.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(inactiveRes.response.status, 409);
            assert.equal(inactiveRes.body.error.code, "MEMBER_NOT_ACTIVE");

            // Trainer B cannot assign to Member A (assigned to Trainer A)
            const deniedTrainer = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );
            assert.equal(deniedTrainer.response.status, 403);
            assert.equal(deniedTrainer.body.error.code, "MEMBER_ACCESS_FORBIDDEN");
        });

        await t.test("Owner can assign a valid 15-day beginner template and copy all 15 days and nested exercises", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );

            assert.equal(response.status, 201);
            assert.equal(body.success, true);

            memberAAssignment = body.data.assignment;
            assert.equal(memberAAssignment.memberId, memberA.id);
            assert.equal(memberAAssignment.sourceTemplateId, beginnerTemplate.id);
            assert.equal(memberAAssignment.assignedByUserId, owner.userId);
            assert.equal(memberAAssignment.assignmentType, "BEGINNER_15_DAY");
            assert.equal(memberAAssignment.fitnessGoal, memberA.activeFitnessGoal);
            assert.equal(memberAAssignment.versionNumber, 1);
            assert.equal(memberAAssignment.status, "ACTIVE");
            assert.equal(memberAAssignment.startedAt, "2026-12-05");
            assert.equal(memberAAssignment.endedAt, null);

            assert.equal(memberAAssignment.days.length, 15);
            assert.deepEqual(
                memberAAssignment.days.map(d => d.dayNumber),
                Array.from({ length: 15 }, (_, i) => i + 1)
            );
            assert.equal(memberAAssignment.days[0].scheduledDate, "2026-12-05");
            assert.equal(memberAAssignment.days[14].scheduledDate, "2026-12-19");
            assert.equal(memberAAssignment.days[4].isRestDay, true);
            assert.equal(memberAAssignment.days[4].exercises.length, 0);
            assert.equal(memberAAssignment.days[0].exercises.length, 2);
            assert.deepEqual(
                memberAAssignment.days[0].exercises.map(e => e.sortOrder),
                [1, 2]
            );
            assert.equal(memberAAssignment.days[0].exercises[0].exerciseId, exerciseA.id);
            assert.equal(memberAAssignment.days[0].exercises[0].exercise.safetyGuidance, "Brace core throughout.");
            assert.equal(memberAAssignment.days[0].exercises[0].customInstructions, "Keep shoulders down.");
            assert.equal(Number(memberAAssignment.days[0].exercises[0].recommendedWeightKg), 10);
            assert.equal(memberAAssignment.days[0].exercises[1].durationSeconds, 45);
        });

        await t.test("Duplicate active assignment without replaceActive is rejected, and DB partial unique index enforces single active plan", async () => {
            const dup = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-06"
                    }
                }
            );

            assert.equal(dup.response.status, 409);
            assert.equal(dup.body.error.code, "ACTIVE_ASSIGNMENT_EXISTS");

            // Direct DB check that partial unique index blocks a second ACTIVE row
            await assert.rejects(
                db.orm.public.MemberWorkoutAssignment.create({
                    memberId: memberA.id,
                    sourceTemplateId: beginnerTemplate.id,
                    planName: "Illegal Second Active",
                    assignmentType: "BEGINNER_15_DAY",
                    fitnessGoal: "MUSCLE_GAIN",
                    versionNumber: 99,
                    status: "ACTIVE",
                    startedAt: "2026-12-06",
                    assignedByUserId: owner.userId
                })
            );
        });

        await t.test("Assigning same template to Member B succeeds and stays isolated", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberB.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        startedAt: "2026-12-05"
                    }
                }
            );

            assert.equal(response.status, 201);
            memberBAssignment = body.data.assignment;
            assert.equal(memberBAssignment.assignedByUserId, trainerB.userId);
        });

        await t.test("Unauthorised Trainer cannot view or customise another Trainer's Member schedule", async () => {
            const getDenied = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(getDenied.response.status, 403);

            const listDenied = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(listDenied.response.status, 403);

            const patchDenied = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/days/1`,
                {
                    method: "PATCH",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: { dayTitle: "Hijacked Day 1" }
                }
            );
            assert.equal(patchDenied.response.status, 403);
        });

        await t.test("Authorised Trainer can customise Member A schedule without affecting master template or Member B", async () => {
            // Snapshot original master template before any member customisation
            const masterBeforeRes = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${beginnerTemplate.id}`,
                { accessToken: owner.accessToken }
            );
            assert.equal(masterBeforeRes.response.status, 200);
            const masterBefore = masterBeforeRes.body.data.template;

            // 1) Customise Day 1 via PATCH .../days/1: reorder, add/remove exercises, change sets/reps/weight/duration/rest/scheduledDate/instructions
            const patchDay1 = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/days/1`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        dayTitle: "Day 1 - Custom Shoulder & Core",
                        scheduledDate: "2026-12-06",
                        notes: "Trainer adjusted for wrist comfort.",
                        exercises: [
                            {
                                exerciseId: exerciseB.id,
                                sortOrder: 1,
                                sets: 3,
                                targetReps: "15",
                                durationSeconds: 60,
                                restSeconds: 30,
                                customInstructions: "Plank first to warm up core."
                            },
                            {
                                exerciseId: exerciseA.id,
                                sortOrder: 2,
                                sets: 4,
                                targetReps: "8",
                                recommendedWeightKg: "12.50",
                                restSeconds: 90,
                                customInstructions: "Use light dumbbells."
                            }
                        ]
                    }
                }
            );

            assert.equal(patchDay1.response.status, 200);
            const updatedA = patchDay1.body.data.assignment;
            assert.equal(updatedA.days[0].dayTitle, "Day 1 - Custom Shoulder & Core");
            assert.equal(updatedA.days[0].scheduledDate, "2026-12-06");
            assert.equal(updatedA.days[0].notes, "Trainer adjusted for wrist comfort.");
            assert.equal(updatedA.days[0].exercises[0].exerciseId, exerciseB.id);
            assert.equal(updatedA.days[0].exercises[1].exerciseId, exerciseA.id);
            assert.equal(Number(updatedA.days[0].exercises[1].recommendedWeightKg), 12.5);

            // 2) Remove an exercise on Day 3 (2 -> 1 exercise) via PATCH .../days/3
            const removeExDay3 = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/days/3`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        exercises: [
                            {
                                exerciseId: exerciseA.id,
                                sortOrder: 1,
                                sets: 3,
                                targetReps: "12",
                                restSeconds: 45,
                                customInstructions: "Single exercise focus."
                            }
                        ]
                    }
                }
            );
            assert.equal(removeExDay3.response.status, 200);
            assert.equal(removeExDay3.body.data.assignment.days[2].exercises.length, 1);

            // 3) Convert Day 2 to a rest day
            const restToggle = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/days/2`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        dayTitle: "Day 2 - Extra Rest",
                        isRestDay: true
                    }
                }
            );
            assert.equal(restToggle.response.status, 200);
            assert.equal(restToggle.body.data.assignment.days[1].isRestDay, true);
            assert.equal(restToggle.body.data.assignment.days[1].exercises.length, 0);

            // 4) Update via PATCH /api/v1/workout-assignments/:id (add exercise on Day 4, shift scheduledDate, update planName)
            const patchFullDays = buildBeginner15DayDays(
                exerciseA.id,
                exerciseB.id,
                "customInstructions"
            );
            patchFullDays[0].dayTitle = "Day 1 - Custom Shoulder & Core";
            patchFullDays[0].scheduledDate = "2026-12-06";
            patchFullDays[1].dayTitle = "Day 2 - Extra Rest";
            patchFullDays[1].isRestDay = true;
            patchFullDays[1].exercises = [];
            patchFullDays[2].exercises = [
                {
                    exerciseId: exerciseA.id,
                    sortOrder: 1,
                    sets: 3,
                    targetReps: "12",
                    restSeconds: 45,
                    customInstructions: "Single exercise focus."
                }
            ];
            patchFullDays[3].scheduledDate = "2026-12-10";
            patchFullDays[3].exercises.push({
                exerciseId: exerciseA.id,
                sortOrder: 3,
                sets: 2,
                targetReps: "15",
                restSeconds: 30,
                customInstructions: "Added finisher set."
            });

            const patchFullRes = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        planName: `${beginnerTemplate.name} Patched`,
                        days: patchFullDays
                    }
                }
            );
            assert.equal(patchFullRes.response.status, 200);
            assert.equal(patchFullRes.body.data.assignment.planName, `${beginnerTemplate.name} Patched`);
            assert.equal(patchFullRes.body.data.assignment.days[3].scheduledDate, "2026-12-10");
            assert.equal(patchFullRes.body.data.assignment.days[3].exercises.length, 3);

            // Restore planName back for downstream rollback assertion clarity
            const restoreNameRes = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: { planName: beginnerTemplate.name }
                }
            );
            assert.equal(restoreNameRes.response.status, 200);

            // Verify master template remained completely untouched (full deep equality check)
            const masterAfterRes = await apiRequest(
                baseUrl,
                `/api/v1/workout-templates/${beginnerTemplate.id}`,
                { accessToken: owner.accessToken }
            );
            assert.equal(masterAfterRes.response.status, 200);
            assert.deepEqual(masterAfterRes.body.data.template, masterBefore);

            // Verify Member B's schedule remained completely untouched
            const memberBRes = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberBAssignment.id}`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(memberBRes.response.status, 200);
            assert.equal(memberBRes.body.data.assignment.days[0].dayTitle, "Day 1 - Foundation");
            assert.equal(memberBRes.body.data.assignment.days[0].exercises[0].exerciseId, exerciseA.id);
            assert.equal(memberBRes.body.data.assignment.days[1].isRestDay, false);
            assert.equal(memberBRes.body.data.assignment.days[3].exercises.length, 2);
        });

        await t.test("Invalid schedule customisations are rejected and multi-table updates roll back atomically", async () => {
            // Missing days (<15 days)
            const missingDays = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}`,
                {
                    method: "PUT",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        days: buildBeginner15DayDays(
                            exerciseA.id,
                            exerciseB.id,
                            "customInstructions"
                        ).slice(0, 14)
                    }
                }
            );
            assert.equal(missingDays.response.status, 400);

            // Exercises on rest day
            const restWithExercises = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/days/2`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        isRestDay: true,
                        exercises: [
                            {
                                exerciseId: exerciseA.id,
                                sortOrder: 1,
                                sets: 2,
                                restSeconds: 60
                            }
                        ]
                    }
                }
            );
            assert.equal(restWithExercises.response.status, 400);

            // Empty workout day
            const emptyWorkoutDay = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/days/1`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        isRestDay: false,
                        exercises: []
                    }
                }
            );
            assert.equal(emptyWorkoutDay.response.status, 400);

            // Negative rest / invalid weight
            const negativeRest = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/days/1`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        exercises: [
                            {
                                exerciseId: exerciseA.id,
                                sortOrder: 1,
                                sets: 2,
                                restSeconds: -5
                            }
                        ]
                    }
                }
            );
            assert.equal(negativeRest.response.status, 400);

            // Inactive exercise on Day 14 in a full PUT with a changed planName -> must roll back planName & Day 1 too
            const invalidSchedule = buildBeginner15DayDays(
                exerciseA.id,
                exerciseB.id,
                "customInstructions"
            );
            invalidSchedule[13].exercises[0].exerciseId = inactiveExercise.id;

            const rollbackRes = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}`,
                {
                    method: "PUT",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        planName: "Should Roll Back Completely",
                        days: invalidSchedule
                    }
                }
            );
            assert.equal(rollbackRes.response.status, 404);
            assert.equal(rollbackRes.body.error.code, "EXERCISE_NOT_FOUND");

            const verifyIntact = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(verifyIntact.response.status, 200);
            assert.equal(verifyIntact.body.data.assignment.planName, beginnerTemplate.name);
            assert.equal(verifyIntact.body.data.assignment.days[0].dayTitle, "Day 1 - Custom Shoulder & Core");
        });

        await t.test("Versioned customisation preserves prior assignment version in history", async () => {
            const customDays = buildBeginner15DayDays(
                exerciseA.id,
                exerciseB.id,
                "customInstructions"
            );
            customDays[0].dayTitle = "Day 1 - V2 Revised";

            const v2Res = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}`,
                {
                    method: "PUT",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        planName: `MOD08 Custom V2 ${suffix}`,
                        createNewVersion: true,
                        days: customDays
                    }
                }
            );

            assert.equal(v2Res.response.status, 200);
            const v2 = v2Res.body.data.assignment;
            assert.equal(v2.versionNumber, 2);
            assert.equal(v2.status, "ACTIVE");
            assert.equal(v2.days[0].dayTitle, "Day 1 - V2 Revised");

            // Prior version 1 must be SUPERSEDED with intact customisation
            const listRes = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/workout-assignments?includeDays=true`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(listRes.response.status, 200);
            assert.equal(listRes.body.data.assignments.length, 2);
            const [latest, previous] = listRes.body.data.assignments;
            assert.equal(latest.versionNumber, 2);
            assert.equal(latest.status, "ACTIVE");
            assert.equal(previous.versionNumber, 1);
            assert.equal(previous.status, "SUPERSEDED");
            assert.equal(previous.days[0].dayTitle, "Day 1 - Custom Shoulder & Core");

            memberAAssignment = v2;
        });

        await t.test("Completion and graduation transitions preserve 15-day history and assign regular MOD-07 plan", async () => {
            // Invalid date (before startedAt)
            const badDate = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/complete-beginner`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        endedAt: "2026-12-01"
                    }
                }
            );
            assert.equal(badDate.response.status, 400);
            assert.equal(badDate.body.error.code, "INVALID_COMPLETION_DATE");

            // Valid/invalid graduation dates relative to assignment startedAt (timezone/date-independent)
            const startDateObj = new Date(`${memberAAssignment.startedAt}T00:00:00.000Z`);
            const endDateObj = new Date(startDateObj.getTime());
            endDateObj.setUTCDate(endDateObj.getUTCDate() + 14);
            const nextStartObj = new Date(endDateObj.getTime());
            nextStartObj.setUTCDate(nextStartObj.getUTCDate() + 1);
            const graduationEndedAt = endDateObj.toISOString().slice(0, 10);
            const graduationNextStartedAt = nextStartObj.toISOString().slice(0, 10);

            // Cannot graduate into another BEGINNER_15_DAY template
            const badNextType = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/complete-beginner`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        endedAt: graduationEndedAt,
                        nextTemplateId: beginnerTemplate.id
                    }
                }
            );
            assert.equal(badNextType.response.status, 400);
            assert.equal(badNextType.body.error.code, "INVALID_TEMPLATE_TYPE");

            // Valid graduation into regularTemplate
            const gradRes = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/complete-beginner`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        endedAt: graduationEndedAt,
                        nextTemplateId: regularTemplate.id,
                        nextStartedAt: graduationNextStartedAt
                    }
                }
            );

            assert.equal(gradRes.response.status, 200);
            const { completedAssignment, nextAssignment } = gradRes.body.data;
            assert.equal(completedAssignment.id, memberAAssignment.id);
            assert.equal(completedAssignment.status, "COMPLETED");
            assert.equal(completedAssignment.endedAt, graduationEndedAt);
            assert.equal(completedAssignment.days.length, 15);
            assert.equal(completedAssignment.days[0].dayTitle, "Day 1 - V2 Revised");

            assert.ok(nextAssignment);
            assert.equal(nextAssignment.assignmentType, "REGULAR_GOAL");
            assert.equal(nextAssignment.sourceTemplateId, regularTemplate.id);
            assert.equal(nextAssignment.versionNumber, 3);
            assert.equal(nextAssignment.status, "ACTIVE");
            assert.equal(nextAssignment.startedAt, graduationNextStartedAt);
            assert.equal(nextAssignment.days.length, 2);

            // Duplicate completion on already COMPLETED beginner assignment is rejected
            const dupComplete = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/complete-beginner`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: { endedAt: graduationEndedAt }
                }
            );
            assert.equal(dupComplete.response.status, 409);
            assert.equal(dupComplete.body.error.code, "INVALID_STATUS_TRANSITION");

            // Cannot run complete-beginner on a REGULAR_GOAL assignment
            const regularComplete = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${nextAssignment.id}/complete-beginner`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: { endedAt: "2027-01-15" }
                }
            );
            assert.equal(regularComplete.response.status, 400);
            assert.equal(regularComplete.body.error.code, "INVALID_ASSIGNMENT_TYPE");

            // Cannot edit a COMPLETED assignment
            const editCompleted = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberAAssignment.id}/days/1`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: { dayTitle: "Edit Completed" }
                }
            );
            assert.equal(editCompleted.response.status, 409);
            assert.equal(editCompleted.body.error.code, "ASSIGNMENT_NOT_ACTIVE");
        });

        await t.test("replaceActive supersedes prior active assignment and standalone completion allows subsequent regular plan assignment", async () => {
            const replaceRes = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberB.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: {
                        sourceTemplateId: beginnerTemplate.id,
                        planName: `MOD08 Member B Replaced ${suffix}`,
                        startedAt: "2026-12-07",
                        replaceActive: true
                    }
                }
            );
            assert.equal(replaceRes.response.status, 201);
            const replacedB = replaceRes.body.data.assignment;
            assert.equal(replacedB.versionNumber, 2);
            assert.equal(replacedB.status, "ACTIVE");

            // Confirm only ONE ACTIVE assignment remains and version 1 is SUPERSEDED
            const activeOnly = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberB.id}/workout-assignments?status=ACTIVE`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(activeOnly.response.status, 200);
            assert.equal(activeOnly.body.data.assignments.length, 1);
            assert.equal(activeOnly.body.data.assignments[0].id, replacedB.id);

            const supersededOnly = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberB.id}/workout-assignments?status=SUPERSEDED`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(supersededOnly.response.status, 200);
            assert.equal(supersededOnly.body.data.assignments.length, 1);
            assert.equal(supersededOnly.body.data.assignments[0].versionNumber, 1);
            assert.equal(supersededOnly.body.data.assignments[0].endedAt, "2026-12-07");

            const completeOnly = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${replacedB.id}/complete-beginner`,
                {
                    method: "POST",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: { endedAt: "2026-12-22" }
                }
            );
            assert.equal(completeOnly.response.status, 200);
            assert.equal(completeOnly.body.data.completedAssignment.status, "COMPLETED");
            assert.equal(completeOnly.body.data.nextAssignment, null);

            const assignRegular = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberB.id}/workout-assignments`,
                {
                    method: "POST",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: {
                        sourceTemplateId: regularTemplate.id,
                        assignmentType: "REGULAR_GOAL",
                        startedAt: "2026-12-23"
                    }
                }
            );
            assert.equal(assignRegular.response.status, 201);
            assert.equal(assignRegular.body.data.assignment.versionNumber, 3);
            assert.equal(assignRegular.body.data.assignment.assignmentType, "REGULAR_GOAL");
            assert.equal(assignRegular.body.data.assignment.status, "ACTIVE");
        });

        await t.test("Archived member assignments remain readable by Owner but restricted for Trainer by default", async () => {
            await db.orm.public.Member
                .whereUnique({ id: memberB.id })
                .updateFirst({
                    membershipStatus: "ARCHIVED",
                    archivedAt: new Date(),
                    deletionScheduledAt: new Date(Date.now() + 86400000),
                    deletionStatus: "PENDING"
                });

            const trainerRead = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberB.id}/workout-assignments`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(trainerRead.response.status, 403);
            assert.equal(trainerRead.body.error.code, "MEMBER_ARCHIVE_FORBIDDEN");

            const ownerRead = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberB.id}/workout-assignments`,
                { accessToken: owner.accessToken }
            );
            assert.equal(ownerRead.response.status, 200);
            assert.equal(ownerRead.body.data.assignments.length, 3);

            const trainerGetArchived = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberBAssignment.id}`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(trainerGetArchived.response.status, 403);
            assert.equal(trainerGetArchived.body.error.code, "MEMBER_ARCHIVE_FORBIDDEN");

            const ownerGetArchived = await apiRequest(
                baseUrl,
                `/api/v1/workout-assignments/${memberBAssignment.id}`,
                { accessToken: owner.accessToken }
            );
            assert.equal(ownerGetArchived.response.status, 200);
        });

    } finally {
        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();
    }
});
