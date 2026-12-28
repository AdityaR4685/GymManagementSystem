import { db } from "../../prisma/db.js";
import { hashPassword } from "../auth/password.service.js";

function httpError(statusCode, code, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

function conflict(message) {
    return httpError(409, "TRAINER_CONFLICT", message);
}

function notFound() {
    return httpError(404, "TRAINER_NOT_FOUND", "Trainer not found.");
}

function publicTrainer(user, trainer) {
    if (!user || !trainer) {
        throw new Error("Trainer account or profile is missing.");
    }

    return {
        id: trainer.id,
        userId: user.id,

        fullName: user.fullName,
        email: user.email,
        phoneE164: user.phoneE164,

        isActive: user.isActive,

        specialisation: trainer.specialisation,

        canManageExercises: trainer.canManageExercises,
        canManageTemplates: trainer.canManageTemplates,
        canApproveReports: trainer.canApproveReports,

        createdAt: user.createdAt,
        updatedAt: user.updatedAt,

        profileCreatedAt: trainer.createdAt,
        profileUpdatedAt: trainer.updatedAt
    };
}

async function ensureUniqueContact(client, {
    email,
    phoneE164
}, excludeUserId = null) {

    if (email !== undefined) {
        const existingEmail = await client.orm.public.User
            .whereUnique({ email })
            .first();

        if (existingEmail && existingEmail.id !== excludeUserId) {
            throw conflict("This email address is already registered.");
        }
    }

    if (typeof phoneE164 === "string") {
        const existingPhone = await client.orm.public.User
            .whereUnique({ phoneE164 })
            .first();

        if (existingPhone && existingPhone.id !== excludeUserId) {
            throw conflict("This phone number is already registered.");
        }
    }
}

async function translateDuplicateError(error, {
    email,
    phoneE164
}, excludeUserId = null) {

    if (error?.statusCode) {
        throw error;
    }

    try {
        if (email) {
            const existing = await db.orm.public.User
                .whereUnique({ email })
                .first();

            if (existing && existing.id !== excludeUserId) {
                throw conflict("This email address is already registered.");
            }
        }

        if (typeof phoneE164 === "string") {
            const existing = await db.orm.public.User
                .whereUnique({ phoneE164 })
                .first();

            if (existing && existing.id !== excludeUserId) {
                throw conflict("This phone number is already registered.");
            }
        }
    } catch (lookupError) {
        if (lookupError?.statusCode) {
            throw lookupError;
        }
    }

    throw error;
}

export async function createTrainer(data) {
    const passwordHash = await hashPassword(data.password);

    try {
        const result = await db.transaction(async tx => {

            await ensureUniqueContact(tx, {
                email: data.email,
                phoneE164: data.phoneE164
            });

            const userData = {
                fullName: data.fullName,
                email: data.email,
                passwordHash,
                role: "TRAINER",
                isActive: true
            };

            if (data.phoneE164 !== undefined) {
                userData.phoneE164 = data.phoneE164;
            }

            const user = await tx.orm.public.User.create(userData);

            const trainerData = {
                userId: user.id
            };

            if (data.specialisation !== undefined) {
                trainerData.specialisation = data.specialisation;
            }

            if (data.canManageExercises !== undefined) {
                trainerData.canManageExercises = data.canManageExercises;
            }

            if (data.canManageTemplates !== undefined) {
                trainerData.canManageTemplates = data.canManageTemplates;
            }

            if (data.canApproveReports !== undefined) {
                trainerData.canApproveReports = data.canApproveReports;
            }

            const trainer = await tx.orm.public.Trainer.create(trainerData);

            return { user, trainer };
        });

        return publicTrainer(result.user, result.trainer);

    } catch (error) {
        await translateDuplicateError(error, {
            email: data.email,
            phoneE164: data.phoneE164
        });
    }
}

export async function listTrainers({ limit, offset }) {
    const rows = await db.orm.public.User
        .where({ role: "TRAINER" })
        .include("trainerProfile")
        .orderBy(user => user.createdAt.desc())
        .limit(limit + 1)
        .offset(offset)
        .all();

    const hasMore = rows.length > limit;

    const trainers = rows
        .slice(0, limit)
        .map(user => publicTrainer(user, user.trainerProfile));

    return {
        trainers,
        pagination: {
            limit,
            offset,
            hasMore
        }
    };
}

export async function getTrainerById(trainerId) {
    const trainer = await db.orm.public.Trainer
        .include("user")
        .whereUnique({ id: trainerId })
        .first();

    if (!trainer) {
        throw notFound();
    }

    return publicTrainer(trainer.user, trainer);
}

export async function updateTrainer(trainerId, data) {
    try {
        await db.transaction(async tx => {

            const trainer = await tx.orm.public.Trainer
                .whereUnique({ id: trainerId })
                .first();

            if (!trainer) {
                throw notFound();
            }

            const user = await tx.orm.public.User
                .whereUnique({ id: trainer.userId })
                .first();

            if (!user) {
                throw new Error("Trainer user account is missing.");
            }

            await ensureUniqueContact(tx, {
                email: data.email,
                phoneE164: data.phoneE164
            }, user.id);

            const userChanges = {};
            const trainerChanges = {};

            for (const field of ["fullName", "email", "phoneE164"]) {
                if (data[field] !== undefined) {
                    userChanges[field] = data[field];
                }
            }

            for (const field of [
                "specialisation",
                "canManageExercises",
                "canManageTemplates",
                "canApproveReports"
            ]) {
                if (data[field] !== undefined) {
                    trainerChanges[field] = data[field];
                }
            }

            if (Object.keys(userChanges).length > 0) {
                await tx.orm.public.User
                    .whereUnique({ id: user.id })
                    .updateFirst(userChanges);
            }

            if (Object.keys(trainerChanges).length > 0) {
                await tx.orm.public.Trainer
                    .whereUnique({ id: trainerId })
                    .updateFirst(trainerChanges);
            }
        });

        return await getTrainerById(trainerId);

    } catch (error) {
        await translateDuplicateError(error, {
            email: data.email,
            phoneE164: data.phoneE164
        });
    }
}

export async function updateTrainerStatus(trainerId, isActive) {

    await db.transaction(async tx => {

        const trainer = await tx.orm.public.Trainer
            .include(
                "assignedMembers",
                members => members
                    .where({ membershipStatus: "ACTIVE" })
                    .count()
            )
            .whereUnique({ id: trainerId })
            .first();

        if (!trainer) {
            throw notFound();
        }

        // Require active members to be reassigned before
        // deactivating their trainer.
        if (!isActive && trainer.assignedMembers > 0) {
            throw httpError(
                409,
                "TRAINER_HAS_ACTIVE_MEMBERS",
                "Reassign active members before deactivating this trainer."
            );
        }

        const user = await tx.orm.public.User
            .whereUnique({ id: trainer.userId })
            .first();

        if (!user) {
            throw new Error("Trainer user account is missing.");
        }

        await tx.orm.public.User
            .whereUnique({ id: user.id })
            .updateFirst({ isActive });

        if (!isActive) {
            await tx.orm.public.UserSession
                .where({
                    userId: user.id,
                    revokedAt: null
                })
                .updateAndCount({
                    revokedAt: new Date(),
                    revokeReason: "ACCOUNT_DEACTIVATED"
                });
        }
    });

    return getTrainerById(trainerId);
}