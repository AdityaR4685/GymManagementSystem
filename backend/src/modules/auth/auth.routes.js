import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
    loginController,
    refreshController,
    logoutController,
    meController
} from "./auth.controller.js";

import { authenticate } from "../../middleware/authenticate.middleware.js";

import {
    requireSameOrigin,
    requireCsrf
} from "../../middleware/csrf.middleware.js";

const router = Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            code: "LOGIN_RATE_LIMITED",
            message: "Too many login attempts. Please try again later."
        }
    }
});

// POST /api/v1/auth/login
router.post(
    "/login",
    requireSameOrigin,
    loginLimiter,
    loginController
);

// POST /api/v1/auth/refresh
router.post(
    "/refresh",
    requireSameOrigin,
    requireCsrf,
    refreshController
);

// POST /api/v1/auth/logout
router.post(
    "/logout",
    requireSameOrigin,
    requireCsrf,
    logoutController
);

// GET /api/v1/auth/me
router.get(
    "/me",
    authenticate,
    meController
);

export default router;