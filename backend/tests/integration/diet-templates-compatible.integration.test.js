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
        email: `mod10-compat.${label}.${suffix}@example.com`,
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
                fullName: "Synthetic MOD10 Member",
                whatsappNumberE164: uniquePhoneNumber(),
                joiningDate: "2026-12-01",
                ageYears: 26,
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

function syntheticMeals() {
    return [
        { mealSlot: "DINNER", foodItems: "Synthetic dinner", sortOrder: 4 },
        { mealSlot: "BREAKFAST", foodItems: "Synthetic breakfast", sortOrder: 1 },
        { mealSlot: "EVENING_SNACKS", foodItems: "Synthetic snack", sortOrder: 3 },
        { mealSlot: "LUNCH", foodItems: "Synthetic lunch", sortOrder: 2 }
    ];
}

async function createDietTemplate(
    baseUrl,
    owner,
    ownerCookies,
    name,
    fitnessGoal,
    foodPreference
) {
    const { response, body } = await apiRequest(
        baseUrl,
        "/api/v1/diet-templates",
        {
            method: "POST",
            accessToken: owner.accessToken,
            cookieJar: ownerCookies,
            csrfToken: owner.csrfToken,
            json: {
                name,
                fitnessGoal,
                foodPreference,
                meals: syntheticMeals()
            }
        }
    );

    assert.equal(response.status, 201);
    return body.data.template;
}

