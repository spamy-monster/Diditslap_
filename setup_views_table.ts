import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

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
    console.log("🚀 Setting up Views Table...");
    try {
        // Create Table
        await pool.execute(`
      CREATE TABLE IF NOT EXISTS movie_views (
        id VARCHAR(255) PRIMARY KEY,
        movieId VARCHAR(255) NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (movieId) REFERENCES movies(id) ON DELETE CASCADE
      )
    `);
        console.log("✅ movie_views table created.");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}

migrate();
