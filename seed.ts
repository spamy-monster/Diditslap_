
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
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Helper to generate random vibe counts (Inline from constants.ts)
const generateVibes = (total: number) => {
    return {
        slappedHard: Math.floor(total * 0.6),
        worthTheSlap: Math.floor(total * 0.25),
        softSlap: Math.floor(total * 0.1),
        missedTheSlap: Math.floor(total * 0.05),
    };
};

// Data directly embedded to avoid import resolution issues in standalone script
const INITIAL_MOVIES = [
    {
        id: '1',
        title: 'Inception',
        posterUrl: 'https://image.tmdb.org/t/p/w500/oYuLEt3zVCKqJCZVOSfD4KvyrTe.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/original/s3TBrRGB1jav7y4argnzGbW4kSF.jpg',
        overview: 'Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets is offered a chance to regain his old life as payment for a task considered to be impossible: "inception", the implantation of another person\'s idea into a target\'s subconscious.',
        releaseDate: '2010-07-15',
        genres: ['Sci-Fi', 'Action', 'Thriller'],
        runtime: 148,
        language: 'English',
        popularity: 98,
        director: 'Christopher Nolan',
        writer: 'Christopher Nolan',
        cast: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page', 'Tom Hardy'],
        crew: [],
        productionCompany: 'Syncopy',
        country: 'USA',
        ageRating: 'PG-13',
        trailerUrl: 'https://www.youtube.com/watch?v=YoHD9XEInc0',
        platforms: [
            { name: 'Netflix', url: 'https://www.netflix.com', logoUrl: 'https://image.tmdb.org/t/p/original/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg' },
            { name: 'Apple TV', url: 'https://tv.apple.com', logoUrl: 'https://image.tmdb.org/t/p/original/q6tl6Ib6X5FT80RMlcDbexIo4St.jpg' }
        ],
        averageAspects: {
            story: 0,
            direction: 0,
            acting: 0,
            music: 0,
            cinematography: 0,
            emotionalImpact: 0,
            rewatchValue: 0
        },
        vibeCounts: {
            slappedHard: 0,
            worthTheSlap: 0,
            softSlap: 0,
            missedTheSlap: 0
        },
        overallScore: 0,
        voteCount: 0
    },
    {
        id: '2',
        title: 'Parasite',
        posterUrl: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/original/hiKmpZMGZsrkA3cdce8a7DwyQP8.jpg',
        overview: 'All-unemployed Ki-taek\'s family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident.',
        releaseDate: '2019-05-30',
        genres: ['Thriller', 'Drama', 'Comedy'],
        runtime: 132,
        language: 'Korean',
        popularity: 92,
        director: 'Bong Joon-ho',
        writer: 'Bong Joon-ho',
        cast: ['Song Kang-ho', 'Lee Sun-kyun', 'Cho Yeo-jeong', 'Choi Woo-shik'],
        crew: [],
        productionCompany: 'Barunson E&A',
        country: 'South Korea',
        ageRating: 'R',
        trailerUrl: 'https://www.youtube.com/watch?v=5xH0HfJHsaY',
        platforms: [
            { name: 'Hulu', url: 'https://www.hulu.com', logoUrl: 'https://image.tmdb.org/t/p/original/zxbKcLar982Eg9go7SXRjGKqfRb.jpg' },
            { name: 'Max', url: 'https://www.max.com', logoUrl: 'https://image.tmdb.org/t/p/original/6Q3ZYBjQRN899lePzF6fV6fL2tM.jpg' }
        ],
        averageAspects: {
            story: 9.8,
            direction: 9.9,
            acting: 9.5,
            music: 8.5,
            cinematography: 9.2,
            emotionalImpact: 9.0,
            rewatchValue: 8.5
        },
        vibeCounts: generateVibes(5),
        overallScore: 9.2,
        voteCount: 15
    },
    {
        id: '3',
        title: 'Interstellar',
        posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniL6C8zYEFeuNCBJD3Ckg5.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/original/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg',
        overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.',
        releaseDate: '2014-11-05',
        genres: ['Sci-Fi', 'Drama', 'Adventure'],
        runtime: 169,
        language: 'English',
        popularity: 96,
        director: 'Christopher Nolan',
        writer: 'Jonathan Nolan',
        cast: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain', 'Michael Caine'],
        crew: [],
        productionCompany: 'Syncopy',
        country: 'USA',
        ageRating: 'PG-13',
        trailerUrl: 'https://www.youtube.com/watch?v=zSWdZVtXT7E',
        platforms: [
            { name: 'Prime Video', url: 'https://www.amazon.com/Prime-Video', logoUrl: 'https://image.tmdb.org/t/p/original/p3Z12gKq2qvJaUOMeKNU2WZkNcV.jpg' },
            { name: 'Paramount+', url: 'https://www.paramountplus.com', logoUrl: 'https://image.tmdb.org/t/p/original/fi83B1oztoS47xxcemFd8LxIzFq.jpg' }
        ],
        averageAspects: {
            story: 9.0,
            direction: 9.8,
            acting: 9.2,
            music: 10,
            cinematography: 10,
            emotionalImpact: 9.8,
            rewatchValue: 9.0
        },
        vibeCounts: generateVibes(5),
        overallScore: 9.5,
        voteCount: 18
    },
    {
        id: '4',
        title: 'Spirited Away',
        posterUrl: 'https://image.tmdb.org/t/p/w500/39wmItIWsg5sZMyRUKGnSxQbUgZ.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/original/bSXfU4dBzKChR1hZ6V70X7d3h7F.jpg',
        overview: 'A young girl, Chihiro, becomes trapped in a strange new world of spirits. When her parents undergo a mysterious transformation, she must call upon the courage she never knew she had to free her family.',
        releaseDate: '2001-07-20',
        genres: ['Animation', 'Family', 'Fantasy'],
        runtime: 125,
        language: 'Japanese',
        popularity: 88,
        director: 'Hayao Miyazaki',
        writer: 'Hayao Miyazaki',
        cast: ['Rumi Hiiragi', 'Miyu Irino', 'Mari Natsuki', 'Takashi Naito'],
        crew: [],
        productionCompany: 'Studio Ghibli',
        country: 'Japan',
        ageRating: 'PG',
        trailerUrl: 'https://www.youtube.com/watch?v=ByXuk9QqQkk',
        platforms: [
            { name: 'Max', url: 'https://www.max.com', logoUrl: 'https://image.tmdb.org/t/p/original/6Q3ZYBjQRN899lePzF6fV6fL2tM.jpg' }
        ],
        averageAspects: {
            story: 9.6,
            direction: 9.5,
            acting: 8.0,
            music: 9.5,
            cinematography: 10,
            emotionalImpact: 9.2,
            rewatchValue: 10
        },
        vibeCounts: generateVibes(5),
        overallScore: 9.4,
        voteCount: 9
    },
    {
        id: '5',
        title: 'The Dark Knight',
        posterUrl: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/original/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg',
        overview: 'Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets. The partnership proves to be effective, but they soon find themselves prey to a reign of chaos unleashed by a rising criminal mastermind known to the terrified citizens of Gotham as the Joker.',
        releaseDate: '2008-07-16',
        genres: ['Action', 'Crime', 'Drama'],
        runtime: 152,
        language: 'English',
        popularity: 99,
        director: 'Christopher Nolan',
        writer: 'Jonathan Nolan',
        cast: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart', 'Michael Caine'],
        crew: [],
        productionCompany: 'Syncopy',
        country: 'USA',
        ageRating: 'PG-13',
        trailerUrl: 'https://www.youtube.com/watch?v=EXeTwQWrcwY',
        platforms: [
            { name: 'Max', url: 'https://www.max.com', logoUrl: 'https://image.tmdb.org/t/p/original/6Q3ZYBjQRN899lePzF6fV6fL2tM.jpg' },
            { name: 'Netflix', url: 'https://www.netflix.com', logoUrl: 'https://image.tmdb.org/t/p/original/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg' }
        ],
        averageAspects: {
            story: 9.5,
            direction: 9.8,
            acting: 10,
            music: 9.5,
            cinematography: 9.0,
            emotionalImpact: 9.0,
            rewatchValue: 9.8
        },
        vibeCounts: generateVibes(5),
        overallScore: 9.5,
        voteCount: 22
    }
];

async function seed() {
    try {
        console.log("🌱 Starting database seed...");
        const connection = await pool.getConnection();
        console.log("✅ Connected to database.");

        for (const movie of INITIAL_MOVIES) {
            // Check if movie exists
            const [rows]: any = await connection.execute('SELECT id FROM movies WHERE id = ?', [movie.id]);

            if (rows.length === 0) {
                const { id, title, overview, overallScore, voteCount, ...rest } = movie;

                await connection.execute(
                    'INSERT INTO movies (id, title, overview, overallScore, voteCount, metadata) VALUES (?, ?, ?, ?, ?, ?)',
                    [id, title, overview, overallScore, voteCount, JSON.stringify(rest)]
                );
                console.log(`   + Added movie: ${title}`);
            } else {
                console.log(`   - Skipped existing: ${title}`);
            }
        }

        console.log("✨ Seeding completed successfully!");
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error("❌ Seeding failed:", error);
        process.exit(1);
    }
}

seed();
