import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import pinoHttp from "pino-http";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import gymSettingsRoutes from "./modules/gym-settings/gym-settings.routes.js";
import trainersRoutes from "./modules/trainers/trainers.routes.js";
import membersRoutes from "./modules/members/members.routes.js";
import exercisesRoutes from "./modules/exercises/exercises.routes.js";
import workoutTemplatesRoutes from "./modules/workout-templates/workout-templates.routes.js";
import workoutAssignmentsRoutes from "./modules/workout-assignments/workout-assignments.routes.js";
import dietTemplatesRoutes from "./modules/diet-templates/diet-templates.routes.js";
import dietAssignmentsRoutes from "./modules/diet-assignments/diet-assignments.routes.js";

import { notFoundHandler } from "./middleware/not-found.middleware.js";
import { errorHandler } from "./middleware/error-handler.middleware.js";

const app = express();

app.disable("x-powered-by");

// Security headers
app.use(helmet());

// Frontend access configuration
app.use(
    cors({
        origin: env.FRONTEND_ORIGIN,
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        allowedHeaders: [
            "Content-Type",
            "Authorization",
            "X-CSRF-Token"
        ]
    })
);

// HTTP request logging
app.use(
    pinoHttp({
        logger,
        serializers: {
            req(req) {
                return {
                    id: req.id,
                    method: req.method,
                    url: req.url?.split("?")[0]
                };
            }
        }
    })
);

// Request parsing
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// General API rate limiter
app.use(
    "/api/v1",
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 300,
        standardHeaders: true,
        legacyHeaders: false
    })
);

// API routes
app.use("/api/v1", healthRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/gym-settings", gymSettingsRoutes);
app.use("/api/v1/trainers", trainersRoutes);
app.use("/api/v1/members", membersRoutes);
app.use("/api/v1/exercises", exercisesRoutes);
app.use("/api/v1/workout-templates", workoutTemplatesRoutes);
app.use("/api/v1/workout-assignments", workoutAssignmentsRoutes);
app.use("/api/v1/diet-templates", dietTemplatesRoutes);
app.use("/api/v1/diet-assignments", dietAssignmentsRoutes);

// Handle unknown routes
app.use(notFoundHandler);

// Central error handler
app.use(errorHandler);

export default app;