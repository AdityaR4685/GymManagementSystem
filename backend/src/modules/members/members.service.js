import { randomBytes } from "node:crypto";

import { db } from "../../prisma/db.js";

function httpError(statusCode, code, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

function generateMemberCode() {
    const year = new Date().getUTCFullYear();

    return `GYM-${year}-${randomBytes(8).toString("hex").toUpperCase()}`;
}

function calculateAge(dateOfBirth, joiningDate) {
    if (!dateOfBirth) return null;

    const birth = new Date(`${dateOfBirth}T00:00:00Z`);
    const joining = new Date(`${joiningDate}T00:00:00Z`);

    let age = joining.getUTCFullYear() - birth.getUTCFullYear();

    if (
        joining.getUTCMonth() < birth.getUTCMonth() ||
        (
            joining.getUTCMonth() === birth.getUTCMonth() &&
            joining.getUTCDate() < birth.getUTCDate()
        )
    ) {
        age--;
    }

    return age;
}

function publicMember(member, assignedTrainer, consents) {
    return {
        id: member.id,
        memberCode: member.memberCode,

        fullName: member.fullName,
        whatsappNumberE164: member.whatsappNumberE164,

        joiningDate: member.joiningDate,
        dateOfBirth: member.dateOfBirth,
        ageYears: member.ageYears,

        heightCm: member.heightCm,
        initialWeightKg: member.initialWeightKg,

        activeFitnessGoal: member.activeFitnessGoal,
        fitnessLevel: member.fitnessLevel,
        foodPreference: member.foodPreference,

        membershipStatus: member.membershipStatus,

        subscriptionStartDate: member.subscriptionStartDate,
        subscriptionEndDate: member.subscriptionEndDate,

        // Return Trainer profile ID to match the API contract.
        assignedTrainerId: assignedTrainer?.id ?? null,

        consents,

        createdAt: member.createdAt
    };
}

export async function registerMember(data, actor) {
    const now = new Date();

    const subscriptionStartDate =
        data.subscriptionStartDate ?? data.joiningDate;

    const ageYears = data.dateOfBirth
        ? calculateAge(data.dateOfBirth, data.joiningDate)
        : data.ageYears ?? null;

    const memberCode = generateMemberCode();

    try {
        const result = await db.transaction(async tx => {

            // Read the Owner-controlled WhatsApp sharing policy.
const settings = await tx.orm.public.GymSettings
    .whereUnique({ singletonKey: true })
    .first();

if (!settings) {
    throw new Error(
        "Gym settings singleton is missing; cannot validate WhatsApp policy."
    );
}

// Reject duplicates only when sharing is disabled.
if (settings.allowSharedWhatsappNumbers !== true) {
    const existingMember = await tx.orm.public.Member
        .where({
            whatsappNumberE164: data.whatsappNumberE164
        })
        .first();

    if (existingMember) {
        throw httpError(
            409,
            "MEMBER_CONFLICT",
            "This WhatsApp number is already registered."
        );
    }
}

            let assignedTrainer = null;
            let assignedTrainerUserId = null;

            if (actor.role === "TRAINER") {

                // A Trainer can only register members assigned to themselves.
                assignedTrainer = await tx.orm.public.Trainer
                    .whereUnique({ userId: actor.userId })
                    .first();

                if (!assignedTrainer) {
                    throw httpError(
                        403,
                        "TRAINER_PROFILE_REQUIRED",
                        "An active Trainer profile is required."
                    );
                }

                if (
                    data.assignedTrainerId &&
                    data.assignedTrainerId !== assignedTrainer.id
                ) {
                    throw httpError(
                        403,
                        "TRAINER_ASSIGNMENT_FORBIDDEN",
                        "Trainers can only assign members to themselves."
                    );
                }

                assignedTrainerUserId = actor.userId;

            } else if (
                actor.role === "OWNER" &&
                data.assignedTrainerId
            ) {

                // The API receives trainers.id; the database FK expects
                // trainers.user_id. Translate between them.
                assignedTrainer = await tx.orm.public.Trainer
                    .whereUnique({ id: data.assignedTrainerId })
                    .first();

                if (!assignedTrainer) {
                    throw httpError(
                        404,
                        "TRAINER_NOT_FOUND",
                        "The selected Trainer does not exist."
                    );
                }

                const trainerUser = await tx.orm.public.User
                    .whereUnique({ id: assignedTrainer.userId })
                    .first();

                if (
                    !trainerUser ||
                    !trainerUser.isActive ||
                    trainerUser.role !== "TRAINER"
                ) {
                    throw httpError(
                        409,
                        "TRAINER_NOT_ACTIVE",
                        "Members can only be assigned to active Trainers."
                    );
                }

                assignedTrainerUserId = assignedTrainer.userId;

            } else if (actor.role !== "OWNER") {
                throw httpError(
                    403,
                    "FORBIDDEN",
                    "You cannot register members."
                );
            }

            const member = await tx.orm.public.Member.create({
                memberCode,

                fullName: data.fullName,
                whatsappNumberE164: data.whatsappNumberE164,

                joiningDate: data.joiningDate,
                dateOfBirth: data.dateOfBirth ?? null,
                ageYears,

                heightCm: data.heightCm ?? null,
                initialWeightKg: data.initialWeightKg ?? null,

                activeFitnessGoal: data.activeFitnessGoal,
                fitnessLevel: data.fitnessLevel,
                foodPreference: data.foodPreference,

                membershipStatus: "ACTIVE",

                subscriptionStartDate,
                subscriptionEndDate: data.subscriptionEndDate ?? null,

                assignedTrainerId: assignedTrainerUserId,

                createdByUserId: actor.userId
            });

            // Record the initial fitness goal.
            await tx.orm.public.MemberGoal.create({
                memberId: member.id,
                fitnessGoal: data.activeFitnessGoal,
                effectiveFrom: subscriptionStartDate,
                isCurrent: true,
                changedByUserId: actor.userId
            });

            // Each decision creates a permanent consent-history row.
            const consentDecisions = [
                {
                    consentType: "WHATSAPP_MESSAGING",
                    isGranted: data.consents.whatsappMessaging
                },
                {
                    consentType: "PROGRESS_PHOTOS",
                    isGranted: data.consents.progressPhotos
                },
                {
                    consentType: "HEALTH_DATA",
                    isGranted: data.consents.healthData
                }
            ];

            for (const decision of consentDecisions) {
                await tx.orm.public.MemberConsent.create({
                    memberId: member.id,

                    consentType: decision.consentType,
                    isGranted: decision.isGranted,

                    preferredSendTime:
                        decision.consentType === "WHATSAPP_MESSAGING" &&
                        decision.isGranted
                            ? data.consents.preferredSendTime ?? null
                            : null,

                    consentSource: "TRAINER_RECORDED",
                    recordedByUserId: actor.userId,

                    grantedAt: decision.isGranted ? now : null,
                    revokedAt: decision.isGranted ? null : now
                });
            }

            // Health information is kept separate and created only
            // when explicit health-data consent has been granted.
            if (data.healthData) {
                await tx.orm.public.MemberHealthRecord.create({
                    memberId: member.id,

                    hasDiabetes:
                        data.healthData.hasDiabetes ?? false,

                    hasBloodPressureIssue:
                        data.healthData.hasBloodPressureIssue ?? false,

                    otherHealthConditions:
                        data.healthData.otherHealthConditions ?? null,

                    healthRestrictions:
                        data.healthData.healthRestrictions ?? null,

                    allergies:
                        data.healthData.allergies ?? null,

                    dietaryRestrictions:
                        data.healthData.dietaryRestrictions ?? null,

                    recordedByUserId: actor.userId
                });
            }

            return {
                member,
                assignedTrainer
            };
        });

        return publicMember(
            result.member,
            result.assignedTrainer,
            data.consents
        );

        } catch (error) {
        if (error.statusCode) {
            throw error;
        }

        const errorText = [
            error?.message,
            error?.cause?.message,
            error?.meta?.message
        ].filter(Boolean).join(" ");

        if (errorText.includes("members_whatsapp_number_e164_policy")) {
            throw httpError(
                409,
                "MEMBER_CONFLICT",
                "This WhatsApp number is already registered."
            );
        }

        throw error;
    }
}