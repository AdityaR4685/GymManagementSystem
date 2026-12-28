import { Router } from "express";

import {
    createWorkoutTemplateController,
    listWorkoutTemplatesController,
    getWorkoutTemplateController,
    updateWorkoutTemplateController,
    archiveWorkoutTemplateController
} from "./workout-templates.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";

import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";

import {
    requireTemplateManagementPermission
} from "./workout-template-permissions.middleware.js";

const router = Router();

router.use(authenticate, authorize("OWNER", "TRAINER"));

router.get("/", listWorkoutTemplatesController);
router.get("/:id", getWorkoutTemplateController);

router.post(
    "/",
    requireSameOrigin,
    requireCsrf,
    requireTemplateManagementPermission,
    createWorkoutTemplateController
);

router.patch(
    "/:id",
    requireSameOrigin,
    requireCsrf,
    requireTemplateManagementPermission,
    updateWorkoutTemplateController
);

router.patch(
    "/:id/archive",
    requireSameOrigin,
    requireCsrf,
    requireTemplateManagementPermission,
    archiveWorkoutTemplateController
);

export default router;