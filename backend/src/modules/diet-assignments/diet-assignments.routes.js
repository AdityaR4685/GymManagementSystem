import { Router } from "express";

import {
    getDietAssignmentController,
    updateDietAssignmentController
} from "./diet-assignments.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";
import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";

const router = Router();

router.use(authenticate, authorize("OWNER", "TRAINER"));

router.get("/:id", getDietAssignmentController);

router.patch(
    "/:id",
    requireSameOrigin,
    requireCsrf,
    updateDietAssignmentController
);

export default router;
