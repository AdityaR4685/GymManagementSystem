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
const { updateDietAssignment } = await import(
    "../../src/modules/diet-assignments/diet-assignments.service.js"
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
        email: `mod11-diet.${label}.${suffix}@example.com`,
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
    return {
        accessToken: body.data.accessToken,
        csrfToken: body.data.csrfToken,
        userId: body.data.user.id,
        role: body.data.user.role
    };
}

async function createTrainer(baseUrl, owner, ownerCookies, label) {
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
                canManageTemplates: true
            }
        }
    );

    assert.equal(response.status, 201);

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

async function registerMember(baseUrl, owner, ownerCookies, overrides = {}) {
    const { response, body } = await apiRequest(
        baseUrl,
        "/api/v1/members",
        {
            method: "POST",
            accessToken: owner.accessToken,
            cookieJar: ownerCookies,
            csrfToken: owner.csrfToken,
            json: {
                fullName: "Synthetic MOD11 Member",
                whatsappNumberE164: uniquePhoneNumber(),
                joiningDate: "2026-12-01",
                ageYears: 27,
                activeFitnessGoal: "MUSCLE_GAIN",
                fitnessLevel: "BEGINNER",
                foodPreference: "VEG",
                consents: {
                    whatsappMessaging: true,
                    progressPhotos: false,
                    healthData: false
                },
                ...overrides
            }
        }
    );

    assert.equal(response.status, 201);
    return body.data.member;
}

function syntheticMeals(prefix = "Template") {
    return [
        {
            mealSlot: "BREAKFAST",
            foodItems: `${prefix} breakfast placeholder`,
            nutritionInfo: { placeholderKey: `${prefix.toLowerCase()}-b` },
            notes: `${prefix} breakfast note`,
            sortOrder: 1
        },
        {
            mealSlot: "LUNCH",
            foodItems: `${prefix} lunch placeholder`,
            nutritionInfo: null,
            sortOrder: 2
        },
        {
            mealSlot: "EVENING_SNACKS",
            foodItems: `${prefix} snack placeholder`,
            sortOrder: 3
        },
        {
            mealSlot: "DINNER",
            foodItems: `${prefix} dinner placeholder`,
            sortOrder: 4
        },
        {
            mealSlot: "PRE_WORKOUT",
            foodItems: `${prefix} pre-workout placeholder`,
            sortOrder: 5
        }
    ];
}

