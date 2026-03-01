export const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized. Please login.' });
    }
    next();
};

export const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.session.userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized. Please login.' });
        }

        if (!roles.includes(req.session.role)) {
            return res.status(403).json({ success: false, message: 'Forbidden. Insufficient permissions.' });
        }

        next();
    };
};
