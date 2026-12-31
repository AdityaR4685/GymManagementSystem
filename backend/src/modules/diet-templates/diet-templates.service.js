import { db } from "../../prisma/db.js";
import { assertActorCanAccessMember } from "../members/member-access.service.js";

function httpError(statusCode, code, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

function templateNotFound() {
    return httpError(
        404,
        "DIET_TEMPLATE_NOT_FOUND",
        "Diet template not found."
    );
}

async function loadDietTemplateDetails(client, templateId) {
    const template = await client.orm.public.DietTemplate
        .include("meals", meals =>
            meals.orderBy(meal => meal.sortOrder.asc())
        )
        .whereUnique({ id: templateId })
        .first();

    if (!template) {
        throw templateNotFound();
    }

    return template;
}

function sortMeals(meals) {
    return [...meals].sort((a, b) => a.sortOrder - b.sortOrder);
}

function pickHealthRecordFields(record) {
    return {
        hasDiabetes: record.hasDiabetes,
        hasBloodPressureIssue: record.hasBloodPressureIssue,
        allergies: record.allergies,
        dietaryRestrictions: record.dietaryRestrictions,
        healthRestrictions: record.healthRestrictions,
        otherHealthConditions: record.otherHealthConditions,
        trainerObservations: record.trainerObservations
    };
}

export async function createDietTemplate(data, actor) {
    const templateId = await db.transaction(async tx => {
        const template = await tx.orm.public.DietTemplate.create({
            name: data.name,
            fitnessGoal: data.fitnessGoal,
            foodPreference: data.foodPreference,
            description: data.description ?? null,
            createdByUserId: actor.userId
        });

        await tx.orm.public.DietTemplateMeal.createAndCount(
            sortMeals(data.meals).map(meal => ({
                dietTemplateId: template.id,
                mealSlot: meal.mealSlot,
                isOptional: meal.isOptional,
                foodItems: meal.foodItems,
                nutritionInfo: meal.nutritionInfo ?? null,
                notes: meal.notes ?? null,
                sortOrder: meal.sortOrder
            }))
        );

        return template.id;
    });

    return loadDietTemplateDetails(db, templateId);
}

export async function listDietTemplates({
    limit,
    offset,
    fitnessGoal,
    foodPreference,
    isActive
}) {
    const filters = { isActive };

    if (fitnessGoal) filters.fitnessGoal = fitnessGoal;
    if (foodPreference) filters.foodPreference = foodPreference;

    const rows = await db.orm.public.DietTemplate
        .where(filters)
        .orderBy(template => template.createdAt.desc())
        .limit(limit + 1)
        .offset(offset)
        .all();

    return {
        templates: rows.slice(0, limit),
        pagination: {
            limit,
            offset,
            hasMore: rows.length > limit
        }
    };
}

export async function getDietTemplateById(templateId) {
    return loadDietTemplateDetails(db, templateId);
}

export async function updateDietTemplate(templateId, data) {
    await db.transaction(async tx => {
        const existing = await tx.orm.public.DietTemplate
            .whereUnique({ id: templateId })
            .first();

        if (!existing) {
            throw templateNotFound();
        }

        const metadataChanges = {};
        if (data.name !== undefined) metadataChanges.name = data.name;
        if (data.fitnessGoal !== undefined) metadataChanges.fitnessGoal = data.fitnessGoal;
        if (data.foodPreference !== undefined) metadataChanges.foodPreference = data.foodPreference;
        if (data.description !== undefined) metadataChanges.description = data.description;

        if (Object.keys(metadataChanges).length > 0) {
            await tx.orm.public.DietTemplate
                .whereUnique({ id: templateId })
                .updateFirst(metadataChanges);
        }

        if (data.meals !== undefined) {
            await tx.orm.public.DietTemplateMeal
                .where({ dietTemplateId: templateId })
                .deleteAndCount();

            await tx.orm.public.DietTemplateMeal.createAndCount(
                sortMeals(data.meals).map(meal => ({
                    dietTemplateId: templateId,
                    mealSlot: meal.mealSlot,
                    isOptional: meal.isOptional,
                    foodItems: meal.foodItems,
                    nutritionInfo: meal.nutritionInfo ?? null,
                    notes: meal.notes ?? null,
                    sortOrder: meal.sortOrder
                }))
            );
        }
    });

    return loadDietTemplateDetails(db, templateId);
}

export async function archiveDietTemplate(templateId) {
    const existing = await db.orm.public.DietTemplate
        .whereUnique({ id: templateId })
        .first();

    if (!existing) {
        throw templateNotFound();
    }

    if (existing.isActive) {
        await db.orm.public.DietTemplate
            .whereUnique({ id: templateId })
            .updateFirst({ isActive: false });
    }

    return loadDietTemplateDetails(db, templateId);
}

export async function listCompatibleDietTemplatesForMember(
    memberId,
    { limit, offset },
    actor
) {
    return db.transaction(
        async tx => {
            const member = await tx.orm.public.Member
                .whereUnique({ id: memberId })
                .first();

            if (!member) {
                throw httpError(404, "MEMBER_NOT_FOUND", "Member not found.");
            }

            await assertActorCanAccessMember(tx, member, actor);

            const latestHealthConsent = await tx.orm.public.MemberConsent
                .where({
                    memberId: member.id,
                    consentType: "HEALTH_DATA"
                })
                .orderBy(consent => consent.createdAt.desc())
                .orderBy(consent => consent.id.desc())
                .first();

            let consentStatus = "NOT_RECORDED";
            let hasConsent = false;

            if (latestHealthConsent) {
                if (
                    latestHealthConsent.isGranted === true &&
                    latestHealthConsent.revokedAt === null
                ) {
                    consentStatus = "GRANTED";
                    hasConsent = true;
                } else {
                    consentStatus = "REVOKED";
                }
            }

            let healthContext;

            if (!hasConsent) {
                healthContext = {
                    status: "CONSENT_REQUIRED",
                    hasConsent: false,
                    consentStatus,
                    record: null
                };
            } else {
                const healthRecord = await tx.orm.public.MemberHealthRecord
                    .whereUnique({ memberId: member.id })
                    .first();

                if (!healthRecord) {
                    healthContext = {
                        status: "NOT_RECORDED",
                        hasConsent: true,
                        consentStatus: "GRANTED",
                        record: null
                    };
                } else {
                    healthContext = {
                        status: "AVAILABLE",
                        hasConsent: true,
                        consentStatus: "GRANTED",
                        record: pickHealthRecordFields(healthRecord)
                    };
                }
            }

            const profileIncomplete =
                !member.activeFitnessGoal || !member.foodPreference;

            let templates = [];
            let hasMore = false;

            if (!profileIncomplete) {
                const rows = await tx.orm.public.DietTemplate
                    .include("meals", meals =>
                        meals.orderBy(meal => meal.sortOrder.asc())
                    )
                    .where({
                        isActive: true,
                        fitnessGoal: member.activeFitnessGoal,
                        foodPreference: member.foodPreference
                    })
                    .orderBy(template => template.createdAt.desc())
                    .limit(limit + 1)
                    .offset(offset)
                    .all();

                templates = rows.slice(0, limit);
                hasMore = rows.length > limit;
            }

            return {
                member: {
                    id: member.id,
                    activeFitnessGoal: member.activeFitnessGoal,
                    foodPreference: member.foodPreference,
                    membershipStatus: member.membershipStatus
                },
                healthContext,
                templates,
                pagination: {
                    limit,
                    offset,
                    hasMore
                },
                profileIncomplete
            };
        },
        { isolationLevel: "RepeatableRead" }
    );
}
