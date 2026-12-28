import { Router } from "express";

import {
    getGymSettingsController,
    updateGymSettingsController
} from "./gym-settings.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";

import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";

const router = Router();

// GET /api/v1/gym-settings
router.get(
    "/",
    authenticate,
    authorize("OWNER"),
    getGymSettingsController
);

// PATCH /api/v1/gym-settings
router.patch(
    "/",
    requireSameOrigin,
    authenticate,
    authorize("OWNER"),
    requireCsrf,
    updateGymSettingsController
);

export default router;