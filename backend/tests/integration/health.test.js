import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

// Isolate tests from the development database.
process.env.NODE_ENV = "test";
process.env.APP_DATABASE_URL =
    "postgresql://test_user:test_password@127.0.0.1:5432/gym_management_test_db?schema=public";
process.env.JWT_ACCESS_SECRET =
    "test-only-jwt-access-secret-at-least-32-characters";
process.env.CSRF_SECRET = "A".repeat(43);
process.env.FRONTEND_ORIGIN = "http://localhost:5173";

// Import after setting test environment variables.
const { default: app } = await import("../../src/app.js");

const server = createServer(app);
let baseUrl;

before(async () => {
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();

    if (!address || typeof address === "string") {
        throw new Error("Unable to determine test server address.");
    }

    baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
    if (!server.listening) return;

    await new Promise((resolve, reject) => {
        server.close(error => {
            if (error) reject(error);
            else resolve();
        });
    });
});

test("GET /api/v1/health returns a healthy response", async () => {
    const response = await fetch(`${baseUrl}/api/v1/health`);

    assert.equal(response.status, 200);
    assert.match(
        response.headers.get("content-type") ?? "",
        /application\/json/i
    );

    const body = await response.json();

    assert.equal(body.success, true);
    assert.equal(body.service, "Gym Management API");
    assert.equal(body.status, "HEALTHY");
    assert.equal(typeof body.timestamp, "string");
    assert.equal(Number.isNaN(Date.parse(body.timestamp)), false);
    assert.equal(
        new Date(body.timestamp).toISOString(),
        body.timestamp
    );
});
