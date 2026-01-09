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
    console.log("🚀 Updating Editor's Choice schema...");
    try {
        // Check if columns exist; if not, add them
        // easier to just run ALTER IGNORE or check catch, but let's try standard ALTER
        // We want to add editorial_summary and rank_order

        const [rows]: any = await pool.execute("SHOW COLUMNS FROM editors_picks LIKE 'editorial_summary'");
        if (rows.length === 0) {
            await pool.execute("ALTER TABLE editors_picks ADD COLUMN editorial_summary TEXT DEFAULT NULL");
            console.log("✅ Added 'editorial_summary' column.");
        } else {
            console.log("ℹ️ 'editorial_summary' column already exists.");
        }

        const [rows2]: any = await pool.execute("SHOW COLUMNS FROM editors_picks LIKE 'rank_order'");
        if (rows2.length === 0) {
            await pool.execute("ALTER TABLE editors_picks ADD COLUMN rank_order INT DEFAULT 0");
            console.log("✅ Added 'rank_order' column.");
        } else {
            console.log("ℹ️ 'rank_order' column already exists.");
        }

        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}

migrate();
