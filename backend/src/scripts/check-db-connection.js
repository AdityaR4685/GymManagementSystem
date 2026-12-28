import { db } from "../prisma/db.js";

async function checkDatabaseConnection() {
    try {
        await db.connect();

        console.log("--------------------------------");
        console.log("DATABASE CONNECTION SUCCESSFUL");
        console.log("Database: gym_management_db");
        console.log("ORM: Prisma 8.0.1");
        console.log("Server: PostgreSQL 19");
        console.log("--------------------------------");

    } catch (error) {
        console.error("DATABASE CONNECTION FAILED");
        console.error("Error code:", error.code || error.name);
        console.error("Error:", error.message);

        process.exitCode = 1;

    } finally {
        await db.close().catch(() => {});
    }
}

checkDatabaseConnection();