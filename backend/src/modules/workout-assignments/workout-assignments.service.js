import { db } from "../../prisma/db.js";

function httpError(statusCode, code, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

function addDaysIsoDate(isoDate, daysToAdd) {
    const date = new Date(`${isoDate}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + daysToAdd);
    return date.toISOString().slice(0, 10);
}

function todayIsoDate() {
    return new Date().toISOString().slice(0, 10);
}

async function assertActorCanAccessMember(client, member, actor) {
    if (actor.role === "OWNER") {
        return;
    }

    if (actor.role !== "TRAINER") {
        throw httpError(
            403,
            "FORBIDDEN",
            "You do not have permission to access member programmes."
        );
    }

    const trainer = await client.orm.public.Trainer
        .whereUnique({ userId: actor.userId })
        .first();

    if (!trainer) {
        throw httpError(
            403,
            "TRAINER_PROFILE_REQUIRED",
            "An active Trainer profile is required."
        );
    }

    const settings = await client.orm.public.GymSettings
        .whereUnique({ singletonKey: true })
        .first();

    // Fail-closed defaults if gym settings are uninitialized.
    const trainerMemberScope =
        settings?.trainerMemberScope ?? "ASSIGNED_ONLY";
    const archivedMemberAccessScope =
        settings?.archivedMemberAccessScope ?? "OWNER_ONLY";

    if (
        member.membershipStatus === "ARCHIVED" &&
        archivedMemberAccessScope !== "OWNER_AND_PERMITTED_TRAINERS"
    ) {
        throw httpError(
            403,
            "MEMBER_ARCHIVE_FORBIDDEN",
            "Archived member programmes are restricted."
        );
    }

    if (
        trainerMemberScope !== "ALL_MEMBERS" &&
        member.assignedTrainerId !== actor.userId
    ) {
        throw httpError(
            403,
            "MEMBER_ACCESS_FORBIDDEN",
            "You do not have permission to manage this member."
        );
    }
}

function assertMemberIsActive(member) {
    if (member.membershipStatus !== "ACTIVE") {
        throw httpError(
            409,
            "MEMBER_NOT_ACTIVE",
            "Workout programmes can only be assigned or modified for active members."
        );
    }
}

async function validateActiveExercises(client, days) {
    const exerciseIds = [...new Set(
        days.flatMap(day =>
            day.exercises.map(item => item.exerciseId)
        )
    )];

    if (exerciseIds.length === 0) {
        return;
    }

    const foundExercises = await client.orm.public.Exercise
        .where(exercise => exercise.id.in(exerciseIds))
        .all();

    const byId = new Map(foundExercises.map(item => [item.id, item]));

    for (const exerciseId of exerciseIds) {
        const exercise = byId.get(exerciseId);

        if (!exercise || !exercise.isActive) {
            throw httpError(
                404,
                "EXERCISE_NOT_FOUND",
                `Exercise ${exerciseId} does not exist or is inactive.`
            );
        }
    }
}

function mapTemplateDaysToSchedule(templateDays) {
    return templateDays.map(day => ({
        dayNumber: day.dayNumber,
        dayTitle: day.dayTitle,
        isRestDay: day.isRestDay,
        scheduledDate: null,
        notes: day.notes ?? null,
        exercises: day.exercises.map(item => ({
            exerciseId: item.exerciseId,
            sortOrder: item.sortOrder,
            sets: item.sets,
            targetReps: item.targetReps ?? null,
            recommendedWeightKg: item.recommendedWeightKg ?? null,
            durationSeconds: item.durationSeconds ?? null,
            restSeconds: item.restSeconds,
            customInstructions: item.customNotes ?? null
        }))
    }));
}

function validateScheduleStructure(days, expectedTotalDays = null) {
    if (expectedTotalDays !== null && days.length !== expectedTotalDays) {
        throw httpError(
            400,
            "INVALID_PROGRAMME_LENGTH",
            `Programme must contain exactly ${expectedTotalDays} days.`
        );
    }

    const dayNumbers = days.map(day => day.dayNumber);

    if (new Set(dayNumbers).size !== dayNumbers.length) {
        throw httpError(
            400,
            "INVALID_PROGRAMME_DAYS",
            "Duplicate day numbers are not allowed."
        );
    }

    const expectedCount = expectedTotalDays ?? days.length;

    for (let dayNum = 1; dayNum <= expectedCount; dayNum++) {
        if (!dayNumbers.includes(dayNum)) {
            throw httpError(
                400,
                "INVALID_PROGRAMME_DAYS",
                `Day ${dayNum} is missing from the schedule.`
            );
        }
    }

    for (const day of days) {
        if (day.isRestDay && day.exercises.length > 0) {
            throw httpError(
                400,
                "INVALID_REST_DAY",
                "Rest days cannot contain exercises."
            );
        }

        if (!day.isRestDay && day.exercises.length === 0) {
            throw httpError(
                400,
                "EMPTY_WORKOUT_DAY",
                "Workout days must contain at least one exercise."
            );
        }

        const orders = day.exercises.map(item => item.sortOrder);

        if (new Set(orders).size !== orders.length) {
            throw httpError(
                400,
                "INVALID_EXERCISE_ORDER",
                "Exercise sort orders must be unique within a day."
            );
        }
    }
}

async function loadAndValidateTemplate(tx, templateId, expectedTemplateType) {
    const template = await tx.orm.public.WorkoutTemplate
        .include("days", days =>
            days
                .orderBy(day => day.dayNumber.asc())
                .include("exercises", exercises =>
                    exercises.orderBy(item => item.sortOrder.asc())
                )
        )
        .whereUnique({ id: templateId })
        .first();

    if (!template || !template.isActive) {
        throw httpError(
            404,
            "WORKOUT_TEMPLATE_NOT_FOUND",
            "Active workout template not found."
        );
    }

    if (template.templateType !== expectedTemplateType) {
        throw httpError(
            400,
            "INVALID_TEMPLATE_TYPE",
            expectedTemplateType === "BEGINNER_15_DAY"
                ? "Selected template is not a 15-day beginner programme."
                : "Selected template is not a regular goal-based workout template."
        );
    }

    if (expectedTemplateType === "BEGINNER_15_DAY") {
        if (
            template.fitnessLevel !== "BEGINNER" ||
            template.totalDays !== 15
        ) {
            throw httpError(
                400,
                "INVALID_BEGINNER_TEMPLATE",
                "Beginner templates must have 15 days and BEGINNER fitness level."
            );
        }
    }

    const schedule = mapTemplateDaysToSchedule(template.days);

    validateScheduleStructure(
        schedule,
        expectedTemplateType === "BEGINNER_15_DAY" ? 15 : template.totalDays
    );

    await validateActiveExercises(tx, schedule);

    return { template, schedule };
}

async function insertAssignmentSchedule(
    tx,
    assignmentId,
    days,
    startedAt,
    { assignSequentialDates = false } = {}
) {
    const sortedDays = [...days].sort((a, b) => a.dayNumber - b.dayNumber);

    const createdDays = await tx.orm.public.MemberWorkoutDay.createAll(
        sortedDays.map(day => ({
            assignmentId,
            dayNumber: day.dayNumber,
            dayTitle: day.dayTitle,
            isRestDay: day.isRestDay,
            scheduledDate:
                day.scheduledDate !== undefined && day.scheduledDate !== null
                    ? day.scheduledDate
                    : assignSequentialDates
                        ? addDaysIsoDate(startedAt, day.dayNumber - 1)
                        : null,
            notes: day.notes ?? null
        }))
    );

    const dayIdByNumber = new Map(
        createdDays.map(day => [day.dayNumber, day.id])
    );

    const exerciseRows = [];

    for (const day of sortedDays) {
        const dayId = dayIdByNumber.get(day.dayNumber);
        const sortedExercises = [...day.exercises].sort(
            (a, b) => a.sortOrder - b.sortOrder
        );

        for (const item of sortedExercises) {
            exerciseRows.push({
                memberWorkoutDayId: dayId,
                exerciseId: item.exerciseId,
                sortOrder: item.sortOrder,
                sets: item.sets,
                targetReps: item.targetReps ?? null,
                recommendedWeightKg: item.recommendedWeightKg ?? null,
                durationSeconds: item.durationSeconds ?? null,
                restSeconds: item.restSeconds,
                customInstructions: item.customInstructions ?? null
            });
        }
    }

    if (exerciseRows.length > 0) {
        await tx.orm.public.MemberWorkoutExercise.createAndCount(exerciseRows);
    }
}

async function loadAssignmentDetails(client, assignmentId) {
    const assignment = await client.orm.public.MemberWorkoutAssignment
        .include("days", days =>
            days
                .orderBy(day => day.dayNumber.asc())
                .include("exercises", exercises =>
                    exercises
                        .orderBy(item => item.sortOrder.asc())
                        .include("exercise")
                )
        )
        .whereUnique({ id: assignmentId })
        .first();

    if (!assignment) {
        throw httpError(
            404,
            "WORKOUT_ASSIGNMENT_NOT_FOUND",
            "Workout assignment not found."
        );
    }

    return assignment;
}

function translateAssignmentConstraintError(error) {
    if (error?.statusCode) {
        throw error;
    }

    const errorText = [
        error?.message,
        error?.cause?.message,
        error?.meta?.message
    ].filter(Boolean).join(" ");

    if (
        errorText.includes(
            "member_workout_assignments_one_active_per_member_idx"
        ) ||
        errorText.includes("member_workout_assignments_member_version_key")
    ) {
        throw httpError(
            409,
            "ACTIVE_ASSIGNMENT_EXISTS",
            "Member already has an active workout assignment."
        );
    }

    throw error;
}

export async function assignWorkoutProgramme(memberId, data, actor) {
    try {
        const assignmentId = await db.transaction(async tx => {
            const member = await tx.orm.public.Member
                .whereUnique({ id: memberId })
                .first();

            if (!member) {
                throw httpError(
                    404,
                    "MEMBER_NOT_FOUND",
                    "Member not found."
                );
            }

            await assertActorCanAccessMember(tx, member, actor);
            assertMemberIsActive(member);

            const { template, schedule: templateSchedule } =
                await loadAndValidateTemplate(
                    tx,
                    data.sourceTemplateId,
                    data.assignmentType
                );

            const scheduleToPersist = data.days ?? templateSchedule;

            if (data.days) {
                validateScheduleStructure(
                    scheduleToPersist,
                    data.assignmentType === "BEGINNER_15_DAY" ? 15 : null
                );
                await validateActiveExercises(tx, scheduleToPersist);
            }

            const existingAssignments = await tx.orm.public.MemberWorkoutAssignment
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
                        "Member already has an active workout assignment."
                    );
                }

                if (data.startedAt < activeAssignment.startedAt) {
                    throw httpError(
                        400,
                        "INVALID_START_DATE",
                        "New assignment start date cannot precede the active assignment start date."
                    );
                }

                await tx.orm.public.MemberWorkoutAssignment
                    .whereUnique({ id: activeAssignment.id })
                    .updateFirst({
                        status: "SUPERSEDED",
                        endedAt: data.startedAt
                    });
            }

            const created = await tx.orm.public.MemberWorkoutAssignment.create({
                memberId,
                sourceTemplateId: template.id,
                planName: data.planName ?? template.name,
                assignmentType: data.assignmentType,
                fitnessGoal: template.fitnessGoal ?? member.activeFitnessGoal,
                versionNumber: maxVersion + 1,
                status: "ACTIVE",
                startedAt: data.startedAt,
                assignedByUserId: actor.userId
            });

            await insertAssignmentSchedule(
                tx,
                created.id,
                scheduleToPersist,
                data.startedAt,
                {
                    assignSequentialDates:
                        data.assignmentType === "BEGINNER_15_DAY"
                }
            );

            return created.id;
        });

        return loadAssignmentDetails(db, assignmentId);

    } catch (error) {
        translateAssignmentConstraintError(error);
    }
}

export async function listMemberWorkoutAssignments(memberId, query, actor) {
    const member = await db.orm.public.Member
        .whereUnique({ id: memberId })
        .first();

    if (!member) {
        throw httpError(404, "MEMBER_NOT_FOUND", "Member not found.");
    }

    await assertActorCanAccessMember(db, member, actor);

    const filters = { memberId };

    if (query.status) filters.status = query.status;
    if (query.assignmentType) filters.assignmentType = query.assignmentType;

    let collection = db.orm.public.MemberWorkoutAssignment.where(filters);

    if (query.includeDays) {
        collection = collection.include("days", days =>
            days
                .orderBy(day => day.dayNumber.asc())
                .include("exercises", exercises =>
                    exercises
                        .orderBy(item => item.sortOrder.asc())
                        .include("exercise")
                )
        );
    }

    const rows = await collection
        .orderBy(item => item.versionNumber.desc())
        .limit(query.limit + 1)
        .offset(query.offset)
        .all();

    return {
        assignments: rows.slice(0, query.limit),
        pagination: {
            limit: query.limit,
            offset: query.offset,
            hasMore: rows.length > query.limit
        }
    };
}

export async function getWorkoutAssignmentById(assignmentId, actor) {
    const assignment = await loadAssignmentDetails(db, assignmentId);

    const member = await db.orm.public.Member
        .whereUnique({ id: assignment.memberId })
        .first();

    if (!member) {
        throw httpError(404, "MEMBER_NOT_FOUND", "Member not found.");
    }

    await assertActorCanAccessMember(db, member, actor);

    return assignment;
}

export async function updateWorkoutAssignment(assignmentId, data, actor) {
    try {
        const resultId = await db.transaction(async tx => {
            const existing = await tx.orm.public.MemberWorkoutAssignment
                .include("days", days =>
                    days
                        .orderBy(day => day.dayNumber.asc())
                        .include("exercises", exercises =>
                            exercises.orderBy(item => item.sortOrder.asc())
                        )
                )
                .whereUnique({ id: assignmentId })
                .first();

            if (!existing) {
                throw httpError(
                    404,
                    "WORKOUT_ASSIGNMENT_NOT_FOUND",
                    "Workout assignment not found."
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
                    "Only active workout assignments can be customised."
                );
            }

            if (data.days) {
                validateScheduleStructure(
                    data.days,
                    existing.assignmentType === "BEGINNER_15_DAY" ? 15 : null
                );
                await validateActiveExercises(tx, data.days);
            }

            if (data.createNewVersion) {
                const versionEndDate = todayIsoDate() >= existing.startedAt
                    ? todayIsoDate()
                    : existing.startedAt;

                const allVersions = await tx.orm.public.MemberWorkoutAssignment
                    .where({ memberId: existing.memberId })
                    .orderBy(item => item.versionNumber.desc())
                    .all();

                const maxVersion = allVersions[0]?.versionNumber ?? existing.versionNumber;

                await tx.orm.public.MemberWorkoutAssignment
                    .whereUnique({ id: existing.id })
                    .updateFirst({
                        status: "SUPERSEDED",
                        endedAt: versionEndDate
                    });

                const nextAssignment = await tx.orm.public.MemberWorkoutAssignment.create({
                    memberId: existing.memberId,
                    sourceTemplateId: existing.sourceTemplateId,
                    planName: data.planName ?? existing.planName,
                    assignmentType: existing.assignmentType,
                    fitnessGoal: existing.fitnessGoal,
                    versionNumber: maxVersion + 1,
                    status: "ACTIVE",
                    startedAt: versionEndDate,
                    assignedByUserId: actor.userId
                });

                const scheduleToCopy = data.days ?? existing.days.map(day => ({
                    dayNumber: day.dayNumber,
                    dayTitle: day.dayTitle,
                    isRestDay: day.isRestDay,
                    scheduledDate: day.scheduledDate,
                    notes: day.notes,
                    exercises: day.exercises.map(item => ({
                        exerciseId: item.exerciseId,
                        sortOrder: item.sortOrder,
                        sets: item.sets,
                        targetReps: item.targetReps,
                        recommendedWeightKg: item.recommendedWeightKg,
                        durationSeconds: item.durationSeconds,
                        restSeconds: item.restSeconds,
                        customInstructions: item.customInstructions
                    }))
                }));

                await insertAssignmentSchedule(
                    tx,
                    nextAssignment.id,
                    scheduleToCopy,
                    versionEndDate,
                    { assignSequentialDates: false }
                );

                return nextAssignment.id;
            }

            if (data.planName !== undefined) {
                await tx.orm.public.MemberWorkoutAssignment
                    .whereUnique({ id: existing.id })
                    .updateFirst({ planName: data.planName });
            }

            if (data.days) {
                const existingDayIds = existing.days.map(day => day.id);

                if (existingDayIds.length > 0) {
                    await tx.orm.public.MemberWorkoutExercise
                        .where(item => item.memberWorkoutDayId.in(existingDayIds))
                        .deleteAndCount();

                    await tx.orm.public.MemberWorkoutDay
                        .where(day => day.assignmentId.eq(existing.id))
                        .deleteAndCount();
                }

                await insertAssignmentSchedule(
                    tx,
                    existing.id,
                    data.days,
                    existing.startedAt,
                    {
                        assignSequentialDates:
                            existing.assignmentType === "BEGINNER_15_DAY"
                    }
                );
            }

            return existing.id;
        });

        return loadAssignmentDetails(db, resultId);

    } catch (error) {
        translateAssignmentConstraintError(error);
    }
}

export async function updateWorkoutAssignmentDay(
    assignmentId,
    dayNumber,
    data,
    actor
) {
    await db.transaction(async tx => {
        const existing = await tx.orm.public.MemberWorkoutAssignment
            .whereUnique({ id: assignmentId })
            .first();

        if (!existing) {
            throw httpError(
                404,
                "WORKOUT_ASSIGNMENT_NOT_FOUND",
                "Workout assignment not found."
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
                "Only active workout assignments can be customised."
            );
        }

        const day = await tx.orm.public.MemberWorkoutDay
            .include("exercises", exercises =>
                exercises.orderBy(item => item.sortOrder.asc())
            )
            .where({
                assignmentId,
                dayNumber
            })
            .first();

        if (!day) {
            throw httpError(
                404,
                "WORKOUT_DAY_NOT_FOUND",
                `Day ${dayNumber} not found in this workout assignment.`
            );
        }

        const nextIsRestDay = data.isRestDay ?? day.isRestDay;
        const nextExercises = data.exercises ?? (
            data.isRestDay === true ? [] : day.exercises
        );

        if (nextIsRestDay && nextExercises.length > 0) {
            throw httpError(
                400,
                "INVALID_REST_DAY",
                "Rest days cannot contain exercises."
            );
        }

        if (!nextIsRestDay && nextExercises.length === 0) {
            throw httpError(
                400,
                "EMPTY_WORKOUT_DAY",
                "Workout days must contain at least one exercise."
            );
        }

        if (data.exercises !== undefined) {
            await validateActiveExercises(tx, [{ exercises: data.exercises }]);
        }

        const dayChanges = {};
        if (data.dayTitle !== undefined) dayChanges.dayTitle = data.dayTitle;
        if (data.isRestDay !== undefined) dayChanges.isRestDay = data.isRestDay;
        if (data.scheduledDate !== undefined) dayChanges.scheduledDate = data.scheduledDate;
        if (data.notes !== undefined) dayChanges.notes = data.notes;

        if (Object.keys(dayChanges).length > 0) {
            await tx.orm.public.MemberWorkoutDay
                .whereUnique({ id: day.id })
                .updateFirst(dayChanges);
        }

        if (data.exercises !== undefined || data.isRestDay === true) {
            await tx.orm.public.MemberWorkoutExercise
                .where({ memberWorkoutDayId: day.id })
                .deleteAndCount();

            if (nextExercises.length > 0) {
                const sorted = [...nextExercises].sort(
                    (a, b) => a.sortOrder - b.sortOrder
                );

                await tx.orm.public.MemberWorkoutExercise.createAndCount(
                    sorted.map(item => ({
                        memberWorkoutDayId: day.id,
                        exerciseId: item.exerciseId,
                        sortOrder: item.sortOrder,
                        sets: item.sets,
                        targetReps: item.targetReps ?? null,
                        recommendedWeightKg: item.recommendedWeightKg ?? null,
                        durationSeconds: item.durationSeconds ?? null,
                        restSeconds: item.restSeconds,
                        customInstructions: item.customInstructions ?? null
                    }))
                );
            }
        }
    });

    return loadAssignmentDetails(db, assignmentId);
}

export async function completeBeginnerProgramme(assignmentId, data, actor) {
    try {
        const resultIds = await db.transaction(async tx => {
            const assignment = await tx.orm.public.MemberWorkoutAssignment
                .whereUnique({ id: assignmentId })
                .first();

            if (!assignment) {
                throw httpError(
                    404,
                    "WORKOUT_ASSIGNMENT_NOT_FOUND",
                    "Workout assignment not found."
                );
            }

            const member = await tx.orm.public.Member
                .whereUnique({ id: assignment.memberId })
                .first();

            if (!member) {
                throw httpError(404, "MEMBER_NOT_FOUND", "Member not found.");
            }

            await assertActorCanAccessMember(tx, member, actor);
            assertMemberIsActive(member);

            if (assignment.assignmentType !== "BEGINNER_15_DAY") {
                throw httpError(
                    400,
                    "INVALID_ASSIGNMENT_TYPE",
                    "Only 15-day beginner programmes can use this completion transition."
                );
            }

            if (assignment.status !== "ACTIVE") {
                throw httpError(
                    409,
                    "INVALID_STATUS_TRANSITION",
                    "This beginner programme is no longer active and cannot be completed."
                );
            }

            if (data.endedAt < assignment.startedAt) {
                throw httpError(
                    400,
                    "INVALID_COMPLETION_DATE",
                    "Completion date cannot precede the programme start date."
                );
            }

            await tx.orm.public.MemberWorkoutAssignment
                .whereUnique({ id: assignment.id })
                .updateFirst({
                    status: "COMPLETED",
                    endedAt: data.endedAt
                });

            let nextAssignmentId = null;

            if (data.nextTemplateId) {
                const { template: nextTemplate, schedule: nextSchedule } =
                    await loadAndValidateTemplate(
                        tx,
                        data.nextTemplateId,
                        "REGULAR_GOAL"
                    );

                const existingAssignments = await tx.orm.public.MemberWorkoutAssignment
                    .where({ memberId: member.id })
                    .orderBy(item => item.versionNumber.desc())
                    .all();

                const maxVersion =
                    existingAssignments[0]?.versionNumber ?? assignment.versionNumber;
                const nextStartedAt = data.nextStartedAt ?? data.endedAt;

                const nextAssignment =
                    await tx.orm.public.MemberWorkoutAssignment.create({
                        memberId: member.id,
                        sourceTemplateId: nextTemplate.id,
                        planName: data.nextPlanName ?? nextTemplate.name,
                        assignmentType: "REGULAR_GOAL",
                        fitnessGoal:
                            nextTemplate.fitnessGoal ?? member.activeFitnessGoal,
                        versionNumber: maxVersion + 1,
                        status: "ACTIVE",
                        startedAt: nextStartedAt,
                        assignedByUserId: actor.userId
                    });

                await insertAssignmentSchedule(
                    tx,
                    nextAssignment.id,
                    nextSchedule,
                    nextStartedAt,
                    { assignSequentialDates: false }
                );

                nextAssignmentId = nextAssignment.id;
            }

            return {
                completedAssignmentId: assignment.id,
                nextAssignmentId
            };
        });

        const completedAssignment = await loadAssignmentDetails(
            db,
            resultIds.completedAssignmentId
        );
        const nextAssignment = resultIds.nextAssignmentId
            ? await loadAssignmentDetails(db, resultIds.nextAssignmentId)
            : null;

        return {
            completedAssignment,
            nextAssignment
        };

    } catch (error) {
        translateAssignmentConstraintError(error);
    }
}
