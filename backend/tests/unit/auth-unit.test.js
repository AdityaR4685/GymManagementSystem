import test from "node:test";
import assert from "node:assert/strict";

// Set isolated test configuration before importing application modules.
process.env.NODE_ENV = "test";
process.env.APP_DATABASE_URL =
    "postgresql://test_user:test_password@127.0.0.1:5432/gym_management_test_db?schema=public";
process.env.JWT_ACCESS_SECRET =
    Buffer.alloc(32, 0x71).toString("base64url");
process.env.CSRF_SECRET =
    Buffer.alloc(32, 0x62).toString("base64url");
process.env.FRONTEND_ORIGIN = "http://localhost:5173";
process.env.JWT_ACCESS_TTL_SECONDS = "900";
process.env.REFRESH_TOKEN_TTL_DAYS = "7";

// Dynamic imports ensure test configuration is loaded first.
const { loginSchema } =
    await import("../../src/modules/auth/auth.schemas.js");

const {
    createAccessToken,
    verifyAccessToken,
    generateRefreshToken,
    hashRefreshToken
} = await import("../../src/modules/auth/token.service.js");

const {
    REFRESH_COOKIE,
    CSRF_COOKIE,
    refreshCookieOptions,
    csrfCookieOptions,
    createCsrfToken,
    verifyCsrfToken,
    setAuthCookies,
    clearAuthCookies
} = await import("../../src/modules/auth/auth.cookies.js");

const {
    hashPassword,
    verifyPassword
} = await import("../../src/modules/auth/password.service.js");

// --------------------------------------------------
// LOGIN VALIDATION
// --------------------------------------------------

test("Login accepts valid credentials and normalizes email", () => {
    const result = loginSchema.safeParse({
        email: "OWNER@Example.COM",
        password: "Unit-Test-Password-2026!"
    });

    assert.equal(result.success, true);
    assert.equal(result.data.email, "owner@example.com");
});

test("Login rejects an invalid email", () => {
    const result = loginSchema.safeParse({
        email: "invalid-email",
        password: "Unit-Test-Password-2026!"
    });

    assert.equal(result.success, false);
});

test("Login rejects passwords shorter than 12 characters", () => {
    const result = loginSchema.safeParse({
        email: "owner@example.com",
        password: "short"
    });

    assert.equal(result.success, false);
});

test("Login rejects passwords exceeding 1024 UTF-8 bytes", () => {
    const result = loginSchema.safeParse({
        email: "owner@example.com",
        password: "😀".repeat(257)
    });

    assert.equal(result.success, false);
});

test("Login rejects unexpected request properties", () => {
    const result = loginSchema.safeParse({
        email: "owner@example.com",
        password: "Unit-Test-Password-2026!",
        role: "OWNER"
    });

    assert.equal(result.success, false);
});

// --------------------------------------------------
// ACCESS TOKENS AND REFRESH TOKENS
// --------------------------------------------------

test("Access token is created and verified with expected claims", async () => {
    const user = {
        id: "6d0024d9-ac17-4db8-8a72-668ba2f99878",
        role: "OWNER"
    };

    const sessionId = "b50b3a09-ba7c-4e03-b7fd-5aed55e3607e";

    const token = await createAccessToken(user, sessionId);
    const payload = await verifyAccessToken(token);

    assert.equal(payload.sub, user.id);
    assert.equal(payload.sid, sessionId);
    assert.equal(payload.role, "OWNER");
    assert.equal(payload.iss, "gym-management-api");
    assert.equal(payload.aud, "gym-management-web");
    assert.ok(payload.exp > payload.iat);
});

test("Access token verification rejects a modified signature", async () => {
    const token = await createAccessToken(
        {
            id: "6d0024d9-ac17-4db8-8a72-668ba2f99878",
            role: "OWNER"
        },
        "b50b3a09-ba7c-4e03-b7fd-5aed55e3607e"
    );

    const parts = token.split(".");
    parts[2] = `${parts[2][0] === "A" ? "B" : "A"}${parts[2].slice(1)}`;

    await assert.rejects(
        () => verifyAccessToken(parts.join("."))
    );
});

