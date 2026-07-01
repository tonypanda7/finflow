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
const auth_1 = __importDefault(require("./routes/auth"));
const transactionRoutes_1 = __importDefault(require("./routes/transactionRoutes"));
const bank_1 = __importDefault(require("./routes/bank"));
const linkedEmail_1 = __importDefault(require("./routes/linkedEmail"));
const emailSyncJobs_1 = require("./jobs/emailSyncJobs");
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const socket_io_1 = require("socket.io");
const analyticalRoutes_1 = __importDefault(require("./routes/analyticalRoutes"));
const goals_1 = __importDefault(require("./routes/goals"));
const bills_1 = __importDefault(require("./routes/bills"));
const app = (0, express_1.default)();
const PORT = process.env.PORT;
const httpServer = (0, node_http_1.createServer)(app);
exports.io = new socket_io_1.Server(httpServer, {
    cors: { origin: '*', methods: ['POST', "GET"] }
});
exports.io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    socket.on('join', (userId) => {
        socket.join(userId);
    });
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});
app.use(express_1.default.json());
app.use('/api/auth', auth_1.default);
app.use('/api/transaction', transactionRoutes_1.default);
app.use('/api/bankaccounts', bank_1.default);
app.use('/api/linked-emails', linkedEmail_1.default);
app.use('/api/user', userRoutes_1.default);
app.use('/api/analytics', analyticalRoutes_1.default);
app.use('/api/goals', goals_1.default);
app.use('/api/bills', bills_1.default);
(0, emailSyncJobs_1.StartEmailSnyc)();
(0, emailSyncJobs_1.StartReviewNotification)();
(0, emailSyncJobs_1.StartBillReminders)();
app.get('/', (req, res) => {
    res.json({ message: "finflow api started" });
});
httpServer.listen(PORT, () => {
    console.log(`server running on port : ${PORT}`);
});
//# sourceMappingURL=index.js.map