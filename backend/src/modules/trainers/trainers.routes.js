import { Router } from "express";

import {
    createTrainerController,
    listTrainersController,
    getTrainerController,
    updateTrainerController,
    updateTrainerStatusController
} from "./trainers.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";
import { authorize } from "../../middleware/authorize.middleware.js";

import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";

const router = Router();

// List Trainers
router.get(
    "/",
    authenticate,
    authorize("OWNER"),
    listTrainersController
);

// Create Trainer
router.post(
    "/",
    requireSameOrigin,
    authenticate,
    authorize("OWNER"),
    requireCsrf,
    createTrainerController
);

// Change Trainer status
router.patch(
    "/:id/status",
    requireSameOrigin,
    authenticate,
    authorize("OWNER"),
    requireCsrf,
    updateTrainerStatusController
);

// Update Trainer
router.patch(
    "/:id",
    requireSameOrigin,
    authenticate,
    authorize("OWNER"),
    requireCsrf,
    updateTrainerController
);

// Get Trainer details
router.get(
    "/:id",
    authenticate,
    authorize("OWNER"),
    getTrainerController
);

export default router;