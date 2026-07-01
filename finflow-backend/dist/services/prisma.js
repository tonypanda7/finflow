"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const pg_1 = __importDefault(require("pg"));
// Create a connection pool using the environment variable
const pool = new pg_1.default.Pool({ connectionString: process.env.DATABASE_URL });
// Instantiate the driver adapter
const adapter = new adapter_pg_1.PrismaPg(pool);
// Construct PrismaClient with the adapter
const prisma = new client_1.PrismaClient({ adapter });
exports.default = prisma;
//# sourceMappingURL=prisma.js.map