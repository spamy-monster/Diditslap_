
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'admin',
    database: process.env.DB_NAME || 'diditslap_db',
});

async function run() {
    try {
        const [rows]: any = await pool.execute('SELECT * FROM users WHERE email = ?', ['b@b']);
        console.log("User Data:", JSON.stringify(rows[0], null, 2));
    } catch (e) {
        console.error(e);
    }
    process.exit(0);
}
run();
