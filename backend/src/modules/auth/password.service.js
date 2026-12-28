import argon2 from "argon2";

const ARGON2_OPTIONS = {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    hashLength: 32
};

export async function hashPassword(password) {
    if (typeof password !== "string" || password.length < 12) {
        throw new Error("Password must contain at least 12 characters.");
    }

    if (Buffer.byteLength(password, "utf8") > 1024) {
        throw new Error("Password is too long.");
    }

    return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(hash, password) {
    if (!hash || !password) {
        return false;
    }

    try {
        return await argon2.verify(hash, password);
    } catch {
        return false;
    }
}