test("MOD-11 Member Diet Assignment HTTP integration tests", async t => {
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
    const suffix = randomBytes(6).toString("hex");

    let owner;
    let trainerA;
    let trainerB;
    let vegTemplate;
    let nonVegTemplate;
    let archivedTemplate;
    let memberA;
    let memberB;
    let memberRevoked;
    let memberNoHealth;
    let inactiveMember;
    let archivedMember;
    let memberAAssignment;
    let memberBAssignment;

    try {
        await t.test("Owner login and fixture setup", async () => {
            owner = await login(baseUrl, ownerEmail, ownerPassword, ownerCookies);
            trainerA = await createTrainer(baseUrl, owner, ownerCookies, "da-a");
            trainerB = await createTrainer(baseUrl, owner, ownerCookies, "da-b");

            const settings = await apiRequest(baseUrl, "/api/v1/gym-settings", {
                method: "PATCH",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    trainerMemberScope: "ASSIGNED_ONLY",
                    archivedMemberAccessScope: "OWNER_ONLY"
                }
            });
            assert.equal(settings.response.status, 200);

            const vegRes = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `MOD11 Veg Master ${suffix}`,
                    fitnessGoal: "MUSCLE_GAIN",
                    foodPreference: "VEG",
                    meals: syntheticMeals("MasterVeg")
                }
            });
            assert.equal(vegRes.response.status, 201);
            vegTemplate = vegRes.body.data.template;

            const nonVegRes = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `MOD11 NonVeg Master ${suffix}`,
                    fitnessGoal: "MUSCLE_GAIN",
                    foodPreference: "NON_VEG",
                    meals: syntheticMeals("MasterNonVeg")
                }
            });
            assert.equal(nonVegRes.response.status, 201);
            nonVegTemplate = nonVegRes.body.data.template;

            const archRes = await apiRequest(baseUrl, "/api/v1/diet-templates", {
                method: "POST",
                accessToken: owner.accessToken,
                cookieJar: ownerCookies,
                csrfToken: owner.csrfToken,
                json: {
                    name: `MOD11 Archived Master ${suffix}`,
                    fitnessGoal: "MUSCLE_GAIN",
                    foodPreference: "VEG",
                    meals: syntheticMeals("Archived")
                }
            });
            assert.equal(archRes.response.status, 201);
            archivedTemplate = archRes.body.data.template;

            const archPatch = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${archivedTemplate.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {}
                }
            );
            assert.equal(archPatch.response.status, 200);

            memberA = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD11 Member A ${suffix}`,
                assignedTrainerId: trainerA.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG",
                consents: {
                    whatsappMessaging: true,
                    progressPhotos: false,
                    healthData: true
                },
                healthData: {
                    allergies: "Synthetic peanut note",
                    dietaryRestrictions: "Synthetic dietary restriction"
                }
            });

            memberB = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD11 Member B ${suffix}`,
                assignedTrainerId: trainerB.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG"
            });

            memberRevoked = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD11 Revoked ${suffix}`,
                assignedTrainerId: trainerA.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG",
                consents: {
                    whatsappMessaging: true,
                    progressPhotos: false,
                    healthData: true
                },
                healthData: {
                    allergies: "NEVER_LEAK_REVOKED"
                }
            });

            await db.orm.public.MemberConsent.create({
                memberId: memberRevoked.id,
                consentType: "HEALTH_DATA",
                isGranted: false,
                consentSource: "TRAINER_RECORDED",
                recordedByUserId: owner.userId,
                grantedAt: null,
                revokedAt: new Date(Date.now() + 1000)
            });

            memberNoHealth = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD11 No Health ${suffix}`,
                assignedTrainerId: trainerA.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG"
            });

            inactiveMember = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD11 Inactive ${suffix}`,
                assignedTrainerId: trainerA.profileId
            });
            await db.orm.public.Member
                .whereUnique({ id: inactiveMember.id })
                .updateFirst({ membershipStatus: "INACTIVE" });

            archivedMember = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD11 Archived ${suffix}`,
                assignedTrainerId: trainerA.profileId
            });
            await db.orm.public.Member
                .whereUnique({ id: archivedMember.id })
                .updateFirst({
                    membershipStatus: "ARCHIVED",
                    archivedAt: new Date(),
                    deletionScheduledAt: new Date(Date.now() + 86400000),
                    deletionStatus: "PENDING"
                });
        });

        await t.test("Authentication, CSRF, Origin, and authorization protections", async () => {
            const unauth = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`
            );
            assert.equal(unauth.response.status, 401);

            const badOrigin = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                {
                    method: "POST",
                    origin: "https://evil.example.com",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );
            assert.equal(badOrigin.response.status, 403);

            const missingCsrf = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );
            assert.equal(missingCsrf.response.status, 403);

            const unassigned = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );
            assert.equal(unassigned.response.status, 403);
            assert.equal(unassigned.body.error.code, "MEMBER_ACCESS_FORBIDDEN");
        });

        await t.test("Validation rejects invalid inputs, protected fields, archived templates, and inactive/archived members", async () => {
            const badMemberId = await apiRequest(
                baseUrl,
                "/api/v1/members/bad-uuid/diet-assignments",
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );
            assert.equal(badMemberId.response.status, 400);

            const injected = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10",
                        assignedByUserId: trainerB.userId
                    }
                }
            );
            assert.equal(injected.response.status, 400);

            const archTpl = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: archivedTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );
            assert.equal(archTpl.response.status, 404);
            assert.equal(archTpl.body.error.code, "DIET_TEMPLATE_NOT_FOUND");

            const inactiveRes = await apiRequest(
                baseUrl,
                `/api/v1/members/${inactiveMember.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );
            assert.equal(inactiveRes.response.status, 409);
            assert.equal(inactiveRes.body.error.code, "MEMBER_NOT_ACTIVE");

            const archivedAssign = await apiRequest(
                baseUrl,
                `/api/v1/members/${archivedMember.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );
            assert.equal(archivedAssign.response.status, 409);
            assert.equal(archivedAssign.body.error.code, "MEMBER_NOT_ACTIVE");

            const trainerReadArchived = await apiRequest(
                baseUrl,
                `/api/v1/members/${archivedMember.id}/diet-assignments`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(trainerReadArchived.response.status, 403);
            assert.equal(trainerReadArchived.body.error.code, "MEMBER_ARCHIVE_FORBIDDEN");
        });

        await t.test("Scenario A: Template cloning creates independent assignment and surfaces health warnings with consent", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );

            assert.equal(response.status, 201);
            const data = body.data;
            memberAAssignment = data.assignment;

            assert.equal(memberAAssignment.memberId, memberA.id);
            assert.equal(memberAAssignment.sourceTemplateId, vegTemplate.id);
            assert.equal(memberAAssignment.assignedByUserId, trainerA.userId);
            assert.equal(memberAAssignment.fitnessGoal, "MUSCLE_GAIN");
            assert.equal(memberAAssignment.foodPreference, "VEG");
            assert.equal(memberAAssignment.versionNumber, 1);
            assert.equal(memberAAssignment.status, "ACTIVE");
            assert.equal(memberAAssignment.meals.length, 5);
            assert.deepEqual(
                memberAAssignment.meals.map(m => m.sortOrder),
                [1, 2, 3, 4, 5]
            );
            assert.equal(data.healthContext.status, "AVAILABLE");
            assert.equal(data.healthContext.record.allergies, "Synthetic peanut note");
            assert.ok(data.warnings.some(w => w.code === "ALLERGY_RECORDED"));
            assert.ok(data.warnings.some(w => w.code === "DIETARY_RESTRICTION_RECORDED"));
        });

        await t.test("Assigning same template to Member B stays isolated; PUT alias does not exist", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberB.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: trainerB.accessToken,
                    cookieJar: trainerB.cookies,
                    csrfToken: trainerB.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-10"
                    }
                }
            );
            assert.equal(response.status, 201);
            memberBAssignment = body.data.assignment;

            const putRes = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${memberAAssignment.id}`,
                {
                    method: "PUT",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: { planName: "No PUT" }
                }
            );
            assert.equal(putRes.response.status, 404);
        });

        await t.test("Active assignment conflict, DB partial unique index, and replacement versioning", async () => {
            const dup = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        startedAt: "2026-12-11"
                    }
                }
            );
            assert.equal(dup.response.status, 409);
            assert.equal(dup.body.error.code, "ACTIVE_ASSIGNMENT_EXISTS");

            // Direct DB check that partial unique index blocks a second ACTIVE row
            await assert.rejects(
                db.orm.public.MemberDietAssignment.create({
                    memberId: memberA.id,
                    sourceTemplateId: vegTemplate.id,
                    planName: "Illegal Second Active",
                    fitnessGoal: "MUSCLE_GAIN",
                    foodPreference: "VEG",
                    versionNumber: 99,
                    status: "ACTIVE",
                    startedAt: "2026-12-11",
                    assignedByUserId: owner.userId
                })
            );

            // Scenario B: template-based customisation with replaceActive: true
            const customRes = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        sourceTemplateId: vegTemplate.id,
                        planName: `MOD11 Member A V2 ${suffix}`,
                        startedAt: "2026-12-12",
                        replaceActive: true,
                        allergyOverrideNote: "Trainer reviewed note",
                        meals: syntheticMeals("CustomV2")
                    }
                }
            );
            assert.equal(customRes.response.status, 201);
            const v2 = customRes.body.data.assignment;
            assert.equal(v2.versionNumber, 2);
            assert.equal(v2.status, "ACTIVE");
            assert.equal(v2.sourceTemplateId, vegTemplate.id);
            assert.equal(v2.meals[0].foodItems, "CustomV2 breakfast placeholder");

            // Verify history returns all versions in versionNumber DESC order
            const hist = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(hist.response.status, 200);
            assert.equal(hist.body.data.assignments.length, 2);
            assert.deepEqual(
                hist.body.data.assignments.map(a => [a.versionNumber, a.status]),
                [[2, "ACTIVE"], [1, "SUPERSEDED"]]
            );
            assert.equal(hist.body.data.assignments[1].endedAt, "2026-12-12");

            // Editing historical v1 must return 409 ASSIGNMENT_NOT_ACTIVE
            const editOld = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${memberAAssignment.id}`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: { planName: "Cannot Edit Superseded" }
                }
            );
            assert.equal(editOld.response.status, 409);
            assert.equal(editOld.body.error.code, "ASSIGNMENT_NOT_ACTIVE");

            memberAAssignment = v2;
        });

        await t.test("PATCH always creates a new version, preserves prior meals verbatim, supports metadata-only edits, rolls back atomically, and enforces master/cross-member isolation", async () => {
            const masterBefore = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${vegTemplate.id}`,
                { accessToken: owner.accessToken }
            );

            // createNewVersion switch is rejected by strict schema
            const rejectSwitch = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${memberAAssignment.id}`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        planName: "Disallowed Switch",
                        createNewVersion: false
                    }
                }
            );
            assert.equal(rejectSwitch.response.status, 400);

            const v2BeforeId = memberAAssignment.id;
            const v2BeforeVersion = memberAAssignment.versionNumber;

            // 1) PATCH with replacement meals -> creates v3, preserves v2 unchanged
            const patchRes = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${v2BeforeId}`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        planName: `MOD11 Member A Patched ${suffix}`,
                        meals: syntheticMeals("PatchedA")
                    }
                }
            );
            assert.equal(patchRes.response.status, 200);
            const v3 = patchRes.body.data.assignment;
            assert.notEqual(v3.id, v2BeforeId);
            assert.equal(v3.versionNumber, v2BeforeVersion + 1);
            assert.equal(v3.status, "ACTIVE");
            assert.equal(v3.sourceTemplateId, vegTemplate.id);
            assert.equal(v3.assignedByUserId, trainerA.userId);
            assert.equal(v3.meals[0].foodItems, "PatchedA breakfast placeholder");
            assert.ok(patchRes.body.data.warnings.some(w => w.code === "ALLERGY_RECORDED"));

            // Prior v2 must be SUPERSEDED with endedAt === v3.startedAt and meals untouched
            const v2After = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${v2BeforeId}`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(v2After.response.status, 200);
            assert.equal(v2After.body.data.assignment.status, "SUPERSEDED");
            assert.equal(v2After.body.data.assignment.endedAt, v3.startedAt);
            assert.equal(
                v2After.body.data.assignment.meals[0].foodItems,
                "CustomV2 breakfast placeholder"
            );
            assert.ok(v2After.body.data.warnings.some(w => w.code === "ALLERGY_RECORDED"));

            // 2) PATCH with metadata-only changes -> creates v4 and copies all previous meals verbatim
            const metaPatchRes = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${v3.id}`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        planName: `MOD11 Member A MetaV4 ${suffix}`
                    }
                }
            );
            assert.equal(metaPatchRes.response.status, 200);
            const v4 = metaPatchRes.body.data.assignment;
            assert.equal(v4.versionNumber, v3.versionNumber + 1);
            assert.equal(v4.status, "ACTIVE");
            assert.equal(v4.meals.length, v3.meals.length);
            assert.deepEqual(
                v4.meals.map(m => [m.mealSlot, m.foodItems, m.sortOrder]),
                v3.meals.map(m => [m.mealSlot, m.foodItems, m.sortOrder])
            );

            // Force DB CHECK failure during meal replacement -> must roll back superseding v4 AND creating v5
            await assert.rejects(
                updateDietAssignment(
                    v4.id,
                    {
                        planName: "Should Roll Back",
                        meals: [
                            {
                                mealSlot: "INVALID_DB_SLOT",
                                isOptional: false,
                                foodItems: "Bad item",
                                nutritionInfo: null,
                                notes: null,
                                sortOrder: 1
                            }
                        ]
                    },
                    { userId: trainerA.userId, role: trainerA.role }
                )
            );

            const afterRollback = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${v4.id}`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(afterRollback.response.status, 200);
            assert.equal(afterRollback.body.data.assignment.status, "ACTIVE");
            assert.equal(afterRollback.body.data.assignment.endedAt, null);
            assert.equal(
                afterRollback.body.data.assignment.planName,
                `MOD11 Member A MetaV4 ${suffix}`
            );
            assert.equal(
                afterRollback.body.data.assignment.meals[0].foodItems,
                "PatchedA breakfast placeholder"
            );

            // Concurrent PATCH version creation on v4: exactly 1 succeeds (200), 1 conflicts (409)
            const [cp1, cp2] = await Promise.all([
                apiRequest(
                    baseUrl,
                    `/api/v1/diet-assignments/${v4.id}`,
                    {
                        method: "PATCH",
                        accessToken: trainerA.accessToken,
                        cookieJar: trainerA.cookies,
                        csrfToken: trainerA.csrfToken,
                        json: { planName: `Concurrent V5 A ${suffix}` }
                    }
                ),
                apiRequest(
                    baseUrl,
                    `/api/v1/diet-assignments/${v4.id}`,
                    {
                        method: "PATCH",
                        accessToken: trainerA.accessToken,
                        cookieJar: trainerA.cookies,
                        csrfToken: trainerA.csrfToken,
                        json: { planName: `Concurrent V5 B ${suffix}` }
                    }
                )
            ]);
            assert.deepEqual(
                [cp1.response.status, cp2.response.status].sort(),
                [200, 409]
            );

            const activeAfterConcurrent = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberA.id}/diet-assignments?status=ACTIVE`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(activeAfterConcurrent.response.status, 200);
            assert.equal(activeAfterConcurrent.body.data.assignments.length, 1);
            assert.ok(
                activeAfterConcurrent.body.data.warnings.some(
                    w => w.code === "ALLERGY_RECORDED"
                )
            );

            // Master template completely unchanged
            const masterAfter = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${vegTemplate.id}`,
                { accessToken: owner.accessToken }
            );
            assert.deepEqual(
                masterAfter.body.data.template,
                masterBefore.body.data.template
            );

            // Member B completely unchanged
            const memberBGet = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${memberBAssignment.id}`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(
                memberBGet.body.data.assignment.meals[0].foodItems,
                "MasterVeg breakfast placeholder"
            );

            memberAAssignment = activeAfterConcurrent.body.data.assignments[0];
        });

        await t.test("Scenario C: Pure custom diet (sourceTemplateId: null), concurrent assignment protection, and consent non-disclosure", async () => {
            // Pure custom diet on memberNoHealth
            const custom = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberNoHealth.id}/diet-assignments`,
                {
                    method: "POST",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: {
                        sourceTemplateId: null,
                        planName: `MOD11 Pure Custom ${suffix}`,
                        startedAt: "2026-12-10",
                        meals: syntheticMeals("PureCustom")
                    }
                }
            );
            assert.equal(custom.response.status, 201);
            assert.equal(custom.body.data.assignment.sourceTemplateId, null);
            assert.equal(custom.body.data.healthContext.hasConsent, false);
            assert.equal(custom.body.data.healthContext.record, null);

            // Concurrent assignment requests on memberRevoked: exactly 1 succeeds (201), 1 conflicts (409)
            const [r1, r2] = await Promise.all([
                apiRequest(
                    baseUrl,
                    `/api/v1/members/${memberRevoked.id}/diet-assignments`,
                    {
                        method: "POST",
                        accessToken: trainerA.accessToken,
                        cookieJar: trainerA.cookies,
                        csrfToken: trainerA.csrfToken,
                        json: {
                            sourceTemplateId: nonVegTemplate.id,
                            startedAt: "2026-12-10"
                        }
                    }
                ),
                apiRequest(
                    baseUrl,
                    `/api/v1/members/${memberRevoked.id}/diet-assignments`,
                    {
                        method: "POST",
                        accessToken: trainerA.accessToken,
                        cookieJar: trainerA.cookies,
                        csrfToken: trainerA.csrfToken,
                        json: {
                            sourceTemplateId: nonVegTemplate.id,
                            startedAt: "2026-12-10"
                        }
                    }
                )
            ]);

            const statuses = [r1.response.status, r2.response.status].sort();
            assert.deepEqual(statuses, [201, 409]);

            const winner = r1.response.status === 201 ? r1.body : r2.body;
            assert.equal(winner.data.healthContext.status, "CONSENT_REQUIRED");
            assert.equal(winner.data.healthContext.consentStatus, "REVOKED");
            assert.equal(winner.data.healthContext.record, null);
            assert.equal(
                JSON.stringify(winner).includes("NEVER_LEAK_REVOKED"),
                false
            );
            assert.ok(
                winner.data.warnings.some(w => w.code === "FOOD_PREFERENCE_MISMATCH")
            );
            // Verify revoked member never receives health warnings either
            assert.equal(
                winner.data.warnings.some(w => w.code !== "FOOD_PREFERENCE_MISMATCH"),
                false
            );

            // Assignment stored the member's snapshot preference (VEG), so GET does NOT report
            // mismatch from the master template's NON_VEG preference.
            const revokedGet = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${winner.data.assignment.id}`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(revokedGet.response.status, 200);
            assert.equal(revokedGet.body.data.healthContext.record, null);
            assert.deepEqual(revokedGet.body.data.warnings, []);

            // Editing master template's foodPreference must NOT retrospectively alter warnings
            const flipMasterRes = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${nonVegTemplate.id}`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: { foodPreference: "VEG" }
                }
            );
            assert.equal(flipMasterRes.response.status, 200);

            // Change member preference VEG -> NON_VEG:
            // - Existing v1 (stored VEG) now mismatches member (NON_VEG) on GET and PATCH.
            // - New v2 created by PATCH snapshots NON_VEG (matching member).
            await db.orm.public.Member
                .whereUnique({ id: memberRevoked.id })
                .updateFirst({ foodPreference: "NON_VEG" });

            const getAfterMemberChange = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${winner.data.assignment.id}`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(getAfterMemberChange.response.status, 200);
            assert.deepEqual(
                getAfterMemberChange.body.data.warnings.map(w => w.code),
                ["FOOD_PREFERENCE_MISMATCH"]
            );

            const patchAfterMemberChange = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${winner.data.assignment.id}`,
                {
                    method: "PATCH",
                    accessToken: trainerA.accessToken,
                    cookieJar: trainerA.cookies,
                    csrfToken: trainerA.csrfToken,
                    json: { planName: `MOD11 Pref Changed V2 ${suffix}` }
                }
            );
            assert.equal(patchAfterMemberChange.response.status, 200);
            assert.deepEqual(patchAfterMemberChange.body.data.warnings, []);
            assert.equal(patchAfterMemberChange.body.data.assignment.foodPreference, "NON_VEG");

            const getV2 = await apiRequest(
                baseUrl,
                `/api/v1/diet-assignments/${patchAfterMemberChange.body.data.assignment.id}`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(getV2.response.status, 200);
            assert.deepEqual(getV2.body.data.warnings, []);

            // History shows v2 (NON_VEG) has no mismatch, while v1 (VEG) has FOOD_PREFERENCE_MISMATCH
            const revokedHist = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberRevoked.id}/diet-assignments`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(revokedHist.response.status, 200);
            assert.equal(revokedHist.body.data.healthContext.record, null);
            assert.deepEqual(revokedHist.body.data.warnings, []);
            assert.equal(revokedHist.body.data.assignments.length, 2);
            assert.deepEqual(revokedHist.body.data.assignments[0].warnings, []);
            assert.deepEqual(
                revokedHist.body.data.assignments[1].warnings.map(w => w.code),
                ["FOOD_PREFERENCE_MISMATCH"]
            );
        });

    } finally {
        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();
    }
});
