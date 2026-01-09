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

async function backfill() {
    console.log("🚀 Starting Backfill...");
    try {
        // 1. Add Columns if not exist (Raw SQL execution for simplicity in this script)
        try {
            await pool.execute("ALTER TABLE users ADD COLUMN createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
            console.log("✅ Added createdAt column");
        } catch (e: any) {
            if (!e.message.includes("Duplicate column")) console.error(e.message);
        }

        try {
            await pool.execute("ALTER TABLE users ADD COLUMN lastLogin TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
            console.log("✅ Added lastLogin column");
        } catch (e: any) {
            if (!e.message.includes("Duplicate column")) console.error(e.message);
        }

        // 2. Fetch all users
        const [users]: any = await pool.execute("SELECT id FROM users");
        console.log(`Found ${users.length} users to backfill.`);

        const now = new Date();
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(now.getFullYear() - 1);

        for (const u of users) {
            // Random date within last year
            const randomTime = oneYearAgo.getTime() + Math.random() * (now.getTime() - oneYearAgo.getTime());
            const randomDate = new Date(randomTime);
            const isoDate = randomDate.toISOString().slice(0, 19).replace('T', ' ');

            await pool.execute("UPDATE users SET createdAt = ? WHERE id = ?", [isoDate, u.id]);

            // Random last login within last month of created date (or later)
            const lastLogin = new Date(randomTime + Math.random() * (now.getTime() - randomTime));
            const isoLogin = lastLogin.toISOString().slice(0, 19).replace('T', ' ');

            await pool.execute("UPDATE users SET lastLogin = ? WHERE id = ?", [isoLogin, u.id]);
        }
        console.log("✅ Backfill Complete!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}

backfill();