test("MOD-10 Compatible Diet Template Lookup HTTP integration tests", async t => {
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
    let matchTemplate1;
    let matchTemplate2;
    let archivedMatchTemplate;
    let wrongGoalTemplate;
    let wrongPrefTemplate;
    let memberWithHealth;
    let memberConsentNoRecord;
    let memberRevokedAfterGrant;
    let memberNoConsent;
    let archivedMember;

    try {
        await t.test("Owner login succeeds", async () => {
            owner = await login(baseUrl, ownerEmail, ownerPassword, ownerCookies);
            assert.equal(owner.role, "OWNER");
        });

        await t.test("Setup: create trainers, templates, and members", async () => {
            trainerA = await createTrainer(baseUrl, owner, ownerCookies, "tA");
            trainerB = await createTrainer(baseUrl, owner, ownerCookies, "tB");

            // Ensure fail-closed defaults for scope tests
            const settingsRes = await apiRequest(
                baseUrl,
                "/api/v1/gym-settings",
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {
                        trainerMemberScope: "ASSIGNED_ONLY",
                        archivedMemberAccessScope: "OWNER_ONLY"
                    }
                }
            );
            assert.equal(settingsRes.response.status, 200);

            matchTemplate1 = await createDietTemplate(
                baseUrl,
                owner,
                ownerCookies,
                `MOD10 Match 1 ${suffix}`,
                "MUSCLE_GAIN",
                "VEG"
            );
            matchTemplate2 = await createDietTemplate(
                baseUrl,
                owner,
                ownerCookies,
                `MOD10 Match 2 ${suffix}`,
                "MUSCLE_GAIN",
                "VEG"
            );
            archivedMatchTemplate = await createDietTemplate(
                baseUrl,
                owner,
                ownerCookies,
                `MOD10 Archived Match ${suffix}`,
                "MUSCLE_GAIN",
                "VEG"
            );
            const archRes = await apiRequest(
                baseUrl,
                `/api/v1/diet-templates/${archivedMatchTemplate.id}/archive`,
                {
                    method: "PATCH",
                    accessToken: owner.accessToken,
                    cookieJar: ownerCookies,
                    csrfToken: owner.csrfToken,
                    json: {}
                }
            );
            assert.equal(archRes.response.status, 200);

            wrongGoalTemplate = await createDietTemplate(
                baseUrl,
                owner,
                ownerCookies,
                `MOD10 Wrong Goal ${suffix}`,
                "FAT_LOSS",
                "VEG"
            );
            wrongPrefTemplate = await createDietTemplate(
                baseUrl,
                owner,
                ownerCookies,
                `MOD10 Wrong Pref ${suffix}`,
                "MUSCLE_GAIN",
                "NON_VEG"
            );

            // Member 1: granted HEALTH_DATA consent + health record
            memberWithHealth = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD10 Health ${suffix}`,
                assignedTrainerId: trainerA.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG",
                consents: {
                    whatsappMessaging: true,
                    progressPhotos: false,
                    healthData: true
                },
                healthData: {
                    hasDiabetes: false,
                    hasBloodPressureIssue: true,
                    allergies: "Synthetic allergy",
                    dietaryRestrictions: "Synthetic dietary note",
                    healthRestrictions: "Synthetic restriction"
                }
            });

            // Member 2: granted HEALTH_DATA consent, NO health record row
            memberConsentNoRecord = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD10 Consent No Record ${suffix}`,
                assignedTrainerId: trainerA.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG",
                consents: {
                    whatsappMessaging: true,
                    progressPhotos: false,
                    healthData: true
                }
            });

            // Member 3: granted HEALTH_DATA consent + health record, then REVOKED via append-only row
            memberRevokedAfterGrant = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD10 Revoked ${suffix}`,
                assignedTrainerId: trainerA.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG",
                consents: {
                    whatsappMessaging: true,
                    progressPhotos: false,
                    healthData: true
                },
                healthData: {
                    hasDiabetes: true,
                    allergies: "MUST NEVER LEAK"
                }
            });

            await db.orm.public.MemberConsent.create({
                memberId: memberRevokedAfterGrant.id,
                consentType: "HEALTH_DATA",
                isGranted: false,
                consentSource: "TRAINER_RECORDED",
                recordedByUserId: owner.userId,
                grantedAt: null,
                revokedAt: new Date(Date.now() + 1000)
            });

            // Member 4: initial HEALTH_DATA consent = false (not granted)
            memberNoConsent = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD10 No Consent ${suffix}`,
                assignedTrainerId: trainerA.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG",
                consents: {
                    whatsappMessaging: true,
                    progressPhotos: false,
                    healthData: false
                }
            });

            // Member 5: archived member assigned to trainerA
            archivedMember = await registerMember(baseUrl, owner, ownerCookies, {
                fullName: `MOD10 Archived ${suffix}`,
                assignedTrainerId: trainerA.profileId,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG"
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

        await t.test("Auth, invalid UUID, invalid query, and missing member checks", async () => {
            const unauth = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible`
            );
            assert.equal(unauth.response.status, 401);
            assert.equal(unauth.body.error.code, "AUTH_REQUIRED");

            const badId = await apiRequest(
                baseUrl,
                "/api/v1/members/not-a-uuid/diet-templates/compatible",
                { accessToken: owner.accessToken }
            );
            assert.equal(badId.response.status, 400);
            assert.equal(badId.body.error.code, "VALIDATION_ERROR");

            const badQuery = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible?limit=500`,
                { accessToken: owner.accessToken }
            );
            assert.equal(badQuery.response.status, 400);

            const missing = await apiRequest(
                baseUrl,
                "/api/v1/members/00000000-0000-4000-8000-000000000001/diet-templates/compatible",
                { accessToken: owner.accessToken }
            );
            assert.equal(missing.response.status, 404);
            assert.equal(missing.body.error.code, "MEMBER_NOT_FOUND");
        });

        await t.test("Owner and Trainer scoping plus archived member restrictions are enforced", async () => {
            const ownerRes = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible`,
                { accessToken: owner.accessToken }
            );
            assert.equal(ownerRes.response.status, 200);

            const assignedRes = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(assignedRes.response.status, 200);

            const unassignedRes = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible`,
                { accessToken: trainerB.accessToken }
            );
            assert.equal(unassignedRes.response.status, 403);
            assert.equal(unassignedRes.body.error.code, "MEMBER_ACCESS_FORBIDDEN");

            const trainerArchived = await apiRequest(
                baseUrl,
                `/api/v1/members/${archivedMember.id}/diet-templates/compatible`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(trainerArchived.response.status, 403);
            assert.equal(trainerArchived.body.error.code, "MEMBER_ARCHIVE_FORBIDDEN");

            const ownerArchived = await apiRequest(
                baseUrl,
                `/api/v1/members/${archivedMember.id}/diet-templates/compatible`,
                { accessToken: owner.accessToken }
            );
            assert.equal(ownerArchived.response.status, 200);
        });

        await t.test("Returns only active matching templates with ordered meals and pagination", async () => {
            const res = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible?limit=100&offset=0`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(res.response.status, 200);
            const data = res.body.data;

            assert.equal(data.profileIncomplete, false);
            assert.deepEqual(data.member, {
                id: memberWithHealth.id,
                activeFitnessGoal: "MUSCLE_GAIN",
                foodPreference: "VEG",
                membershipStatus: "ACTIVE"
            });

            const ids = data.templates.map(item => item.id);
            assert.ok(ids.includes(matchTemplate1.id));
            assert.ok(ids.includes(matchTemplate2.id));
            assert.equal(ids.includes(archivedMatchTemplate.id), false);
            assert.equal(ids.includes(wrongGoalTemplate.id), false);
            assert.equal(ids.includes(wrongPrefTemplate.id), false);

            for (const tpl of data.templates) {
                assert.equal(tpl.isActive, true);
                assert.equal(tpl.fitnessGoal, "MUSCLE_GAIN");
                assert.equal(tpl.foodPreference, "VEG");
                assert.deepEqual(
                    tpl.meals.map(m => m.sortOrder),
                    [...tpl.meals].map(m => m.sortOrder).sort((a, b) => a - b)
                );
            }

            // Verify pagination limit & hasMore
            const page1 = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible?limit=1&offset=0`,
                { accessToken: trainerA.accessToken }
            );
            assert.equal(page1.response.status, 200);
            assert.equal(page1.body.data.templates.length, 1);
            assert.equal(page1.body.data.pagination.limit, 1);
            assert.equal(page1.body.data.pagination.offset, 0);
            assert.equal(page1.body.data.pagination.hasMore, true);
        });

        await t.test("Consent semantics: granted+record, granted+no-record, revoked-after-grant, and ungranted", async () => {
            // 1. Granted + record -> AVAILABLE with explicit allowlist only
            const avail = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible`,
                { accessToken: owner.accessToken }
            );
            assert.equal(avail.response.status, 200);
            assert.deepEqual(avail.body.data.healthContext, {
                status: "AVAILABLE",
                hasConsent: true,
                consentStatus: "GRANTED",
                record: {
                    hasDiabetes: false,
                    hasBloodPressureIssue: true,
                    allergies: "Synthetic allergy",
                    dietaryRestrictions: "Synthetic dietary note",
                    healthRestrictions: "Synthetic restriction",
                    otherHealthConditions: null,
                    trainerObservations: null
                }
            });

            // 2. Granted + no health record -> NOT_RECORDED
            const noRecord = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberConsentNoRecord.id}/diet-templates/compatible`,
                { accessToken: owner.accessToken }
            );
            assert.equal(noRecord.response.status, 200);
            assert.deepEqual(noRecord.body.data.healthContext, {
                status: "NOT_RECORDED",
                hasConsent: true,
                consentStatus: "GRANTED",
                record: null
            });

            // 3. Revoked AFTER an earlier grant -> CONSENT_REQUIRED / REVOKED / record: null
            const revoked = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberRevokedAfterGrant.id}/diet-templates/compatible`,
                { accessToken: owner.accessToken }
            );
            assert.equal(revoked.response.status, 200);
            assert.deepEqual(revoked.body.data.healthContext, {
                status: "CONSENT_REQUIRED",
                hasConsent: false,
                consentStatus: "REVOKED",
                record: null
            });
            assert.equal(
                JSON.stringify(revoked.body).includes("MUST NEVER LEAK"),
                false
            );

            // 4. Ungranted initial consent row -> CONSENT_REQUIRED / REVOKED / record: null
            const ungranted = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberNoConsent.id}/diet-templates/compatible`,
                { accessToken: owner.accessToken }
            );
            assert.equal(ungranted.response.status, 200);
            assert.deepEqual(ungranted.body.data.healthContext, {
                status: "CONSENT_REQUIRED",
                hasConsent: false,
                consentStatus: "REVOKED",
                record: null
            });
        });

        await t.test("Read-only lookup does not mutate templates, member, consent, or health record", async () => {
            const sortById = rows => [...rows].sort((a, b) => a.id.localeCompare(b.id));
            const normalize = value =>
                JSON.parse(
                    JSON.stringify(value, (_, v) =>
                        v instanceof Date ? v.toISOString() : v
                    )
                );

            const snapshot = async () => {
                const member = await db.orm.public.Member
                    .whereUnique({ id: memberWithHealth.id })
                    .first();

                const consents = await db.orm.public.MemberConsent
                    .where({ memberId: memberWithHealth.id })
                    .all();

                const healthRecord = await db.orm.public.MemberHealthRecord
                    .whereUnique({ memberId: memberWithHealth.id })
                    .first();

                const template = await db.orm.public.DietTemplate
                    .whereUnique({ id: matchTemplate1.id })
                    .first();

                const meals = await db.orm.public.DietTemplateMeal
                    .where({ dietTemplateId: matchTemplate1.id })
                    .all();

                return {
                    member: normalize(member),
                    consents: normalize(sortById(consents)),
                    healthRecord: normalize(healthRecord),
                    template: normalize(template),
                    meals: normalize(sortById(meals))
                };
            };

            const before = await snapshot();

            const response = await apiRequest(
                baseUrl,
                `/api/v1/members/${memberWithHealth.id}/diet-templates/compatible`,
                { accessToken: owner.accessToken }
            );
            assert.equal(response.response.status, 200);

            const after = await snapshot();

            assert.deepEqual(after.member, before.member);
            assert.deepEqual(after.consents, before.consents);
            assert.deepEqual(after.healthRecord, before.healthRecord);
            assert.deepEqual(after.template, before.template);
            assert.deepEqual(after.meals, before.meals);
        });

    } finally {
        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();
    }
});