test("Refresh tokens are securely generated", () => {
    const first = generateRefreshToken();
    const second = generateRefreshToken();

    assert.equal(first.length, 64);
    assert.match(first, /^[A-Za-z0-9_-]+$/);
    assert.notEqual(first, second);
});

test("Refresh token hashes are deterministic and distinct", () => {
    const first = generateRefreshToken();
    const second = generateRefreshToken();

    const firstHash = hashRefreshToken(first);

    assert.equal(firstHash.length, 64);
    assert.match(firstHash, /^[a-f0-9]+$/);
    assert.equal(firstHash, hashRefreshToken(first));
    assert.notEqual(firstHash, hashRefreshToken(second));
});

// --------------------------------------------------
// CSRF PROTECTION
// --------------------------------------------------

test("CSRF token verifies matching cookie and header", () => {
    const refreshToken = generateRefreshToken();
    const csrfToken = createCsrfToken(refreshToken);

    assert.equal(
        verifyCsrfToken(refreshToken, csrfToken, csrfToken),
        true
    );
});

test("CSRF verification rejects mismatched tokens", () => {
    const refreshToken = generateRefreshToken();
    const csrfToken = createCsrfToken(refreshToken);
    const anotherToken = createCsrfToken(generateRefreshToken());

    assert.equal(
        verifyCsrfToken(refreshToken, csrfToken, anotherToken),
        false
    );
});

test("CSRF verification rejects missing values", () => {
    assert.equal(
        verifyCsrfToken(undefined, undefined, undefined),
        false
    );
});

// --------------------------------------------------
// AUTHENTICATION COOKIES
// --------------------------------------------------

test("Authentication cookies have expected security options", () => {
    assert.equal(REFRESH_COOKIE, "gym_refresh");
    assert.equal(CSRF_COOKIE, "gym_csrf");

    assert.equal(refreshCookieOptions.httpOnly, true);
    assert.equal(csrfCookieOptions.httpOnly, false);

    assert.equal(refreshCookieOptions.sameSite, "strict");
    assert.equal(csrfCookieOptions.sameSite, "strict");

    assert.equal(refreshCookieOptions.secure, false);
    assert.equal(csrfCookieOptions.secure, false);

    assert.equal(refreshCookieOptions.path, "/");
    assert.equal(csrfCookieOptions.path, "/");
});

test("Auth cookie helpers set and clear both cookies", () => {
    const calls = {
        cookies: [],
        cleared: []
    };

    const response = {
        cookie(name, value, options) {
            calls.cookies.push({ name, value, options });
            return this;
        },

        clearCookie(name, options) {
            calls.cleared.push({ name, options });
            return this;
        }
    };

    const refreshToken = generateRefreshToken();

    const csrfToken = setAuthCookies(response, refreshToken);

    assert.equal(csrfToken, createCsrfToken(refreshToken));
    assert.equal(calls.cookies.length, 2);
    assert.equal(calls.cookies[0].name, REFRESH_COOKIE);
    assert.equal(calls.cookies[1].name, CSRF_COOKIE);

    clearAuthCookies(response);

    assert.equal(calls.cleared.length, 2);
    assert.deepEqual(
        calls.cleared.map(cookie => cookie.name),
        [REFRESH_COOKIE, CSRF_COOKIE]
    );
});

// --------------------------------------------------
// ARGON2ID PASSWORD HASHING
// --------------------------------------------------

test("Argon2id hashes and verifies a valid password", async () => {
    const password = "Unit-Test-Password-2026!";
    const hash = await hashPassword(password);

    assert.match(hash, /^\$argon2id\$/);

    assert.equal(
        await verifyPassword(hash, password),
        true
    );

    assert.equal(
        await verifyPassword(hash, "Wrong-Password-2026!"),
        false
    );
});

test("Password hashing rejects short passwords", async () => {
    await assert.rejects(
        () => hashPassword("short"),
        /at least 12 characters/
    );
});

test("Password hashing rejects oversized UTF-8 passwords", async () => {
    await assert.rejects(
        () => hashPassword("😀".repeat(257)),
        /too long/
    );
});

test("Password verification safely rejects missing or invalid hashes", async () => {
    assert.equal(await verifyPassword(null, "Some-Password"), false);
    assert.equal(await verifyPassword("invalid-hash", "Some-Password"), false);
});
