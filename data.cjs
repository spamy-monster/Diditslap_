require("dotenv").config();
const axios = require("axios");
const mysql = require("mysql2/promise");
const https = require("https");

/* =====================
   CONFIG
===================== */
const TMDB = "https://api.themoviedb.org/3";

const START_YEAR = Number(process.env.START_YEAR || 2024);
const END_YEAR = Number(process.env.END_YEAR || 2026);

// Parallelism
const MONTH_CONCURRENCY = 2;
const PAGE_CONCURRENCY = 4;
const DETAIL_CONCURRENCY = 8;

const BATCH_SIZE = 300;
const MAX_RETRIES = 4;

const agent = new https.Agent({ keepAlive: true });

const fallbackPosterUrl =
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRoWcWg0E8pSjBNi0TtiZsqu8uD2PAr_K11DA&s";
const fallbackBackdropUrl =
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRoWcWg0E8pSjBNi0TtiZsqu8uD2PAr_K11DA&s";

/* =====================
   UTILITIES
===================== */
const sleep = ms => new Promise(r => setTimeout(r, ms));

function generateMonths(startYear, endYear) {
    const months = [];
    for (let year = startYear; year <= endYear; year++) {
        for (let month = 0; month < 12; month++) {
            const start = new Date(Date.UTC(year, month, 1));
            const end = new Date(Date.UTC(year, month + 1, 0));
            months.push({
                label: `${start.toLocaleString("en", { month: "long" })} ${year}`,
                start: start.toISOString().slice(0, 10),
                end: end.toISOString().slice(0, 10)
            });
        }
    }
    return months;
}

/* =====================
   ASYNC POOL
===================== */
async function asyncPool(limit, items, fn) {
    const executing = [];
    const results = [];

    for (const item of items) {
        const p = Promise.resolve().then(() => fn(item));
        results.push(p);

        if (limit <= items.length) {
            const e = p.then(() => executing.splice(executing.indexOf(e), 1));
            executing.push(e);
            if (executing.length >= limit) {
                await Promise.race(executing);
            }
        }
    }
    return Promise.all(results);
}

/* =====================
   TMDB CLIENT
===================== */
async function tmdbGet(url, params) {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            const res = await axios.get(url, {
                httpsAgent: agent,
                timeout: 10000,
                params
            });
            return res.data;
        } catch (err) {
            if (err.response?.status === 429 && attempt < MAX_RETRIES) {
                await sleep(1200 * attempt);
                continue;
            }
            if (attempt === MAX_RETRIES) throw err;
        }
    }
}

/* =====================
   DB UPSERT (IMPORTANT)
===================== */
async function insertBatch(db, rows) {
    if (!rows.length) return;

    const sql = `
    INSERT INTO movies
      (id, title, overview, overallScore, voteCount, metadata)
    VALUES ?
    ON DUPLICATE KEY UPDATE
      title = VALUES(title),
      overview = VALUES(overview),
      voteCount = VALUES(voteCount),
      metadata = VALUES(metadata);
  `;

    try {
        const [result] = await db.query(sql, [rows]);
        console.log(
            `✅ Rows processed: ${rows.length} | DB affected: ${result.affectedRows}`
        );
    } catch (err) {
        console.error("❌ DB ERROR:", err.sqlMessage);
    }
}

/* =====================
   MAIN
===================== */
async function run() {
    console.log(`🚀 TMDB IMPORT ${START_YEAR} → ${END_YEAR}`);

    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    const months = generateMonths(START_YEAR, END_YEAR);

    await asyncPool(MONTH_CONCURRENCY, months, async month => {
        console.log(`\n📅 ${month.label}`);

        let firstPage;
        try {
            firstPage = await tmdbGet(`${TMDB}/discover/movie`, {
                api_key: process.env.TMDB_API_KEY,
                "primary_release_date.gte": month.start,
                "primary_release_date.lte": month.end,
                with_origin_country: "IN",
                page: 1
            });
        } catch {
            return;
        }

        if (!firstPage?.results?.length) return;

        const totalPages = Math.min(firstPage.total_pages, 50);
        const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

        const allMovies = [];

        await asyncPool(PAGE_CONCURRENCY, pages, async page => {
            const data =
                page === 1
                    ? firstPage
                    : await tmdbGet(`${TMDB}/discover/movie`, {
                        api_key: process.env.TMDB_API_KEY,
                        "primary_release_date.gte": month.start,
                        "primary_release_date.lte": month.end,
                        with_origin_country: "US",
                        page
                    });

            allMovies.push(...(data.results || []));
        });

        console.log(`📦 ${allMovies.length} movies fetched`);

        const rows = [];

        await asyncPool(DETAIL_CONCURRENCY, allMovies, async m => {
            let details;
            try {
                details = await tmdbGet(`${TMDB}/movie/${m.id}`, {
                    api_key: process.env.TMDB_API_KEY
                });
            } catch {
                return;
            }

            const metadata = {
                tmdbId: String(m.id),
                genres: details?.genres?.map(g => g.name) || [],
                runtime: details?.runtime || null,
                language: details?.original_language || null,
                country: details?.production_countries?.[0]?.name || null,
                posterUrl: details?.poster_path
                    ? `https://image.tmdb.org/t/p/w500${details.poster_path}`
                    : fallbackPosterUrl,
                backdropUrl: details?.backdrop_path
                    ? `https://image.tmdb.org/t/p/original${details.backdrop_path}`
                    : fallbackBackdropUrl,
                releaseDate: details?.release_date || null,
                popularity: Math.round(details?.popularity || 0)
            };

            rows.push([
                `tmdb_${m.id}`,
                details?.title || m.title || null,
                details?.overview || null,
                0, // overallScore controlled by app
                details?.vote_count || 0,
                JSON.stringify(metadata)
            ]);
        });

        for (let i = 0; i < rows.length; i += BATCH_SIZE) {
            await insertBatch(db, rows.slice(i, i + BATCH_SIZE));
        }
    });

    await db.end();
    console.log("\n🏁 IMPORT COMPLETE");
}

run().catch(err => {
    console.error("❌ FATAL ERROR:", err.message);
});
