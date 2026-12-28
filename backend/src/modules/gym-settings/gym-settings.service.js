import { db } from "../../prisma/db.js";

async function findSettings() {
    return db.orm.public.GymSettings
        .whereUnique({ singletonKey: true })
        .first();
}

async function getOrCreateSettings() {
    const existing = await findSettings();

    if (existing) {
        return existing;
    }

    try {
        return await db.orm.public.GymSettings.create({
            singletonKey: true
        });
    } catch (error) {
        // Another request may have created the singleton
        // between our initial read and insert.
        const createdByAnotherRequest = await findSettings();

        if (createdByAnotherRequest) {
            return createdByAnotherRequest;
        }

        throw error;
    }
}

// Explicit allowlist: never return encrypted WhatsApp secrets.
function publicSettings(settings) {
    return {
        id: settings.id,
        gymName: settings.gymName,
        timezone: settings.timezone,
        trainerMemberScope: settings.trainerMemberScope,
        archivedMemberAccessScope: settings.archivedMemberAccessScope,
        allowSharedWhatsappNumbers: settings.allowSharedWhatsappNumbers,
        defaultRecoveryHours: settings.defaultRecoveryHours,
        customMeasurementFields: settings.customMeasurementFields,
        whatsappDailySendTime: settings.whatsappDailySendTime,
        whatsappLanguageMode: settings.whatsappLanguageMode,
        whatsappReplyMode: settings.whatsappReplyMode,
        unknownNumberPolicy: settings.unknownNumberPolicy,
        webhookRawPayloadRetentionDays:
            settings.webhookRawPayloadRetentionDays,
        messageContentRetentionDays:
            settings.messageContentRetentionDays,
        unknownSenderRetentionDays:
            settings.unknownSenderRetentionDays,
        updatedAt: settings.updatedAt
    };
}

export async function getGymSettings() {
    const settings = await getOrCreateSettings();

    return publicSettings(settings);
}

export async function updateGymSettings(data, userId) {
    // Ensure the singleton exists before updating.
    await getOrCreateSettings();

    const updated = await db.orm.public.GymSettings
        .whereUnique({ singletonKey: true })
        .updateFirst({
            ...data,
            updatedByUserId: userId
        });

    if (!updated) {
        throw new Error("Unable to update gym settings.");
    }

    return publicSettings(updated);
}