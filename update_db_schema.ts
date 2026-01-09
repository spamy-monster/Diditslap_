
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'admin',
    database: process.env.DB_NAME || 'diditslap_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function run() {
    try {
        console.log("Adding premiumSince column...");
        await pool.execute("ALTER TABLE users ADD COLUMN premiumSince DATETIME DEFAULT NULL;");
        console.log("Success!");
    } catch (e: any) {
        console.log("Error (might already exist):", e.message);
    }
    process.exit(0);
}

run();
