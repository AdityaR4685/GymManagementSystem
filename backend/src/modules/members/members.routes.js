import { Router } from "express";

import { registerMemberController } from "./members.controller.js";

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

export default router;