// Role check for routes restricted to a specific role.
// Reads the role from the "x-role" header (set automatically by the
// frontend's fetch patch — see frontend/app/components/ApiRoleHeader.tsx) with a
// fallback to req.body.role for callers that post it directly (e.g. curl/Postman).
// NOTE: this is a role check, not authentication — it trusts whatever role
// the caller claims. Fine for a class project; swap for real JWT/session
// auth before this ever sees real users.

// Change this one variable to switch modes:
//   'test'    -> role check is skipped, so you can hit every endpoint freely (Postman, etc.)
//   'enforce' -> role check is active (x-role header or body.role must match)
const MODE = 'test';

function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (MODE === 'test') {
            return next();
        }

        const role = req.headers['x-role'] || (req.body && req.body.role);

        if (!role || !allowedRoles.includes(role)) {
            return res.status(403).json({ error: `Access denied. Requires role: ${allowedRoles.join(' or ')}` });
        }

        next();
    };
}

module.exports = { requireRole };