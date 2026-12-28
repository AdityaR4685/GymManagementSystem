import { z } from "zod";

const timezoneSchema = z.string()
    .trim()
    .min(1)
    .max(64)
    .refine(value => {
        try {
            new Intl.DateTimeFormat("en-US", {
                timeZone: value
            });
            return true;
        } catch {
            return false;
        }
    }, "Please provide a valid IANA timezone.");

const dailySendTimeSchema = z.string()
    .regex(
        /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
        "Time must use HH:mm or HH:mm:ss format."
    )
    .transform(value =>
        value.length === 5 ? `${value}:00` : value
    );

export const updateGymSettingsSchema = z.object({
    gymName: z.string()
        .trim()
        .min(1)
        .max(150),

    timezone: timezoneSchema,

    trainerMemberScope: z.enum([
        "ASSIGNED_ONLY",
        "ALL_MEMBERS"
    ]),

    archivedMemberAccessScope: z.enum([
        "OWNER_ONLY",
        "OWNER_AND_PERMITTED_TRAINERS"
    ]),

    allowSharedWhatsappNumbers: z.boolean(),

    defaultRecoveryHours: z.number()
        .int()
        .min(1)
        .max(720),

    whatsappDailySendTime: dailySendTimeSchema,

    whatsappLanguageMode: z.enum([
        "ENGLISH",
        "MARATHI",
        "MIXED"
    ]),

    webhookRawPayloadRetentionDays: z.number()
        .int()
        .min(1)
        .max(3650),

    messageContentRetentionDays: z.number()
        .int()
        .min(1)
        .max(3650)
        .nullable(),

    unknownSenderRetentionDays: z.number()
        .int()
        .min(1)
        .max(3650)
}).partial()
    .strict()
    .refine(
        data => Object.keys(data).length > 0,
        "At least one setting must be provided."
    );