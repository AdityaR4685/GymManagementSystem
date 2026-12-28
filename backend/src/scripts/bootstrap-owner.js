import readline from "node:readline";

import { db } from "../prisma/db.js";
import { hashPassword } from "../modules/auth/password.service.js";

// A fixed PostgreSQL advisory-lock key for Owner bootstrap.
const BOOTSTRAP_LOCK_KEY = 20261226;

function askLine(question) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise(resolve => {
        rl.question(question, answer => {
            rl.close();
            resolve(answer.trim());
        });
    });
}

// Read password without displaying its characters in the terminal.
function askHidden(question) {
    const input = process.stdin;

    if (!input.isTTY || typeof input.setRawMode !== "function") {
        throw new Error(
            "Hidden password input requires an interactive terminal."
        );
    }

    return new Promise((resolve, reject) => {
        let password = "";
        let finished = false;

        function cleanup() {
            input.off("data", onData);
            input.setRawMode(false);
            input.pause();
            process.stdout.write("\n");
        }

        function finish(error = null) {
            if (finished) return;

            finished = true;
            cleanup();

            if (error) {
                reject(error);
            } else {
                resolve(password);
            }
        }

        function onData(chunk) {
            for (const char of chunk) {
                if (char === "\u0003") {
                    finish(new Error("Setup cancelled."));
                    return;
                }

                if (char === "\r" || char === "\n") {
                    finish();
                    return;
                }

                if (char === "\u007f" || char === "\b") {
                    password = Array.from(password)
                        .slice(0, -1)
                        .join("");
                    continue;
                }

                if (char >= " " && char !== "\u007f") {
                    password += char;
                }
            }
        }

        process.stdout.write(question);

        input.setRawMode(true);
        input.setEncoding("utf8");
        input.resume();
        input.on("data", onData);
    });
}

async function createOwner({ fullName, email, passwordHash }) {
    return db.transaction(async tx => {

        // Serialize bootstrap attempts across processes.
        const lockQuery = tx.raw.sql`
            WITH lock_result AS (
                SELECT pg_advisory_xact_lock(
                    ${BOOTSTRAP_LOCK_KEY}::bigint
                )
            )
            SELECT TRUE AS "locked" FROM lock_result
        `
            .returnsRow({ locked: "pg/bool@1" })
            .build();

        await tx.query(lockQuery);

        // Stop if an Owner account already exists.
        const existingOwner = await tx.orm.public.User
            .where({ role: "OWNER" })
            .first();

        if (existingOwner) {
            throw new Error(
                "An OWNER account already exists. Bootstrap refused."
            );
        }

        // Do not accidentally reuse an existing Trainer email.
        const existingEmail = await tx.orm.public.User
            .whereUnique({ email })
            .first();

        if (existingEmail) {
            throw new Error(
                "This email already belongs to another account."
            );
        }

        return tx.orm.public.User.create({
            fullName,
            email,
            passwordHash,
            role: "OWNER",
            isActive: true
        });
    });
}

async function main() {
    try {
        console.log("\n=== Gym Management System ===");
        console.log("Initial Owner Account Setup\n");

        const fullName = await askLine("Owner full name: ");
        const email = (await askLine("Owner email: ")).toLowerCase();

        if (!fullName || fullName.length > 120) {
            throw new Error(
                "Name is required and must not exceed 120 characters."
            );
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            email.length > 180
        ) {
            throw new Error("Enter a valid email address.");
        }

        const password = await askHidden("Owner password: ");
        const confirmation = await askHidden("Confirm password: ");

        if (password !== confirmation) {
            throw new Error("Passwords do not match.");
        }

        // Reuse the project's existing Argon2id implementation.
        const passwordHash = await hashPassword(password);

        const owner = await createOwner({
            fullName,
            email,
            passwordHash
        });

        console.log("\nOwner account created successfully.");
        console.log(`User ID: ${owner.id}`);
        console.log(`Email: ${owner.email}`);
        console.log("Role: OWNER");
        console.log("\nYou can now log in through the application.");

    } finally {
        await db.close();
    }
}

main().catch(error => {
    console.error("\nOwner setup failed:");
    console.error(error.message);
    process.exitCode = 1;
});