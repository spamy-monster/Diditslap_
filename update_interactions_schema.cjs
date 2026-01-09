
require("dotenv").config();
const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

async function run() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        multipleStatements: true
    });

    const sql = fs.readFileSync(path.join(__dirname, "setup_social_interactions.sql"), "utf8");
    await db.query(sql);
    console.log("Social interactions schema applied.");
    await db.end();
}

run().catch(console.error);
