import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

// Create a connection pool using the environment variable
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// Instantiate the driver adapter
const adapter = new PrismaPg(pool);

// Construct PrismaClient with the adapter
const prisma = new PrismaClient({ adapter });

export default prisma;