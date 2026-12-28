import app from "./app.js";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

const server = app.listen(env.PORT, () => {
    logger.info(
        `Gym Management API running at http://localhost:${env.PORT}`
    );
});

function shutdown(signal) {
    logger.info({ signal }, "Shutting down server");

    server.close((error) => {
        if (error) {
            logger.error(error, "Error during shutdown");
            process.exit(1);
        }

        logger.info("HTTP server closed");
        process.exit(0);
    });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));