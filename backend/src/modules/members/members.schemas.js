import { z } from "zod";

const dateOnlySchema = z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .refine(value => {
        const date = new Date(`${value}T00:00:00.000Z`);

        return (
            !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === value
        );
    }, "Invalid calendar date.");

const phoneSchema = z.string()
    .trim()
    .regex(
        /^\+[1-9]\d{7,14}$/,
        "WhatsApp number must use E.164 format."
    );

function measurementSchema(min, max) {
    return z.union([
        z.number().finite(),
        z.string().trim()
    ])
        .transform(String)
        .refine(
            value => /^\d{1,3}(\.\d{1,2})?$/.test(value),
            "Maximum two decimal places are allowed."
        )
        .refine(
            value => Number(value) >= min && Number(value) <= max,
            `Value must be between ${min} and ${max}.`
        );
}

const timeSchema = z.string()
    .regex(
        /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
        "Use HH:mm or HH:mm:ss format."
    )
    .transform(value =>
        value.length === 5 ? `${value}:00` : value
    );

const textSchema = max => z.string()
    .trim()
    .min(1)
    .max(max);

const healthDataSchema = z.object({
    hasDiabetes: z.boolean().optional(),
    hasBloodPressureIssue: z.boolean().optional(),

    otherHealthConditions: textSchema(2000).optional(),
    healthRestrictions: textSchema(2000).optional(),
    allergies: textSchema(2000).optional(),
    dietaryRestrictions: textSchema(2000).optional()
})
    .strict()
    .refine(
        data => Object.keys(data).length > 0,
        "At least one health information field must be provided."
    );

const consentSchema = z.object({
    whatsappMessaging: z.boolean(),
    progressPhotos: z.boolean(),
    healthData: z.boolean(),

    preferredSendTime: timeSchema.optional()
})
    .strict()
    .superRefine((data, ctx) => {
        if (
            !data.whatsappMessaging &&
            data.preferredSendTime
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["preferredSendTime"],
                message: "A preferred send time requires WhatsApp consent."
            });
        }
    });

export const registerMemberSchema = z.object({
    fullName: textSchema(150),

    whatsappNumberE164: phoneSchema,

    joiningDate: dateOnlySchema,

    dateOfBirth: dateOnlySchema.nullable().optional(),
    ageYears: z.number().int().min(1).max(119).nullable().optional(),

    heightCm: measurementSchema(50, 250).nullable().optional(),

    initialWeightKg: measurementSchema(20, 500)
        .nullable()
        .optional(),

    activeFitnessGoal: z.enum([
        "MUSCLE_GAIN",
        "FAT_LOSS",
        "WEIGHT_GAIN"
    ]),

    fitnessLevel: z.enum([
        "BEGINNER",
        "INTERMEDIATE",
        "ADVANCED"
    ]).default("BEGINNER"),

    foodPreference: z.enum([
        "VEG",
        "NON_VEG"
    ]),

    subscriptionStartDate: dateOnlySchema.optional(),
    subscriptionEndDate: dateOnlySchema.nullable().optional(),

    // API accepts the Trainer profile ID, not users.id.
    assignedTrainerId: z.string().uuid().nullable().optional(),

    consents: consentSchema,

    healthData: healthDataSchema.optional()
})
    .strict()
    .superRefine((data, ctx) => {
        const startDate =
            data.subscriptionStartDate ?? data.joiningDate;

        if (
            data.subscriptionEndDate &&
            data.subscriptionEndDate < startDate
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["subscriptionEndDate"],
                message: "Subscription end date cannot precede its start date."
            });
        }

        if (
            data.dateOfBirth &&
            data.dateOfBirth > data.joiningDate
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["dateOfBirth"],
                message: "Date of birth cannot be after the joining date."
            });
        }

        if (data.dateOfBirth) {
            const birth = new Date(`${data.dateOfBirth}T00:00:00Z`);
            const reference = new Date(`${data.joiningDate}T00:00:00Z`);

            let calculatedAge =
                reference.getUTCFullYear() - birth.getUTCFullYear();

            if (
                reference.getUTCMonth() < birth.getUTCMonth() ||
                (
                    reference.getUTCMonth() === birth.getUTCMonth() &&
                    reference.getUTCDate() < birth.getUTCDate()
                )
            ) {
                calculatedAge--;
            }

            if (calculatedAge < 1 || calculatedAge >= 120) {
                ctx.addIssue({
                    code: "custom",
                    path: ["dateOfBirth"],
                    message: "Calculated age must be between 1 and 119."
                });
            }

            if (
                data.ageYears != null &&
                data.ageYears !== calculatedAge
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["ageYears"],
                    message: "Age does not match the supplied date of birth."
                });
            }
        }

        if (data.healthData && !data.consents.healthData) {
            ctx.addIssue({
                code: "custom",
                path: ["consents", "healthData"],
                message: "Health data requires explicit health-data consent."
            });
        }
    });