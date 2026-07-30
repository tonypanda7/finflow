"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const node_http_1 = require("node:http");
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const auth_1 = __importDefault(require("./routes/auth"));
const transactionRoutes_1 = __importDefault(require("./routes/transactionRoutes"));
const bank_1 = __importDefault(require("./routes/bank"));
const smsServiceRouter_1 = __importDefault(require("./routes/smsServiceRouter"));
const SyncJobs_1 = require("./jobs/SyncJobs");
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const socket_io_1 = require("socket.io");
const analyticalRoutes_1 = __importDefault(require("./routes/analyticalRoutes"));
const goals_1 = __importDefault(require("./routes/goals"));
const bills_1 = __importDefault(require("./routes/bills"));
const jwt_1 = require("./utils/jwt");
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
const httpServer = (0, node_http_1.createServer)(app);
exports.io = new socket_io_1.Server(httpServer, {
    cors: { origin: '*', methods: ['POST', 'GET'] }
});
exports.io.use((socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        if (typeof token !== 'string') {
            return next(new Error('Authentication required'));
        }
        const { userId } = (0, jwt_1.verifyToken)(token);
        socket.data.userId = userId;
        next();
    }
    catch {
        next(new Error('Invalid authentication token'));
    }
});
exports.io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    socket.join(socket.data.userId);
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});
// Enable Helmet for security headers (relaxed CSP for local password reset scripts)
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false,
}));
// Enable CORS for frontend and API client testing
app.use((0, cors_1.default)({
    origin: '*',
    credentials: true
}));
// Relaxed rate limiting for development authentication testing
const authLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // up to 100 requests per 15 mins per IP
    message: { message: 'Too many authentication attempts. Please try again later.' }
});
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});
app.use(express_1.default.json({ limit: '5mb' }));
app.use(express_1.default.urlencoded({ limit: '5mb', extended: true }));
app.use('/api/auth', authLimiter, auth_1.default);
app.use('/api/transaction', transactionRoutes_1.default);
app.use('/api/bankaccounts', bank_1.default);
app.use('/api/sms', smsServiceRouter_1.default);
app.use('/api/user', userRoutes_1.default);
app.use('/api/analytics', analyticalRoutes_1.default);
app.use('/api/goals', goals_1.default);
app.use('/api/bills', bills_1.default);
(0, SyncJobs_1.StartReviewNotification)();
(0, SyncJobs_1.StartBillReminders)();
app.get('/', (req, res) => {
    res.json({ message: "finflow api started" });
});
httpServer.listen(PORT, () => {
    console.log(`server running on port : ${PORT}`);
});
//# sourceMappingURL=index.js.map