import 'dotenv/config';
import prisma from './services/prisma';

async function main() {
  try {
    const users = await prisma.user.findMany();
    console.log("Users in database:", users);
  } catch (error) {
    console.error("Database connection/query error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
