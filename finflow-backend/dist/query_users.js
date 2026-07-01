"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const prisma_1 = __importDefault(require("./services/prisma"));
async function main() {
    try {
        const users = await prisma_1.default.user.findMany();
        console.log("Users in database:", users);
    }
    catch (error) {
        console.error("Database connection/query error:", error);
    }
    finally {
        await prisma_1.default.$disconnect();
    }
}
main();
//# sourceMappingURL=query_users.js.map