export function authorize(...allowedRoles) {
    return function (req, res, next) {
        if (!req.auth) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "AUTH_REQUIRED",
                    message: "Authentication is required."
                }
            });
        }

        if (!allowedRoles.includes(req.auth.role)) {
            return res.status(403).json({
                success: false,
                error: {
                    code: "FORBIDDEN",
                    message: "You do not have permission to perform this action."
                }
            });
        }

        next();
    };
}