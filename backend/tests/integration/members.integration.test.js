import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import dotenv from "dotenv";

// Load the isolated test configuration before importing the application.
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
    throw new Error(
        "Unsafe test database configuration. Refusing to run."
    );
}

const ownerEmail = process.env.TEST_OWNER_EMAIL;
const ownerPassword = process.env.TEST_OWNER_PASSWORD;
const frontendOrigin = process.env.FRONTEND_ORIGIN;

if (!ownerEmail || !ownerPassword || !frontendOrigin) {
    throw new Error("Test Owner configuration is incomplete.");
}

// Import only after validating the dedicated test environment.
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

function uniquePhoneNumber() {
    // A syntactically valid, synthetic E.164 number; no messages are sent.
    const digits = [...randomBytes(7)]
        .map(byte => String(byte % 10))
        .join("");

    return `+1555${digits}`;
}

function memberPayload(overrides = {}) {
    const joiningDate = new Date().toISOString().slice(0, 10);

    return {
        fullName: "Synthetic Integration Member",
        whatsappNumberE164: uniquePhoneNumber(),
        joiningDate,
        ageYears: 25,
        heightCm: "175.50",
        initialWeightKg: "78.25",
        activeFitnessGoal: "MUSCLE_GAIN",
        fitnessLevel: "BEGINNER",
        foodPreference: "VEG",
        consents: {
            whatsappMessaging: true,
            progressPhotos: false,
            healthData: true,
            preferredSendTime: "07:30"
        },
        healthData: {
            hasDiabetes: false,
            hasBloodPressureIssue: true,
            allergies: "Synthetic test allergy entry",
            dietaryRestrictions: "Synthetic test dietary note"
        },
        ...overrides
    };
}

async function patchSharedWhatsappSetting(
    baseUrl,
    ownerToken,
    ownerCookies,
    ownerCsrf,
    allowSharedWhatsappNumbers
) {
    return apiRequest(baseUrl, "/api/v1/gym-settings", {
        method: "PATCH",
        accessToken: ownerToken,
        cookieJar: ownerCookies,
        csrfToken: ownerCsrf,
        json: { allowSharedWhatsappNumbers }
    });
}

