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
    console.log("🚀 Starting PageView Migration...");
    try {
        // 1. Add Column
        try {
            await pool.execute("ALTER TABLE movies ADD COLUMN pageViews INT DEFAULT 0");
            console.log("✅ Added pageViews column");
        } catch (e: any) {
            if (!e.message.includes("Duplicate column")) console.error(e.message);
        }

        // 2. Backfill with random data (Simulate trending)
        const [movies]: any = await pool.execute("SELECT id FROM movies");
        console.log(`Found ${movies.length} movies to backfill.`);

        for (const m of movies) {
            // Skew distribution: Some movies are viral
            const isViral = Math.random() > 0.8;
            const views = isViral
                ? Math.floor(Math.random() * 5000) + 1000
                : Math.floor(Math.random() * 500);

            await pool.execute("UPDATE movies SET pageViews = ? WHERE id = ?", [views, m.id]);
        }
        console.log("✅ Backfill Complete!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}

migrate();
