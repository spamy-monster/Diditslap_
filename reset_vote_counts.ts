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
    console.log("🔄 Resetting Vote Counts to Internal Reviews Only...");
    try {
        // 1. Update voteCount to match the actual number of reviews in the 'reviews' table
        // This will set voteCount to 0 for movies with no reviews, and X for movies with X reviews.
        const [result]: any = await pool.execute(`
      UPDATE movies m 
      SET voteCount = (
        SELECT COUNT(*) 
        FROM reviews r 
        WHERE r.movieId = m.id
      )
    `);

        console.log(`✅ Updated vote counts. Affected rows: ${result.affectedRows}`);

        // Optional: Check if we should also reset overallScore?
        // User only asked for "reviews num". Leaving Score as is (TMDB score) is often desired for discovery.
        // So we assume seeded Score is fine, but seeded count was distracting.

        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}

migrate();
