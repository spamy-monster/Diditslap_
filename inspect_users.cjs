
require("dotenv").config();
const mysql = require("mysql2/promise");

async function run() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    const [rows] = await db.query("SELECT id, username, firstName, lastName FROM users LIMIT 20");
    console.log("Users in DB:", rows);
    await db.end();
}

run().catch(console.error);
