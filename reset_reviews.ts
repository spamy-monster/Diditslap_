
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
    multipleStatements: true
});

async function run() {
    try {
        console.log("🚀 connecting to database...");
        const connection = await pool.getConnection();

        console.log("🗑️  Deleting all reviews...");
        // Delete all reviews
        await connection.query('DELETE FROM reviews');

        console.log("🔄 Resetting movie stats...");
        // Reset movie stats to 0
        // We need to fetch all movies, parse their metadata, reset stats, and update
        const [movies]: any = await connection.query('SELECT id, metadata FROM movies');

        const zeroAspects = {
            story: 0, direction: 0, acting: 0, music: 0,
            cinematography: 0, emotionalImpact: 0, rewatchValue: 0
        };

        const zeroVibes = {
            slappedHard: 0, worthTheSlap: 0, softSlap: 0, missedTheSlap: 0
        };

        for (const movie of movies) {
            let metadata = {};
            if (movie.metadata) {
                metadata = (typeof movie.metadata === 'string') ? JSON.parse(movie.metadata) : movie.metadata;
            }

            const updatedMetadata = {
                ...metadata,
                averageAspects: zeroAspects,
                vibeCounts: zeroVibes
            };

            await connection.query(
                'UPDATE movies SET overallScore = 0, voteCount = 0, metadata = ? WHERE id = ?',
                [JSON.stringify(updatedMetadata), movie.id]
            );
        }

        console.log("✅ All reviews deleted and movie stats reset to zero.");
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error("❌ Reset failed:", error);
        process.exit(1);
    }
}

run();