test("Member Management HTTP integration tests", async t => {
    // This flag starts true deliberately: if setup or a test fails while the
    // setting is enabled, the finally block still attempts to restore false.
    let sharedPolicyMayBeEnabled = true;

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
    let ownerUserId;
    let trainerToken;
    let trainerCsrf;
    let trainerProfileId;
    let trainerUserId;
    let primaryMember;
    let concurrentMember;

    const trainerEmail =
        `member.integration.${randomBytes(8).toString("hex")}@example.com`;
    const trainerPassword =
        `${randomBytes(24).toString("base64url")}Aa1!`;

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
            assert.equal(body.success, true);
            assert.equal(body.data.user.role, "OWNER");

            ownerToken = body.data.accessToken;
            ownerCsrf = body.data.csrfToken;
            ownerUserId = body.data.user.id;

            assert.ok(ownerToken);
            assert.ok(ownerCsrf);
            assert.ok(ownerUserId);
            assert.ok(ownerCookies.has(REFRESH_COOKIE));
            assert.ok(ownerCookies.has(CSRF_COOKIE));
            assert.equal(ownerCookies.get(CSRF_COOKIE), ownerCsrf);
        });

        await t.test("Owner can set shared WhatsApp numbers to disabled", async () => {
            const { response, body } = await patchSharedWhatsappSetting(
                baseUrl,
                ownerToken,
                ownerCookies,
                ownerCsrf,
                false
            );

            assert.equal(response.status, 200);
            assert.equal(body.data.settings.allowSharedWhatsappNumbers, false);
            sharedPolicyMayBeEnabled = false;

            const readBack = await apiRequest(
                baseUrl,
                "/api/v1/gym-settings",
                { accessToken: ownerToken }
            );

            assert.equal(readBack.response.status, 200);
            assert.equal(
                readBack.body.data.settings.allowSharedWhatsappNumbers,
                false
            );
        });

        await t.test("Owner can register a Member and receives the generated identity", async () => {
            const payload = memberPayload();

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/members",
                {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: payload
                }
            );

            assert.equal(response.status, 201);
            assert.equal(body.success, true);

            primaryMember = body.data.member;

            assert.ok(primaryMember.id);
            assert.match(primaryMember.memberCode, /^GYM-\d{4}-[A-F0-9]{16}$/);
            assert.equal(primaryMember.fullName, payload.fullName);
            assert.equal(
                primaryMember.whatsappNumberE164,
                payload.whatsappNumberE164
            );
            assert.equal(primaryMember.ageYears, 25);
            assert.equal(Number(primaryMember.heightCm), 175.5);
            assert.equal(Number(primaryMember.initialWeightKg), 78.25);
            assert.equal(primaryMember.membershipStatus, "ACTIVE");
            assert.equal(primaryMember.assignedTrainerId, null);
            assert.deepEqual(primaryMember.consents, {
                ...payload.consents,
                preferredSendTime: "07:30:00"
            });
            assert.equal(Object.hasOwn(primaryMember, "healthData"), false);
        });

        await t.test("Registration persists the Member and initial fitness goal", async () => {
            const persistedMember = await db.orm.public.Member
                .whereUnique({ id: primaryMember.id })
                .first();

            assert.ok(persistedMember);
            assert.equal(persistedMember.memberCode, primaryMember.memberCode);
            assert.equal(persistedMember.createdByUserId, ownerUserId);
            assert.equal(persistedMember.assignedTrainerId, null);

            const goal = await db.orm.public.MemberGoal
                .where({ memberId: primaryMember.id })
                .first();

            assert.ok(goal);
            assert.equal(goal.fitnessGoal, "MUSCLE_GAIN");
            assert.equal(goal.isCurrent, true);
            assert.equal(goal.changedByUserId, ownerUserId);
        });

        await t.test("Registration records all three independent consent decisions", async () => {
            const messaging = await db.orm.public.MemberConsent
                .where({
                    memberId: primaryMember.id,
                    consentType: "WHATSAPP_MESSAGING"
                })
                .first();

            const photos = await db.orm.public.MemberConsent
                .where({
                    memberId: primaryMember.id,
                    consentType: "PROGRESS_PHOTOS"
                })
                .first();

            const health = await db.orm.public.MemberConsent
                .where({
                    memberId: primaryMember.id,
                    consentType: "HEALTH_DATA"
                })
                .first();

            assert.ok(messaging);
            assert.ok(photos);
            assert.ok(health);

            assert.equal(messaging.isGranted, true);
            assert.ok(messaging.grantedAt);
            assert.equal(messaging.revokedAt, null);
            assert.match(String(messaging.preferredSendTime), /^07:30/);

            assert.equal(photos.isGranted, false);
            assert.ok(photos.revokedAt);
            assert.equal(photos.grantedAt, null);
            assert.equal(photos.preferredSendTime, null);

            assert.equal(health.isGranted, true);
            assert.ok(health.grantedAt);
            assert.equal(health.revokedAt, null);
        });

        await t.test("Health information is stored separately and only with consent", async () => {
            const healthRecord = await db.orm.public.MemberHealthRecord
                .whereUnique({ memberId: primaryMember.id })
                .first();

            assert.ok(healthRecord);
            assert.equal(healthRecord.hasDiabetes, false);
            assert.equal(healthRecord.hasBloodPressureIssue, true);
            assert.equal(
                healthRecord.allergies,
                "Synthetic test allergy entry"
            );
            assert.equal(
                healthRecord.dietaryRestrictions,
                "Synthetic test dietary note"
            );
            assert.equal(healthRecord.recordedByUserId, ownerUserId);
            assert.equal(Object.hasOwn(primaryMember, "healthData"), false);
        });

        await t.test("Duplicate WhatsApp number is rejected when sharing is disabled", async () => {
            const duplicatePayload = memberPayload({
                fullName: "Duplicate Synthetic Member",
                whatsappNumberE164: primaryMember.whatsappNumberE164
            });

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/members",
                {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: duplicatePayload
                }
            );

            assert.equal(response.status, 409);
            assert.equal(body.success, false);
            assert.equal(body.error.code, "MEMBER_CONFLICT");
        });

        await t.test("Enabling shared numbers bypasses the service duplicate check", async () => {
            const enabled = await patchSharedWhatsappSetting(
                baseUrl,
                ownerToken,
                ownerCookies,
                ownerCsrf,
                true
            );

            assert.equal(enabled.response.status, 200);
            assert.equal(
                enabled.body.data.settings.allowSharedWhatsappNumbers,
                true
            );
            sharedPolicyMayBeEnabled = true;

            const readBack = await apiRequest(
                baseUrl,
                "/api/v1/gym-settings",
                { accessToken: ownerToken }
            );

            assert.equal(readBack.response.status, 200);
            assert.equal(
                readBack.body.data.settings.allowSharedWhatsappNumbers,
                true
            );

            // An invalid Trainer ID is intentionally supplied after the
            // duplicate-number check. 404 proves the service allowed the
            // duplicate number to proceed; no second Member is inserted.
            const duplicatePayload = memberPayload({
                fullName: "Shared Number Policy Probe",
                whatsappNumberE164: primaryMember.whatsappNumberE164,
                assignedTrainerId: "00000000-0000-4000-8000-000000000001"
            });

            const probe = await apiRequest(
                baseUrl,
                "/api/v1/members",
                {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: duplicatePayload
                }
            );

            assert.equal(probe.response.status, 404);
            assert.equal(probe.body.error.code, "TRAINER_NOT_FOUND");

            const disabled = await patchSharedWhatsappSetting(
                baseUrl,
                ownerToken,
                ownerCookies,
                ownerCsrf,
                false
            );

            assert.equal(disabled.response.status, 200);
            assert.equal(
                disabled.body.data.settings.allowSharedWhatsappNumbers,
                false
            );
            sharedPolicyMayBeEnabled = false;
        });

        await t.test("Concurrent registrations cannot create duplicate numbers", async () => {
            const sharedPhone = uniquePhoneNumber();
            const firstPayload = memberPayload({
                fullName: "Concurrent Registration A",
                whatsappNumberE164: sharedPhone
            });
            const secondPayload = memberPayload({
                fullName: "Concurrent Registration B",
                whatsappNumberE164: sharedPhone
            });

            const requests = await Promise.all([
                apiRequest(baseUrl, "/api/v1/members", {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: firstPayload
                }),
                apiRequest(baseUrl, "/api/v1/members", {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: secondPayload
                })
            ]);

            const statuses = requests
                .map(item => item.response.status)
                .sort((a, b) => a - b);

            assert.deepEqual(statuses, [201, 409]);

            const success = requests.find(
                item => item.response.status === 201
            );
            const conflict = requests.find(
                item => item.response.status === 409
            );

            assert.ok(success);
            assert.ok(conflict);
            assert.equal(success.body.success, true);
            assert.equal(conflict.body.error.code, "MEMBER_CONFLICT");

            concurrentMember = success.body.data.member;
            assert.equal(concurrentMember.whatsappNumberE164, sharedPhone);

            const persisted = await db.orm.public.Member
                .whereUnique({ id: concurrentMember.id })
                .first();

            assert.ok(persisted);
            assert.equal(persisted.whatsappNumberE164, sharedPhone);
        });

        await t.test("Invalid member data is rejected before persistence", async () => {
            const invalidCases = [
                {
                    name: "invalid E.164 phone number",
                    payload: memberPayload({
                        whatsappNumberE164: "not-a-phone"
                    })
                },
                {
                    name: "health data without health-data consent",
                    payload: memberPayload({
                        consents: {
                            whatsappMessaging: true,
                            progressPhotos: false,
                            healthData: false
                        }
                    })
                },
                {
                    name: "preferred send time without WhatsApp consent",
                    payload: memberPayload({
                        consents: {
                            whatsappMessaging: false,
                            progressPhotos: false,
                            healthData: false,
                            preferredSendTime: "08:00"
                        },
                        healthData: undefined
                    })
                },
                {
                    name: "subscription end before subscription start",
                    payload: memberPayload({
                        subscriptionStartDate: "2026-12-20",
                        subscriptionEndDate: "2026-12-19"
                    })
                },
                {
                    name: "invalid calendar date",
                    payload: memberPayload({ joiningDate: "2026-02-30" })
                }
            ];

            for (const item of invalidCases) {
                const { response, body } = await apiRequest(
                    baseUrl,
                    "/api/v1/members",
                    {
                        method: "POST",
                        accessToken: ownerToken,
                        cookieJar: ownerCookies,
                        csrfToken: ownerCsrf,
                        json: item.payload
                    }
                );

                assert.equal(
                    response.status,
                    400,
                    `${item.name} should return HTTP 400`
                );
                assert.equal(body.error.code, "VALIDATION_ERROR");

                const notInserted = await db.orm.public.Member
                    .where({
                        whatsappNumberE164: item.payload.whatsappNumberE164
                    })
                    .first();

                assert.equal(notInserted, null, `${item.name} must not persist`);
            }
        });

        await t.test("Owner can create a Trainer for assignment tests", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/trainers",
                {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: {
                        fullName: "Member Integration Trainer",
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

            trainerProfileId = body.data.trainer.id;
            assert.ok(trainerProfileId);

            const trainerUser = await db.orm.public.User
                .whereUnique({ email: trainerEmail })
                .first();

            assert.ok(trainerUser);
            assert.equal(trainerUser.role, "TRAINER");
            assert.equal(trainerUser.isActive, true);
            trainerUserId = trainerUser.id;
        });

        await t.test("Owner can assign a Member to an active Trainer", async () => {
            const payload = memberPayload({
                fullName: "Owner Assigned Synthetic Member",
                assignedTrainerId: trainerProfileId
            });

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/members",
                {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: payload
                }
            );

            assert.equal(response.status, 201);
            assert.equal(body.data.member.assignedTrainerId, trainerProfileId);

            const persisted = await db.orm.public.Member
                .whereUnique({ id: body.data.member.id })
                .first();

            assert.ok(persisted);
            assert.equal(persisted.assignedTrainerId, trainerUserId);
            assert.equal(persisted.createdByUserId, ownerUserId);
        });

        await t.test("Owner cannot assign a Member to a non-existent Trainer", async () => {
            const payload = memberPayload({
                assignedTrainerId: "00000000-0000-4000-8000-000000000001"
            });

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/members",
                {
                    method: "POST",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: payload
                }
            );

            assert.equal(response.status, 404);
            assert.equal(body.error.code, "TRAINER_NOT_FOUND");

            const notInserted = await db.orm.public.Member
                .where({ whatsappNumberE164: payload.whatsappNumberE164 })
                .first();

            assert.equal(notInserted, null);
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

            assert.ok(trainerToken);
            assert.ok(trainerCsrf);
        });

        await t.test("Trainer can register a Member assigned to themselves", async () => {
            const payload = memberPayload({
                fullName: "Trainer Registered Synthetic Member",
                consents: {
                    whatsappMessaging: false,
                    progressPhotos: false,
                    healthData: false
                },
                healthData: undefined
            });

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/members",
                {
                    method: "POST",
                    accessToken: trainerToken,
                    cookieJar: trainerCookies,
                    csrfToken: trainerCsrf,
                    json: payload
                }
            );

            assert.equal(response.status, 201);
            assert.equal(body.success, true);
            assert.equal(body.data.member.assignedTrainerId, trainerProfileId);

            const persisted = await db.orm.public.Member
                .whereUnique({ id: body.data.member.id })
                .first();

            assert.ok(persisted);
            assert.equal(persisted.assignedTrainerId, trainerUserId);
            assert.equal(persisted.createdByUserId, trainerUserId);

            const noHealthRecord = await db.orm.public.MemberHealthRecord
                .whereUnique({ memberId: body.data.member.id })
                .first();

            assert.equal(noHealthRecord, null);
        });

        await t.test("Trainer cannot assign a Member to another Trainer", async () => {
            const payload = memberPayload({
                assignedTrainerId: "00000000-0000-4000-8000-000000000001"
            });

            const { response, body } = await apiRequest(
                baseUrl,
                "/api/v1/members",
                {
                    method: "POST",
                    accessToken: trainerToken,
                    cookieJar: trainerCookies,
                    csrfToken: trainerCsrf,
                    json: payload
                }
            );

            assert.equal(response.status, 403);
            assert.equal(body.error.code, "TRAINER_ASSIGNMENT_FORBIDDEN");

            const notInserted = await db.orm.public.Member
                .where({ whatsappNumberE164: payload.whatsappNumberE164 })
                .first();

            assert.equal(notInserted, null);
        });

    } finally {
        let restoreError;

        // Restore the isolated test DB policy even when an assertion fails.
        if (ownerToken && ownerCsrf && sharedPolicyMayBeEnabled) {
            try {
                const restored = await patchSharedWhatsappSetting(
                    baseUrl,
                    ownerToken,
                    ownerCookies,
                    ownerCsrf,
                    false
                );

                if (restored.response.status !== 200) {
                    restoreError = new Error(
                        `Failed to restore allowSharedWhatsappNumbers=false ` +
                        `(HTTP ${restored.response.status}).`
                    );
                } else {
                    sharedPolicyMayBeEnabled = false;
                }
            } catch (error) {
                restoreError = error;
            }
        }

        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();

        if (restoreError) {
            throw restoreError;
        }
    }
});
