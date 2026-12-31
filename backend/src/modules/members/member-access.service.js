function httpError(statusCode, code, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

export async function assertActorCanAccessMember(client, member, actor) {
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
