import { Router } from "express";

const router = Router();

router.get("/health", (req, res) => {
    return res.status(200).json({
        success: true,
        service: "Gym Management API",
        status: "HEALTHY",
        timestamp: new Date().toISOString()
    });
});

export default router;