import { db } from "../../prisma/db.js";
import { assertActorCanAccessMember } from "../members/member-access.service.js";
import { loadMemberHealthContext } from "../diet-templates/diet-templates.service.js";

const DEFAULT_GYM_TIMEZONE = "Asia/Kolkata";

function httpError(statusCode, code, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

export function formatDateInTimeZone(
    date = new Date(),
    timeZone = DEFAULT_GYM_TIMEZONE
) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        throw new RangeError("Invalid date provided for timezone formatting.");
    }

    if (typeof timeZone !== "string" || timeZone.trim().length === 0) {
        throw new RangeError("A valid IANA timezone string is required.");
    }

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: timeZone.trim(),
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const year = parts.find(part => part.type === "year")?.value;
    const month = parts.find(part => part.type === "month")?.value;
    const day = parts.find(part => part.type === "day")?.value;

    if (!year || !month || !day) {
        throw new RangeError(
            `Unable to format calendar date in timezone "${timeZone}".`
        );
    }

    return `${year}-${month}-${day}`;
}

async function getGymLocalToday(tx) {
    const settings = await tx.orm.public.GymSettings
        .whereUnique({ singletonKey: true })
        .first();

    const timeZone = settings?.timezone ?? DEFAULT_GYM_TIMEZONE;

    return formatDateInTimeZone(new Date(), timeZone);
}

function assertMemberIsActive(member) {
    if (member.membershipStatus !== "ACTIVE") {
        throw httpError(
            409,
            "MEMBER_NOT_ACTIVE",
            "Diet plans can only be assigned or modified for active members."
        );
    }
}

function sortMeals(meals) {
    return [...meals].sort((a, b) => a.sortOrder - b.sortOrder);
}

function mapMealsForInsert(assignmentId, meals) {
    return sortMeals(meals).map(meal => ({
        memberDietAssignmentId: assignmentId,
        mealSlot: meal.mealSlot,
        isOptional: meal.isOptional,
        foodItems: meal.foodItems,
        nutritionInfo: meal.nutritionInfo ?? null,
        notes: meal.notes ?? null,
        sortOrder: meal.sortOrder
    }));
}

export function buildDietWarnings({
    member,
    sourceTemplate = null,
    assignment = null,
    healthContext
}) {
    const warnings = [];

    const hasSourceMismatch =
        sourceTemplate &&
        sourceTemplate.foodPreference !== member.foodPreference;
    const hasAssignmentMismatch =
        assignment &&
        assignment.foodPreference !== member.foodPreference;

    if (hasSourceMismatch) {
        warnings.push({
            code: "FOOD_PREFERENCE_MISMATCH",
            message: `Source template food preference (${sourceTemplate.foodPreference}) does not match member preference (${member.foodPreference}).`
        });
    } else if (hasAssignmentMismatch) {
        warnings.push({
            code: "FOOD_PREFERENCE_MISMATCH",
            message: `Assigned diet food preference (${assignment.foodPreference}) does not match member preference (${member.foodPreference}).`
        });
    }

    if (healthContext?.status === "AVAILABLE" && healthContext.record) {
        const record = healthContext.record;

        if (record.hasDiabetes === true) {
            warnings.push({
                code: "DIABETES_RECORDED",
                message: "Member has a recorded diabetes flag. Review healthContext before finalising."
            });
        }

        if (record.hasBloodPressureIssue === true) {
            warnings.push({
                code: "BLOOD_PRESSURE_RECORDED",
                message: "Member has a recorded blood pressure flag. Review healthContext before finalising."
            });
        }

        if (record.allergies) {
            warnings.push({
                code: "ALLERGY_RECORDED",
                message: "Member has recorded allergies. Review healthContext before finalising."
            });
        }

        if (record.dietaryRestrictions) {
            warnings.push({
                code: "DIETARY_RESTRICTION_RECORDED",
                message: "Member has recorded dietary restrictions. Review healthContext before finalising."
            });
        }

        if (record.healthRestrictions) {
            warnings.push({
                code: "HEALTH_RESTRICTION_RECORDED",
                message: "Member has recorded health restrictions. Review healthContext before finalising."
            });
        }

        if (record.otherHealthConditions) {
            warnings.push({
                code: "OTHER_HEALTH_CONDITION_RECORDED",
                message: "Member has recorded other health conditions. Review healthContext before finalising."
            });
        }

        if (record.trainerObservations) {
            warnings.push({
                code: "TRAINER_OBSERVATION_RECORDED",
                message: "Member has recorded trainer observations. Review healthContext before finalising."
            });
        }
    }

    return warnings;
}

async function loadAssignmentDetails(client, assignmentId) {
    const assignment = await client.orm.public.MemberDietAssignment
        .include("meals", meals =>
            meals.orderBy(meal => meal.sortOrder.asc())
        )
        .whereUnique({ id: assignmentId })
        .first();

    if (!assignment) {
        throw httpError(
            404,
            "DIET_ASSIGNMENT_NOT_FOUND",
            "Diet assignment not found."
        );
    }

    return assignment;
}

