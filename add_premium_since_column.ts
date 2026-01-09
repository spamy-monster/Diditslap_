import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'diditslap_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function migrate() {
    console.log("🚀 Adding premiumSince column to users table...");
    try {
        // 1. Add Column if not exists
        try {
            await pool.execute(`
          ALTER TABLE users 
          ADD COLUMN premiumSince DATETIME DEFAULT NULL
        `);
            console.log("✅ Column 'premiumSince' added.");
        } catch (err: any) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log("ℹ️ Column 'premiumSince' already exists.");
            } else {
                throw err;
            }
        }

        // 2. Backfill existing premium users
        // We use createdAt as a proxy for existing users since we didn't track it before.
        console.log("🔄 Backfilling existing premium users...");
        const [result]: any = await pool.execute(`
        UPDATE users 
        SET premiumSince = createdAt 
        WHERE role = 'premium' AND premiumSince IS NULL
    `);

        console.log(`✅ Backfilled ${result.affectedRows} users.`);
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}

migrate();
