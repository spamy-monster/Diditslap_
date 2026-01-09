
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'admin',
    database: process.env.DB_NAME || 'diditslap_db',
    multipleStatements: true
});

async function run() {
    try {
        const sql = fs.readFileSync('./setup_social.sql', 'utf8');
        await pool.query(sql);
        console.log("✅ Social Tables Created Successfully!");
    } catch (e: any) {
        console.error("❌ Error:", e.message);
    }
    process.exit(0);
}
run();
