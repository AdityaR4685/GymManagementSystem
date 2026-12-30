import { Router } from "express";

import {
    createDietTemplateController,
    listDietTemplatesController,
    getDietTemplateController,
    updateDietTemplateController,
    archiveDietTemplateController
} from "./diet-templates.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";
import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";
import {
    requireTemplateManagementPermission
} from "../workout-templates/workout-template-permissions.middleware.js";

const router = Router();

router.use(authenticate, authorize("OWNER", "TRAINER"));

router.get("/", listDietTemplatesController);
router.get("/:id", getDietTemplateController);

router.post(
    "/",
    requireSameOrigin,
    requireCsrf,
    requireTemplateManagementPermission,
    createDietTemplateController
);

router.patch(
    "/:id",
    requireSameOrigin,
    requireCsrf,
    requireTemplateManagementPermission,
    updateDietTemplateController
);

router.patch(
    "/:id/archive",
    requireSameOrigin,
    requireCsrf,
    requireTemplateManagementPermission,
    archiveDietTemplateController
);

export default router;
