import test from "node:test";
import assert from "node:assert/strict";

import {
    assignDietSchema,
    updateDietAssignmentSchema,
    listMemberDietAssignmentsQuerySchema
} from "../../src/modules/diet-assignments/diet-assignments.schemas.js";

import {
    formatDateInTimeZone,
    buildDietWarnings
} from "../../src/modules/diet-assignments/diet-assignments.service.js";

function validMeals() {
    return [
        { mealSlot: "BREAKFAST", foodItems: "Synthetic breakfast", sortOrder: 1 },
        { mealSlot: "LUNCH", foodItems: "Synthetic lunch", sortOrder: 2 },
        { mealSlot: "EVENING_SNACKS", foodItems: "Synthetic snack", sortOrder: 3 },
        { mealSlot: "DINNER", foodItems: "Synthetic dinner", sortOrder: 4 }
    ];
}

test("assignDietSchema accepts template cloning without meals", () => {
    const result = assignDietSchema.safeParse({
        sourceTemplateId: "00000000-0000-4000-8000-000000000001",
        startedAt: "2026-12-31"
    });
    assert.equal(result.success, true);
});

test("assignDietSchema rejects pure custom diet without planName or meals", () => {
    const result = assignDietSchema.safeParse({
        sourceTemplateId: null,
        startedAt: "2026-12-31"
    });
    assert.equal(result.success, false);
});

test("assignDietSchema accepts pure custom diet with valid meals", () => {
    const result = assignDietSchema.safeParse({
        sourceTemplateId: null,
        planName: "Custom Synthetic Plan",
        startedAt: "2026-12-31",
        meals: validMeals()
    });
    assert.equal(result.success, true);
});

test("assignDietSchema rejects protected ownership/assignment fields", () => {
    for (const field of [
        { assignedByUserId: "00000000-0000-4000-8000-000000000001" },
        { memberId: "00000000-0000-4000-8000-000000000001" },
        { versionNumber: 5 },
        { status: "SUPERSEDED" },
        { fitnessGoal: "FAT_LOSS" },
        { foodPreference: "NON_VEG" }
    ]) {
        const result = assignDietSchema.safeParse({
            sourceTemplateId: "00000000-0000-4000-8000-000000000001",
            startedAt: "2026-12-31",
            ...field
        });
        assert.equal(result.success, false);
    }
});

test("updateDietAssignmentSchema rejects empty body, createNewVersion switch, and invalid meal slots", () => {
    assert.equal(updateDietAssignmentSchema.safeParse({}).success, false);

    assert.equal(
        updateDietAssignmentSchema.safeParse({
            planName: "Updated Name",
            createNewVersion: false
        }).success,
        false
    );

    const badSlot = updateDietAssignmentSchema.safeParse({
        meals: validMeals().map((m, i) =>
            i === 0 ? { ...m, mealSlot: "SUPPER" } : m
        )
    });
    assert.equal(badSlot.success, false);
});

test("listMemberDietAssignmentsQuerySchema applies defaults and rejects invalid limit", () => {
    const parsed = listMemberDietAssignmentsQuerySchema.parse({});
    assert.equal(parsed.limit, 50);
    assert.equal(parsed.offset, 0);
    assert.equal(parsed.includeMeals, true);
    assert.equal(
        listMemberDietAssignmentsQuerySchema.safeParse({ limit: 500 }).success,
        false
    );
});

test("formatDateInTimeZone resolves UTC/local midnight boundary accurately", () => {
    // 2026-12-31 20:00 UTC is 2027-01-01 01:30 IST (Asia/Kolkata, UTC+5:30)
    const utcLateEvening = new Date("2026-12-31T20:00:00.000Z");
    assert.equal(formatDateInTimeZone(utcLateEvening, "UTC"), "2026-12-31");
    assert.equal(formatDateInTimeZone(utcLateEvening, "Asia/Kolkata"), "2027-01-01");

    // 2026-12-31 02:00 UTC is 2026-12-30 21:00 EST (America/New_York)
    const utcEarlyMorning = new Date("2026-12-31T02:00:00.000Z");
    assert.equal(formatDateInTimeZone(utcEarlyMorning, "Asia/Kolkata"), "2026-12-31");
    assert.equal(formatDateInTimeZone(utcEarlyMorning, "America/New_York"), "2026-12-30");
});

test("formatDateInTimeZone rejects invalid timezone and invalid date", () => {
    assert.throws(() => formatDateInTimeZone(new Date(), "Mars/Olympus_Mons"));
    assert.throws(() => formatDateInTimeZone(new Date(), ""));
    assert.throws(() => formatDateInTimeZone(new Date("not-a-date"), "Asia/Kolkata"));
});

test("buildDietWarnings emits warnings for all seven health fields when consented", () => {
    const member = { foodPreference: "VEG" };
    const cases = [
        [{ hasDiabetes: true }, "DIABETES_RECORDED"],
        [{ hasBloodPressureIssue: true }, "BLOOD_PRESSURE_RECORDED"],
        [{ allergies: "Synthetic allergy" }, "ALLERGY_RECORDED"],
        [{ dietaryRestrictions: "Synthetic dietary note" }, "DIETARY_RESTRICTION_RECORDED"],
        [{ healthRestrictions: "Synthetic health note" }, "HEALTH_RESTRICTION_RECORDED"],
        [{ otherHealthConditions: "Synthetic condition" }, "OTHER_HEALTH_CONDITION_RECORDED"],
        [{ trainerObservations: "Synthetic observation" }, "TRAINER_OBSERVATION_RECORDED"]
    ];

    for (const [override, expectedCode] of cases) {
        const healthContext = {
            status: "AVAILABLE",
            hasConsent: true,
            consentStatus: "GRANTED",
            record: {
                hasDiabetes: false,
                hasBloodPressureIssue: false,
                allergies: null,
                dietaryRestrictions: null,
                healthRestrictions: null,
                otherHealthConditions: null,
                trainerObservations: null,
                ...override
            }
        };

        const warnings = buildDietWarnings({ member, healthContext });
        assert.deepEqual(warnings.map(w => w.code), [expectedCode]);
    }
});

test("buildDietWarnings suppresses health warnings without valid consent", () => {
    const member = { foodPreference: "VEG" };

    const missing = buildDietWarnings({
        member,
        healthContext: {
            status: "CONSENT_REQUIRED",
            hasConsent: false,
            consentStatus: "REVOKED",
            record: null
        }
    });
    assert.deepEqual(missing, []);
});

test("buildDietWarnings checks sourceTemplate and assignment foodPreference without duplicating", () => {
    const member = { foodPreference: "VEG" };
    const healthContext = { status: "NOT_RECORDED", hasConsent: true, consentStatus: "GRANTED", record: null };

    const fromSource = buildDietWarnings({
        member,
        sourceTemplate: { foodPreference: "NON_VEG" },
        assignment: { foodPreference: "NON_VEG" },
        healthContext
    });
    assert.deepEqual(fromSource.map(w => w.code), ["FOOD_PREFERENCE_MISMATCH"]);

    const fromAssignment = buildDietWarnings({
        member,
        sourceTemplate: null,
        assignment: { foodPreference: "NON_VEG" },
        healthContext
    });
    assert.deepEqual(fromAssignment.map(w => w.code), ["FOOD_PREFERENCE_MISMATCH"]);
});
