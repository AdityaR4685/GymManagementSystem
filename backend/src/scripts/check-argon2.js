import argon2 from "argon2";
import { randomBytes } from "node:crypto";

const password = randomBytes(32).toString("base64url");

async function testArgon2() {
    try {
        const hash = await argon2.hash(password, {
            type: argon2.argon2id,
            memoryCost: 19456,
            timeCost: 2,
            parallelism: 1,
            hashLength: 32
        });

        const valid = await argon2.verify(hash, password);

        if (!valid) {
            throw new Error("Password verification failed.");
        }

        console.log("Argon2id hashing: SUCCESS");
        console.log("Argon2id verification: SUCCESS");
        console.log("Password hash is not displayed.");

    } catch (error) {
        console.error("Argon2 test failed:", error.message);
        process.exitCode = 1;
    }
}

await testArgon2();