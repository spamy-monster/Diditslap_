
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Setup environment
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'diditslap_db',
    multipleStatements: true // Allow multi-statement queries
});

const sql = `
CREATE TABLE IF NOT EXISTS discussions (
  id VARCHAR(255) PRIMARY KEY,
  movieId VARCHAR(255) NOT NULL,
  userId VARCHAR(255) NOT NULL,
  userName VARCHAR(255),
  title VARCHAR(255) NOT NULL,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (movieId) REFERENCES movies(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comments (
  id VARCHAR(255) PRIMARY KEY,
  discussionId VARCHAR(255) NOT NULL,
  userId VARCHAR(255) NOT NULL,
  userName VARCHAR(255),
  content TEXT NOT NULL,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (discussionId) REFERENCES discussions(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);
`;

async function run() {
    try {
        console.log("🚀 Setting up discussion tables...");
        const connection = await pool.getConnection();
        await connection.query(sql);
        console.log("✅ Tables 'discussions' and 'comments' created successfully.");
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error("❌ Setup failed:", error);
        process.exit(1);
    }
}

run();
