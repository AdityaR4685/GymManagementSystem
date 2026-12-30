import { db } from "../../prisma/db.js";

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
