import "dotenv/config";

import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";

import contractJson from "./contract.json" with {
    type: "json"
};

const databaseUrl = process.env.APP_DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing from environment variables.");
}

const contract = contractFromJson(contractJson);

export const db = postgres({
    contract,
    url: databaseUrl,

    poolOptions: {
        max: 10,
        connectionTimeoutMillis: 5000,
        idleTimeoutMillis: 30000
    }
});