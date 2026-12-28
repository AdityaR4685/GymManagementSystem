import { Router } from "express";

import {
    listExerciseCategoriesController,
    listExercisesController,
    getExerciseController,
    createExerciseController,
    updateExerciseController,
    archiveExerciseController
} from "./exercises.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";
import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";

import {
    requireExerciseManagementPermission
} from "./exercise-permissions.middleware.js";

const router = Router();

router.use(authenticate, authorize("OWNER", "TRAINER"));

router.get("/categories", listExerciseCategoriesController);
router.get("/", listExercisesController);
router.get("/:id", getExerciseController);

router.post(
    "/",
    requireSameOrigin,
    requireCsrf,
    requireExerciseManagementPermission,
    createExerciseController
);

router.patch(
    "/:id",
    requireSameOrigin,
    requireCsrf,
    requireExerciseManagementPermission,
    updateExerciseController
);

router.patch(
    "/:id/archive",
    requireSameOrigin,
    requireCsrf,
    requireExerciseManagementPermission,
    archiveExerciseController
);

export default router;