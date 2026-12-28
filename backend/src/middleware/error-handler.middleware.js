import { env } from "../config/env.js";

export function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    const requestedStatus = Number(err.statusCode ?? err.status);

    const statusCode =
        Number.isInteger(requestedStatus) &&
        requestedStatus >= 400 &&
        requestedStatus <= 599
            ? requestedStatus
            : 500;

    req.log?.error(
        {
            errorName: err.name,
            statusCode
        },
        "Request failed"
    );

    return res.status(statusCode).json({
        success: false,
        error: {
            code: err.code || "REQUEST_ERROR",
            message:
                statusCode >= 500
                    ? "An unexpected server error occurred."
                    : err.message || "The request could not be processed.",

            ...(env.NODE_ENV === "development" && {
                details: err.message
            })
        }
    });
}