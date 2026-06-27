"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.protect = void 0;
const jwt_1 = require("../utils/jwt");
const protect = (req, res, next) => {
    try {
        let token;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
        }
        else if (req.query && req.query.token) {
            token = req.query.token;
        }
        if (!token) {
            return res.status(401).json({ message: 'Token not Vaild!' });
        }
        const decode = (0, jwt_1.verifyToken)(token);
        req.userId = decode.userId;
        next();
    }
    catch (error) {
        res.status(500).json({ message: 'server error' });
    }
};
exports.protect = protect;
//# sourceMappingURL=authMiddleware.js.map