function translateDietConstraintError(error) {
    if (error?.statusCode) {
        throw error;
    }

    const errorText = [
        error?.message,
        error?.cause?.message,
        error?.meta?.message,
        error?.code,
        error?.cause?.code
    ].filter(Boolean).join(" ");

    if (
        errorText.includes(
            "member_diet_assignments_one_active_per_member_idx"
        ) ||
        errorText.includes("member_diet_assignments_member_version_key") ||
        errorText.includes("40001") ||
        errorText.includes("could not serialize access")
    ) {
        throw httpError(
            409,
            "ACTIVE_ASSIGNMENT_EXISTS",
            "Member already has an active diet assignment or a concurrent update occurred."
        );
    }

    throw error;
}

export async function assignDietPlan(memberId, data, actor) {
    try {
        return await db.transaction(
            async tx => {
                const member = await tx.orm.public.Member
                    .whereUnique({ id: memberId })
                    .first();

                if (!member) {
                    throw httpError(404, "MEMBER_NOT_FOUND", "Member not found.");
                }

                await assertActorCanAccessMember(tx, member, actor);
                assertMemberIsActive(member);

                const healthContext = await loadMemberHealthContext(tx, member.id);

                let sourceTemplate = null;
                let mealsToPersist = data.meals ?? null;

                if (data.sourceTemplateId) {
                    sourceTemplate = await tx.orm.public.DietTemplate
                        .include("meals", meals =>
                            meals.orderBy(meal => meal.sortOrder.asc())
                        )
                        .whereUnique({ id: data.sourceTemplateId })
                        .first();

                    if (!sourceTemplate || !sourceTemplate.isActive) {
                        throw httpError(
                            404,
                            "DIET_TEMPLATE_NOT_FOUND",
                            "Active diet template not found."
                        );
                    }

                    if (!mealsToPersist) {
                        mealsToPersist = sourceTemplate.meals.map(meal => ({
                            mealSlot: meal.mealSlot,
                            isOptional: meal.isOptional,
                            foodItems: meal.foodItems,
                            nutritionInfo: meal.nutritionInfo ?? null,
                            notes: meal.notes ?? null,
                            sortOrder: meal.sortOrder
                        }));
                    }
                }

                if (!mealsToPersist || mealsToPersist.length === 0) {
                    throw httpError(
                        400,
                        "VALIDATION_ERROR",
                        "Diet assignment requires at least one meal."
                    );
                }

                const existingAssignments = await tx.orm.public.MemberDietAssignment
                    .where({ memberId })
                    .orderBy(item => item.versionNumber.desc())
                    .all();

                const maxVersion = existingAssignments[0]?.versionNumber ?? 0;
                const activeAssignment = existingAssignments.find(
                    item => item.status === "ACTIVE"
                );

                if (activeAssignment) {
                    if (!data.replaceActive) {
                        throw httpError(
                            409,
                            "ACTIVE_ASSIGNMENT_EXISTS",
                            "Member already has an active diet assignment."
                        );
                    }

                    if (data.startedAt < activeAssignment.startedAt) {
                        throw httpError(
                            400,
                            "INVALID_START_DATE",
                            "New assignment start date cannot precede the active assignment start date."
                        );
                    }

                    await tx.orm.public.MemberDietAssignment
                        .whereUnique({ id: activeAssignment.id })
                        .updateFirst({
                            status: "SUPERSEDED",
                            endedAt: data.startedAt
                        });
                }

                const created = await tx.orm.public.MemberDietAssignment.create({
                    memberId,
                    sourceTemplateId: sourceTemplate?.id ?? null,
                    planName: data.planName ?? sourceTemplate.name,
                    fitnessGoal: member.activeFitnessGoal,
                    foodPreference: member.foodPreference,
                    versionNumber: maxVersion + 1,
                    status: "ACTIVE",
                    startedAt: data.startedAt,
                    allergyOverrideNote: data.allergyOverrideNote ?? null,
                    assignedByUserId: actor.userId
                });

                await tx.orm.public.MemberDietMeal.createAndCount(
                    mapMealsForInsert(created.id, mealsToPersist)
                );

                const assignment = await loadAssignmentDetails(tx, created.id);
                const warnings = buildDietWarnings({
                    member,
                    sourceTemplate,
                    healthContext
                });

                return {
                    assignment,
                    healthContext,
                    warnings
                };
            },
            { isolationLevel: "RepeatableRead" }
        );
    } catch (error) {
        translateDietConstraintError(error);
    }
}

