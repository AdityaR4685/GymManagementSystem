import { Router } from "express";

import {
    getWorkoutAssignmentController,
    updateWorkoutAssignmentController,
    updateWorkoutAssignmentDayController,
    completeBeginnerController
} from "./workout-assignments.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";
import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";

const router = Router();

router.use(authenticate, authorize("OWNER", "TRAINER"));

router.get("/:id", getWorkoutAssignmentController);

router.put(
    "/:id",
    requireSameOrigin,
    requireCsrf,
    updateWorkoutAssignmentController
);

router.patch(
    "/:id",
    requireSameOrigin,
    requireCsrf,
    updateWorkoutAssignmentController
);

router.patch(
    "/:id/days/:dayNumber",
    requireSameOrigin,
    requireCsrf,
    updateWorkoutAssignmentDayController
);

router.post(
    "/:id/complete-beginner",
    requireSameOrigin,
    requireCsrf,
    completeBeginnerController
);

export default router;
