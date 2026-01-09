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
    console.log("🛠️ Fixing Editor's Choice table...");
    try {
        // Drop existing table to ensure clean slate
        await pool.execute('DROP TABLE IF EXISTS editors_picks');
        console.log("🗑️ Dropped old table.");

        const createTableQuery = `
      CREATE TABLE editors_picks (
        movieId VARCHAR(255) PRIMARY KEY,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (movieId) REFERENCES movies(id) ON DELETE CASCADE
      )
    `;

        await pool.execute(createTableQuery);
        console.log("✅ 'editors_picks' table recreated with correct schema.");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}

migrate();