export async function listMemberDietAssignments(memberId, query, actor) {
    return db.transaction(
        async tx => {
            const member = await tx.orm.public.Member
                .whereUnique({ id: memberId })
                .first();

            if (!member) {
                throw httpError(404, "MEMBER_NOT_FOUND", "Member not found.");
            }

            await assertActorCanAccessMember(tx, member, actor);

            const healthContext = await loadMemberHealthContext(tx, member.id);

            const filters = { memberId };

            if (query.status) {
                filters.status = query.status;
            }

            let collection = tx.orm.public.MemberDietAssignment.where(filters);

            if (query.includeMeals) {
                collection = collection.include("meals", meals =>
                    meals.orderBy(meal => meal.sortOrder.asc())
                );
            }

            const rows = await collection
                .orderBy(item => item.versionNumber.desc())
                .limit(query.limit + 1)
                .offset(query.offset)
                .all();

            const pageRows = rows.slice(0, query.limit);

            const assignments = pageRows.map(item => ({
                ...item,
                warnings: buildDietWarnings({
                    member,
                    assignment: item,
                    healthContext
                })
            }));

            const warnings = buildDietWarnings({
                member,
                healthContext
            });

            return {
                assignments,
                healthContext,
                warnings,
                pagination: {
                    limit: query.limit,
                    offset: query.offset,
                    hasMore: rows.length > query.limit
                }
            };
        },
        { isolationLevel: "RepeatableRead" }
    );
}

export async function getDietAssignmentById(assignmentId, actor) {
    return db.transaction(
        async tx => {
            const assignment = await loadAssignmentDetails(tx, assignmentId);

            const member = await tx.orm.public.Member
                .whereUnique({ id: assignment.memberId })
                .first();

            if (!member) {
                throw httpError(404, "MEMBER_NOT_FOUND", "Member not found.");
            }

            await assertActorCanAccessMember(tx, member, actor);

            const healthContext = await loadMemberHealthContext(tx, member.id);

            const warnings = buildDietWarnings({
                member,
                assignment,
                healthContext
            });

            return {
                assignment,
                healthContext,
                warnings
            };
        },
        { isolationLevel: "RepeatableRead" }
    );
}

export async function updateDietAssignment(assignmentId, data, actor) {
    try {
        return await db.transaction(
            async tx => {
                const existing = await tx.orm.public.MemberDietAssignment
                    .include("meals", meals =>
                        meals.orderBy(meal => meal.sortOrder.asc())
                    )
                    .whereUnique({ id: assignmentId })
                    .first();

                if (!existing) {
                    throw httpError(
                        404,
                        "DIET_ASSIGNMENT_NOT_FOUND",
                        "Diet assignment not found."
                    );
                }

                const member = await tx.orm.public.Member
                    .whereUnique({ id: existing.memberId })
                    .first();

                if (!member) {
                    throw httpError(404, "MEMBER_NOT_FOUND", "Member not found.");
                }

                await assertActorCanAccessMember(tx, member, actor);
                assertMemberIsActive(member);

                if (existing.status !== "ACTIVE") {
                    throw httpError(
                        409,
                        "ASSIGNMENT_NOT_ACTIVE",
                        "Only active diet assignments can be customised."
                    );
                }

                const healthContext = await loadMemberHealthContext(tx, member.id);

                const localToday = await getGymLocalToday(tx);
                const effectiveDate = localToday >= existing.startedAt
                    ? localToday
                    : existing.startedAt;

                const allVersions = await tx.orm.public.MemberDietAssignment
                    .where({ memberId: existing.memberId })
                    .orderBy(item => item.versionNumber.desc())
                    .all();

                const maxVersion = allVersions[0]?.versionNumber ?? existing.versionNumber;

                // Preserve prior assignment and its meals verbatim; only supersede status and endedAt.
                await tx.orm.public.MemberDietAssignment
                    .whereUnique({ id: existing.id })
                    .updateFirst({
                        status: "SUPERSEDED",
                        endedAt: effectiveDate
                    });

                const nextAssignment = await tx.orm.public.MemberDietAssignment.create({
                    memberId: existing.memberId,
                    sourceTemplateId: existing.sourceTemplateId,
                    planName: data.planName ?? existing.planName,
                    fitnessGoal: member.activeFitnessGoal,
                    foodPreference: member.foodPreference,
                    versionNumber: maxVersion + 1,
                    status: "ACTIVE",
                    startedAt: effectiveDate,
                    allergyOverrideNote: data.allergyOverrideNote !== undefined
                        ? data.allergyOverrideNote
                        : existing.allergyOverrideNote,
                    assignedByUserId: actor.userId
                });

                const mealsToCopy = data.meals ?? existing.meals.map(meal => ({
                    mealSlot: meal.mealSlot,
                    isOptional: meal.isOptional,
                    foodItems: meal.foodItems,
                    nutritionInfo: meal.nutritionInfo ?? null,
                    notes: meal.notes ?? null,
                    sortOrder: meal.sortOrder
                }));

                await tx.orm.public.MemberDietMeal.createAndCount(
                    mapMealsForInsert(nextAssignment.id, mealsToCopy)
                );

                const assignment = await loadAssignmentDetails(tx, nextAssignment.id);
                const warnings = buildDietWarnings({
                    member,
                    assignment,
                    healthContext
                });

                return {
                    assignment,
                    healthContext,
                    warnings
                };
            },
            { isolationLevel: "RepeatableRead" }
        );
    } catch (error) {
        translateDietConstraintError(error);
    }
}
