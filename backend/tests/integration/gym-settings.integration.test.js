import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Load the dedicated integration-test environment before importing the app.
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

// Import only after validating the isolated test database configuration.
const { default: app } = await import("../../src/app.js");
const { db } = await import("../../src/prisma/db.js");

const { REFRESH_COOKIE, CSRF_COOKIE } = await import(
    "../../src/modules/auth/auth.cookies.js"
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

const SETTINGS_PATH = "/api/v1/gym-settings";

// Settings with names suggesting credentials must never appear in the public DTO.
function assertNoSecretLikeFields(settings) {
    const secretLikeKeys = Object.keys(settings).filter(key =>
        /(secret|token|password|credential|private.?key|encrypted)/i.test(key)
    );

    assert.deepEqual(secretLikeKeys, []);
}

test("Gym Settings HTTP integration tests", async t => {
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

    let ownerToken;
    let ownerCsrf;
    let originalGymName;
    let originalMessageContentRetentionDays;
    let settingsLoaded = false;

    try {
        await t.test("Unauthenticated request cannot read Gym Settings", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH
            );

            assert.equal(response.status, 401);
            assert.equal(body.success, false);
        });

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
            assert.equal(ownerCookies.get(CSRF_COOKIE), ownerCsrf);
        });

        await t.test("Owner can read Gym Settings", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                { accessToken: ownerToken }
            );

            assert.equal(response.status, 200);
            assert.equal(body.success, true);
            assert.ok(body.data.settings);
            assert.equal(typeof body.data.settings.gymName, "string");
            assert.equal(
                typeof body.data.settings.allowSharedWhatsappNumbers,
                "boolean"
            );

            originalGymName = body.data.settings.gymName;
            originalMessageContentRetentionDays =
                body.data.settings.messageContentRetentionDays;
            settingsLoaded = true;

            assertNoSecretLikeFields(body.data.settings);
        });

        await t.test("PATCH rejects a missing CSRF token", async () => {
            const { response } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    json: { gymName: "Must Not Be Saved" }
                }
            );

            assert.equal(response.status, 403);
        });

        await t.test("PATCH rejects an unapproved Origin", async () => {
            const { response } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    origin: "http://unapproved.example",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: { gymName: "Must Not Be Saved" }
                }
            );

            assert.equal(response.status, 403);
        });

        await t.test("Owner can update settings and read the persisted values", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: {
                        gymName: "Gym Settings Integration Test",
                        timezone: "Asia/Kolkata"
                    }
                }
            );

            assert.equal(response.status, 200);
            assert.equal(body.success, true);
            assert.equal(
                body.data.settings.gymName,
                "Gym Settings Integration Test"
            );
            assert.equal(body.data.settings.timezone, "Asia/Kolkata");
            assertNoSecretLikeFields(body.data.settings);

            const readBack = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                { accessToken: ownerToken }
            );

            assert.equal(readBack.response.status, 200);
            assert.equal(
                readBack.body.data.settings.gymName,
                "Gym Settings Integration Test"
            );
            assert.equal(
                readBack.body.data.settings.timezone,
                "Asia/Kolkata"
            );
        });

        await t.test("PATCH accepts a null message-content retention value", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: { messageContentRetentionDays: null }
                }
            );

            assert.equal(response.status, 200);
            assert.equal(
                body.data.settings.messageContentRetentionDays,
                null
            );
        });

        await t.test("PATCH rejects an empty settings object", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: {}
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("PATCH rejects unknown settings fields", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: { unexpectedSetting: true }
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("PATCH rejects an invalid IANA timezone", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: { timezone: "Not/A_Real_Timezone" }
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("PATCH rejects an invalid enum value", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: { whatsappLanguageMode: "HINDI" }
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("PATCH rejects an out-of-range recovery value", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: { defaultRecoveryHours: 0 }
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

        await t.test("PATCH rejects an invalid daily WhatsApp send time", async () => {
            const { response, body } = await apiRequest(
                baseUrl,
                SETTINGS_PATH,
                {
                    method: "PATCH",
                    accessToken: ownerToken,
                    cookieJar: ownerCookies,
                    csrfToken: ownerCsrf,
                    json: { whatsappDailySendTime: "25:61" }
                }
            );

            assert.equal(response.status, 400);
            assert.equal(body.error.code, "VALIDATION_ERROR");
        });

    } finally {
        // Restore only the settings changed by this suite.
        // This prevents test runs from leaving the test gym renamed or altered.
        if (settingsLoaded && ownerToken && ownerCsrf) {
            try {
                const restore = await apiRequest(
                    baseUrl,
                    SETTINGS_PATH,
                    {
                        method: "PATCH",
                        accessToken: ownerToken,
                        cookieJar: ownerCookies,
                        csrfToken: ownerCsrf,
                        json: {
                            gymName: originalGymName,
                            messageContentRetentionDays:
                                originalMessageContentRetentionDays
                        }
                    }
                );

                if (restore.response.status !== 200) {
                    process.stderr.write(
                        "WARNING: Could not restore Gym Settings test values.\n"
                    );
                }
            } catch {
                process.stderr.write(
                    "WARNING: Error while restoring Gym Settings test values.\n"
                );
            }
        }

        await new Promise(resolve => {
            server.close(() => resolve());
        });

        await db.close();
    }
});
