import { Router } from "express";

import { registerMemberController } from "./members.controller.js";
import {
    assignWorkoutController,
    listMemberAssignmentsController
} from "../workout-assignments/workout-assignments.controller.js";
import {
    listCompatibleDietTemplatesController
} from "../diet-templates/diet-templates.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";

import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";

const router = Router();

// POST /api/v1/members
router.post(
    "/",
    requireSameOrigin,
    authenticate,
    authorize("OWNER", "TRAINER"),
    requireCsrf,
    registerMemberController
);

// GET /api/v1/members/:memberId/workout-assignments
router.get(
    "/:memberId/workout-assignments",
    authenticate,
    authorize("OWNER", "TRAINER"),
    listMemberAssignmentsController
);

// POST /api/v1/members/:memberId/workout-assignments
router.post(
    "/:memberId/workout-assignments",
    requireSameOrigin,
    authenticate,
    authorize("OWNER", "TRAINER"),
    requireCsrf,
    assignWorkoutController
);

// GET /api/v1/members/:memberId/diet-templates/compatible
router.get(
    "/:memberId/diet-templates/compatible",
    authenticate,
    authorize("OWNER", "TRAINER"),
    listCompatibleDietTemplatesController
);

export default router;