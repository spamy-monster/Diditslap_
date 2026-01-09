
import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import dotenv from 'dotenv';
import Razorpay from 'razorpay';
import crypto from 'crypto';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Debug Middleware: Log all requests
// Session Tracking Middleware
app.use((req, res, next) => {
  console.log(`🔹 ${req.method} ${req.url}`);

  // Track activity if user ID is present
  const userId = req.headers['x-user-id'];
  if (userId) {
    // Update the user's latest session
    // We throttle this implicitly by efficient DB writes, or rely on fast updates. 
    // For now, update on every request for accuracy as requested.
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    pool.execute('UPDATE user_sessions SET lastActive = ? WHERE userId = ? ORDER BY startTime DESC LIMIT 1', [now, userId])
      .catch(err => console.error("Session Update Error:", err.message));
  }
  next();
});

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret'
});

// MySQL Connection Pool Configuration
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'diditslap_db',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Aiven (and other cloud DBs) require SSL
  ssl: process.env.DB_SSL === 'true' ? {
    rejectUnauthorized: true,
    ca: process.env.DB_SSL_CA ? Buffer.from(process.env.DB_SSL_CA, 'base64').toString('ascii') : undefined
  } : undefined
});

// Test DB Connection
pool.getConnection()
  .then(conn => {
    console.log("✅ Database connected successfully");
    conn.release();
  })
  .catch(err => {
    console.error("❌ Database connection failed:", err.message);
  });

// --- AUTHENTICATION ROUTES ---

app.post('/api/auth/register', async (req, res) => {
  const { email, username, password, firstName, lastName } = req.body;
  try {
    const id = `u${Date.now()}`;
    // In a real app, hash password here
    await pool.execute(
      'INSERT INTO users (id, email, username, password, firstName, lastName, watchlist, personalSchedule, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, email, username, password, firstName, lastName, JSON.stringify([]), JSON.stringify([]), 'user']
    );

    // Create Session
    const sessId = crypto.randomUUID();
    await pool.execute('INSERT INTO user_sessions (id, userId) VALUES (?, ?)', [sessId, id]);

    res.status(201).json({ id, email, username, firstName, lastName, role: 'user', watchlist: [], personalSchedule: [] });
  } catch (error: any) {
    console.error("Register Error:", error);
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { emailOrUsername, password } = req.body;
  try {
    const [rows]: any = await pool.execute(
      'SELECT * FROM users WHERE email = ? OR username = ?',
      [emailOrUsername, emailOrUsername]
    );
    const user = rows[0];

    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Create Session
    const sessId = crypto.randomUUID();
    await pool.execute('INSERT INTO user_sessions (id, userId) VALUES (?, ?)', [sessId, user.id]);

    const { password: _, ...userWithoutPass } = user;
    res.json(userWithoutPass);
  } catch (error: any) {
    console.error("Login Error:", error);
    res.status(500).json({ message: 'Database connection failed' });
  }
});

// In-memory store for reset codes (demo only)
const resetCodes: { [email: string]: string } = {};

app.post('/api/auth/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    const [rows]: any = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    resetCodes[email] = code;

    // Log code to console as requested
    console.log("=========================================");
    console.log(`PASSWORD RESET CODE FOR ${email}: ${code}`);
    console.log("=========================================");

    res.json({ success: true, message: 'Verification code sent to console' });
  } catch (error) {
    res.status(500).json({ message: 'Error processing request' });
  }
});

app.post('/api/auth/verify-reset-code', (req, res) => {
  const { email, code } = req.body;
  if (resetCodes[email] && resetCodes[email] === code) {
    res.json({ success: true });
  } else {
    res.status(400).json({ message: 'Invalid or expired code' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  const { email, code, newPassword } = req.body;

  // Verify code again before resetting
  if (!resetCodes[email] || resetCodes[email] !== code) {
    return res.status(400).json({ message: 'Invalid code. Please try again.' });
  }

  try {
    await pool.execute(
      'UPDATE users SET password = ? WHERE email = ?',
      [newPassword, email]
    );

    // Clean up used code
    delete resetCodes[email];

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ message: 'Error resetting password' });
  }
});

app.get('/api/users', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT id, firstName, lastName, username, email, role, watchlist, premiumSince FROM users');
    res.json(rows);
  } catch (error) {
  }
});

// 3. Search Users (Must be before /:id)
app.get('/api/users/search', async (req, res) => {
  const { q } = req.query;
  console.log(`🔎 Searching for: "${q}"`);
  if (!q) return res.json([]);

  try {
    const [rows]: any = await pool.execute(
      `SELECT id, username, firstName, lastName, avatarUrl, role 
       FROM users 
       WHERE username LIKE ? OR firstName LIKE ? OR lastName LIKE ?
       LIMIT 10`,
      [`%${q}%`, `%${q}%`, `%${q}%`]
    );
    res.json(rows);
  } catch (error) {
    console.error("Search Users Error:", error);
    res.status(500).json({ message: 'Error searching users' });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const [rows]: any = await pool.execute('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    const user = rows[0];
    const { password: _, ...userWithoutPass } = user;
    res.json(userWithoutPass);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user' });
  }
});

app.put('/api/users/:userId/watchlist', async (req, res) => {
  const { userId } = req.params;
  const { watchlist } = req.body; // Array of movie IDs

  try {
    await pool.execute(
      'UPDATE users SET watchlist = ? WHERE id = ?',
      [JSON.stringify(watchlist), userId]
    );
    res.json({ success: true, watchlist });
  } catch (error) {
    console.error("Update Watchlist Error:", error);
    res.status(500).json({ message: 'Error updating watchlist' });
  }
});

app.put('/api/users/:userId/schedule', async (req, res) => {
  const { userId } = req.params;
  const { schedule } = req.body; // Array of PersonalScheduleItem

  try {
    await pool.execute(
      'UPDATE users SET personalSchedule = ? WHERE id = ?',
      [JSON.stringify(schedule), userId]
    );
    res.json({ success: true, schedule });
  } catch (error) {
    console.error("Update Schedule Error:", error);
    res.status(500).json({ message: 'Error updating schedule' });
  }
});

app.post('/api/schedule/create', async (req, res) => {
  const { userId, movieId, date, notes, invitedUsername } = req.body;

  try {
    // 1. Fetch Creator and Movie details
    const [creatorRows]: any = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const [movieRows]: any = await pool.execute('SELECT * FROM movies WHERE id = ?', [movieId]);

    if (creatorRows.length === 0 || movieRows.length === 0) {
      return res.status(404).json({ message: 'User or Movie not found' });
    }

    const creator = creatorRows[0];
    const movie = movieRows[0];
    const newEventId = `sch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const newEvent = {
      id: newEventId,
      movieId: movie.id,
      movieTitle: movie.title,
      posterUrl: movie.metadata?.posterUrl || '', // Handle potential missing metadata
      scheduledDate: date, // ISO string expected
      notes: notes || '',
      invitedBy: null as string | null
    };

    // 2. Handle Invitee if present
    let invitee = null;
    if (invitedUsername) {
      const [inviteeRows]: any = await pool.execute('SELECT * FROM users WHERE username = ?', [invitedUsername]);
      if (inviteeRows.length === 0) {
        return res.status(404).json({ message: `User '${invitedUsername}' not found` });
      }
      invitee = inviteeRows[0];
    }

    // 3. Update Creator's Schedule
    const creatorSchedule = creator.personalSchedule || []; // MySQL JSON might be auto-parsed by library or need JSON.parse depending on config. Assuming mysql2/wrapper returns array or formatted JSON.
    // If using mysql2 with stringified JSON:
    const creatorScheduleArr = typeof creatorSchedule === 'string' ? JSON.parse(creatorSchedule) : creatorSchedule;

    creatorScheduleArr.push(newEvent);

    await pool.execute(
      'UPDATE users SET personalSchedule = ? WHERE id = ?',
      [JSON.stringify(creatorScheduleArr), userId]
    );

    // 4. Update Invitee's Schedule
    if (invitee) {
      const inviteeSchedule = invitee.personalSchedule || [];
      const inviteeScheduleArr = typeof inviteeSchedule === 'string' ? JSON.parse(inviteeSchedule) : inviteeSchedule;

      inviteeScheduleArr.push({
        ...newEvent,
        notes: `Invited by ${creator.username}: ${notes}`,
        invitedBy: creator.username
      });

      await pool.execute(
        'UPDATE users SET personalSchedule = ? WHERE id = ?',
        [JSON.stringify(inviteeScheduleArr), invitee.id]
      );
    }

    res.json({ success: true, schedule: creatorScheduleArr });

  } catch (error: any) {
    console.error("Create Schedule Error:", error);
    res.status(500).json({ message: 'Error facilitating schedule: ' + error.message });
  }
});

// --- MOVIE ROUTES ---

// Helper to expand metadata
const expandMovie = (row: any) => {
  const { metadata, ...rest } = row;

  let parsedMeta = metadata;
  try {
    if (typeof metadata === 'string') {
      parsedMeta = JSON.parse(metadata);
    }
  } catch (e) {
    parsedMeta = {};
  }

  // Merge metadata top-level fields back into the object for the frontend
  const expanded = { ...rest, ...(parsedMeta || {}) };
  return {
    ...expanded,
    overallScore: Number(expanded.overallScore || 0),
    voteCount: Number(expanded.voteCount || 0),
    runtime: Number(expanded.runtime || 0),
    popularity: Number(expanded.popularity || 0)
  };
};

app.get('/api/movies', async (req, res) => {
  try {
    const [rows]: any = await pool.execute('SELECT * FROM movies');
    const movies = rows.map(expandMovie);
    res.json(movies);
  } catch (error) {
    console.error("Get Movies Error:", error);
    res.status(500).json({ message: 'Error fetching movies' });
  }
});

app.post('/api/movies', async (req, res) => {
  const movie = req.body;
  // Extract core fields, put everything else in metadata
  const { id, title, overview, overallScore, voteCount, ...rest } = movie;

  try {
    await pool.execute(
      'INSERT INTO movies (id, title, overview, overallScore, voteCount, metadata) VALUES (?, ?, ?, ?, ?, ?)',
      [id, title, overview, overallScore, voteCount, JSON.stringify(rest)]
    );
    res.status(201).json(movie);
  } catch (error: any) {
    console.error("Add Movie Error:", error);
    res.status(400).json({ message: 'Error adding movie' });
  }
});

app.put('/api/movies/:id', async (req, res) => {
  const { id } = req.params;
  const movie = req.body;
  const { title, overview, overallScore, voteCount, ...rest } = movie;

  try {
    await pool.execute(
      'UPDATE movies SET title=?, overview=?, overallScore=?, voteCount=?, metadata=? WHERE id=?',
      [title, overview, overallScore, voteCount, JSON.stringify(rest), id]
    );
    res.json(movie);
  } catch (error) {
    console.error("Update Movie Error:", error);
    res.status(500).json({ message: 'Error updating movie' });
  }
});

// 3. Get Trending Movies (Real Data: Last 7 Days)
app.get('/api/movies/trending', async (req, res) => {
  try {
    const date = new Date();
    date.setDate(date.getDate() - 7); // Last 7 Days
    const iso = date.toISOString().slice(0, 19).replace('T', ' ');

    // Fetch top 10 movies by view count in the last week
    // We LEFT JOIN and Filter properly to get the correct order
    const [rows]: any = await pool.execute(`
      SELECT m.*, COUNT(v.id) as weeklyViews
      FROM movies m
      LEFT JOIN movie_views v ON m.id = v.movieId AND v.timestamp >= ?
      GROUP BY m.id
      ORDER BY weeklyViews DESC, m.overallScore DESC
      LIMIT 10
    `, [iso]);

    const movies = rows.map(expandMovie);
    res.json(movies);
  } catch (error) {
    console.error("Get Trending Error:", error);
    res.status(500).json({ message: 'Error fetching trending movies' });
  }
});

// 4. Editor's Choice Routes
// 4. Editor's Choice Routes
app.get('/api/movies/editors-choice', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT m.*, ep.editorial_summary, ep.rank_order 
      FROM movies m
      JOIN editors_picks ep ON m.id = ep.movieId
      ORDER BY ep.rank_order ASC, ep.timestamp DESC
    `);
    // We need to attach the editorial data to the expanded movie object
    const movies = rows.map((row: any) => {
      const expanded = expandMovie(row);
      return {
        ...expanded,
        editorialSummary: row.editorial_summary,
        rankOrder: row.rank_order
      };
    });
    res.json(movies);
  } catch (error: any) {
    console.error("Get Editors Choice Error:", error);
    res.status(500).json({ message: 'Error fetching editors choice' });
  }
});

app.get('/api/movies/editors-choice/ids', async (req, res) => {
  try {
    const [rows]: any = await pool.execute('SELECT movieId FROM editors_picks');
    res.json(rows.map((r: any) => r.movieId));
  } catch (error) {
    res.status(500).json({ message: 'Error fetching ids' });
  }
});

app.post('/api/movies/editors-choice/:movieId', async (req, res) => {
  const { movieId } = req.params;
  try {
    // Default rank to 0 or max+1? Let's just default 0 for now.
    await pool.execute('INSERT IGNORE INTO editors_picks (movieId) VALUES (?)', [movieId]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Error adding to editors choice' });
  }
});

app.put('/api/movies/editors-choice/:movieId', async (req, res) => {
  const { movieId } = req.params;
  const { editorialSummary, rankOrder } = req.body;
  try {
    await pool.execute(
      'UPDATE editors_picks SET editorial_summary = ?, rank_order = ? WHERE movieId = ?',
      [editorialSummary, rankOrder, movieId]
    );
    res.json({ success: true });
  } catch (error) {
    console.error("Update Editor Choice Error:", error);
    res.status(500).json({ message: 'Error updating editor choice' });
  }
});

app.delete('/api/movies/editors-choice/:movieId', async (req, res) => {
  const { movieId } = req.params;
  try {
    await pool.execute('DELETE FROM editors_picks WHERE movieId = ?', [movieId]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Error removing from editors choice' });
  }
});

app.delete('/api/movies/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.execute('DELETE FROM movies WHERE id = ?', [id]);
    res.json({ success: true, message: 'Movie deleted' });
  } catch (error) {
    console.error("Delete Movie Error:", error);
    res.status(500).json({ message: 'Error deleting movie' });
  }
});

// --- REVIEW ROUTES ---

app.get('/api/reviews', async (req, res) => {
  // Optional: Get all reviews or filter
  try {
    const [rows] = await pool.execute('SELECT * FROM reviews ORDER BY timestamp DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews' });
  }
});

app.get('/api/reviews/:movieId', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(
      'SELECT * FROM reviews WHERE movieId = ? ORDER BY timestamp DESC',
      [req.params.movieId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews' });
  }
});

app.post('/api/reviews', async (req, res) => {
  const review = req.body;
  const { id, movieId, userId, userName, userRole, content, aspects, vibe, timestamp, likes } = review;

  try {
    // 1. Check if review already exists for this user and movie
    const [existingRows]: any = await pool.execute(
      'SELECT id FROM reviews WHERE movieId = ? AND userId = ?',
      [movieId, userId]
    );

    const mysqlTimestamp = new Date(timestamp).toISOString().slice(0, 19).replace('T', ' ');

    if (existingRows.length > 0) {
      // Update existing review
      console.log(`Updating existing review for movie ${movieId} by user ${userId}`);
      await pool.execute(
        'UPDATE reviews SET content=?, aspects=?, vibe=?, timestamp=?, likes=? WHERE id=?',
        [content, JSON.stringify(aspects), vibe, mysqlTimestamp, likes, existingRows[0].id]
      );
    } else {
      // Insert new review
      await pool.execute(
        'INSERT INTO reviews (id, movieId, userId, userName, userRole, content, aspects, vibe, timestamp, likes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, movieId, userId, userName, userRole, content, JSON.stringify(aspects), vibe, mysqlTimestamp, likes]
      );
    }

    // 2. Fetch ALL reviews for this movie to recalculate stats
    const [allReviews]: any = await pool.execute(
      'SELECT aspects, vibe FROM reviews WHERE movieId = ?',
      [movieId]
    );

    // 3. Calculate new aggregates
    let totalAspects = {
      story: 0, direction: 0, acting: 0, music: 0,
      cinematography: 0, emotionalImpact: 0, rewatchValue: 0
    };

    let vibeCounts = {
      slappedHard: 0, worthTheSlap: 0, softSlap: 0, missedTheSlap: 0
    };

    allReviews.forEach((r: any) => {
      // Aggregate Aspects
      // Note: r.aspects comes from DB as JSON object (auto-parsed by mysql2 or need manual parse if not)
      // If mysql2 is configured solely with 'rowsAsArray' (not default), checking type is safer.
      // But typically with pool.execute and default config, JSON columns are returned as objects.
      const rAspects = (typeof r.aspects === 'string') ? JSON.parse(r.aspects) : r.aspects;

      totalAspects.story += (rAspects.story || 0);
      totalAspects.direction += (rAspects.direction || 0);
      totalAspects.acting += (rAspects.acting || 0);
      totalAspects.music += (rAspects.music || 0);
      totalAspects.cinematography += (rAspects.cinematography || 0);
      totalAspects.emotionalImpact += (rAspects.emotionalImpact || 0);
      totalAspects.rewatchValue += (rAspects.rewatchValue || 0);

      // Aggregate Vibes
      const rVibe = r.vibe as keyof typeof vibeCounts;
      if (vibeCounts[rVibe] !== undefined) {
        vibeCounts[rVibe]++;
      }
    });

    const count = allReviews.length;
    const averageAspects = {
      story: Number((totalAspects.story / count).toFixed(1)),
      direction: Number((totalAspects.direction / count).toFixed(1)),
      acting: Number((totalAspects.acting / count).toFixed(1)),
      music: Number((totalAspects.music / count).toFixed(1)),
      cinematography: Number((totalAspects.cinematography / count).toFixed(1)),
      emotionalImpact: Number((totalAspects.emotionalImpact / count).toFixed(1)),
      rewatchValue: Number((totalAspects.rewatchValue / count).toFixed(1)),
    };

    // Calculate overall score (simple average of the aspects average)
    const aspectValues = Object.values(averageAspects);
    const overallScore = Number((aspectValues.reduce((a, b) => a + b, 0) / aspectValues.length).toFixed(1));

    // 4. Update the Movie Record
    // First, fetch the current movie metadata to merge (so we don't lose other fields like cast/crew)
    const [movieRows]: any = await pool.execute('SELECT metadata FROM movies WHERE id = ?', [movieId]);
    let currentMetadata = {};
    if (movieRows.length > 0) {
      const mRow = movieRows[0];
      currentMetadata = (typeof mRow.metadata === 'string') ? JSON.parse(mRow.metadata) : mRow.metadata;
    }

    // Update metadata with new stats
    const updatedMetadata = {
      ...currentMetadata,
      averageAspects,
      vibeCounts
    };

    // Update Query
    await pool.execute(
      'UPDATE movies SET overallScore = ?, voteCount = ?, metadata = ? WHERE id = ?',
      [overallScore, count, JSON.stringify(updatedMetadata), movieId]
    );

    res.status(201).json({
      review,
      updatedStats: {
        overallScore,
        voteCount: count,
        averageAspects,
        vibeCounts
      }
    });
  } catch (error) {
    console.error("Add Review Error:", error);
    res.status(400).json({ message: 'Error adding review' });
  }
});

app.delete('/api/reviews/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM reviews WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ message: 'Error deleting review' });
  }
});

// --- DISCUSSION ROUTES ---

app.get('/api/discussions', async (req, res) => {
  try {
    const [discussions]: any = await pool.execute('SELECT * FROM discussions ORDER BY timestamp DESC');

    for (let d of discussions) {
      const [comments]: any = await pool.execute('SELECT * FROM comments WHERE discussionId = ? ORDER BY timestamp ASC', [d.id]);
      d.comments = comments;
    }

    res.json(discussions);
  } catch (error) {
    console.error("Get Discussions Error:", error);
    res.status(500).json({ message: 'Error fetching discussions' });
  }
});

app.post('/api/discussions', async (req, res) => {
  const { id, movieId, userId, userName, title } = req.body;
  try {
    await pool.execute(
      'INSERT INTO discussions (id, movieId, userId, userName, title) VALUES (?, ?, ?, ?, ?)',
      [id, movieId, userId, userName, title]
    );
    res.status(201).json(req.body);
  } catch (error) {
    console.error("Add Discussion Error:", error);
    res.status(400).json({ message: 'Error creating discussion' });
  }
});

app.delete('/api/discussions/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM discussions WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Discussion deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting discussion' });
  }
});

// --- COMMENT ROUTES ---

app.post('/api/comments', async (req, res) => {
  const { id, discussionId, userId, userName, content } = req.body;
  try {
    await pool.execute(
      'INSERT INTO comments (id, discussionId, userId, userName, content) VALUES (?, ?, ?, ?, ?)',
      [id, discussionId, userId, userName, content]
    );
    res.status(201).json(req.body);
  } catch (error) {
    console.error("Add Comment Error:", error);
    res.status(400).json({ message: 'Error adding comment' });
  }
});

app.delete('/api/comments/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM comments WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Comment deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting comment' });
  }
});

// --- PAYMENT ROUTES ---

app.post('/api/payment/order', async (req, res) => {
  const { amount, currency = 'INR' } = req.body;

  const options = {
    amount: amount * 100, // amount in smallest currency unit (paise)
    currency,
    receipt: `receipt_${Date.now()}`
  };

  try {
    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (error: any) {
    console.error("Razorpay Order Error:", error);
    res.status(500).json({ message: 'Error creating order', error: error.message });
  }
});

app.post('/api/payment/verify', async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId } = req.body;

  const body = razorpay_order_id + "|" + razorpay_payment_id;

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(body.toString())
    .digest('hex');

  const isAuthentic = expectedSignature === razorpay_signature;

  if (isAuthentic) {
    // Payment successful, update user role
    try {
      await pool.execute(
        'UPDATE users SET role = ?, premiumSince = NOW() WHERE id = ?',
        ['premium', userId]
      );

      // Fetch updated user to return
      const [rows]: any = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
      const user = rows[0];
      const { password: _, ...userWithoutPass } = user;

      res.json({ success: true, user: userWithoutPass });
    } catch (error) {
      console.error("Payment Verification Error:", error);
      res.status(500).json({ message: 'Error updating user role' });
    }
  } else {
    res.status(400).json({ success: false, message: 'Invalid signature' });
  }
});

app.post('/api/payment/mock-upgrade', async (req, res) => {
  const { userId } = req.body;
  try {
    await pool.execute(
      'UPDATE users SET role = ?, premiumSince = NOW() WHERE id = ?',
      ['premium', userId]
    );
    // Fetch updated user to return
    const [rows]: any = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) return res.status(404).json({ message: 'User not found' });

    const user = rows[0];
    const { password: _, ...userWithoutPass } = user;
    res.json({ success: true, user: userWithoutPass });
  } catch (error: any) {
    console.error("Mock Upgrade Error:", error);
    res.status(500).json({ message: 'Error upgrading user', error: error.message });
  }
});



app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    console.error("Delete User Error:", error);
    res.status(500).json({ message: 'Error deleting user' });
  }
});

app.put('/api/users/:id/role', async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    let query = 'UPDATE users SET role = ? WHERE id = ?';
    let params: any[] = [role, id];

    if (role === 'user') {
      query = 'UPDATE users SET role = ?, premiumSince = NULL WHERE id = ?';
      params = [role, id];
    } else if (role === 'premium') {
      query = 'UPDATE users SET role = ?, premiumSince = NOW() WHERE id = ?';
      params = [role, id];
    }

    await pool.execute(query, params);

    const [rows]: any = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
    const { password: _, ...userWithoutPass } = rows[0];

    res.json({ success: true, user: userWithoutPass });
  } catch (error) {
    console.error("Update Role Error:", error);
    res.status(500).json({ message: 'Error updating user role' });
  }
});


// --- SOCIAL ROUTES ---

// 1. Follow/Unfollow User
app.post('/api/users/:id/follow', async (req, res) => {
  const { id: followingId } = req.params;
  const { followerId } = req.body;

  try {
    // Check if already following
    const [rows]: any = await pool.execute(
      'SELECT * FROM follows WHERE followerId = ? AND followingId = ?',
      [followerId, followingId]
    );

    if (rows.length > 0) {
      // Unfollow
      await pool.execute(
        'DELETE FROM follows WHERE followerId = ? AND followingId = ?',
        [followerId, followingId]
      );
      res.json({ success: true, isFollowing: false });
    } else {
      // Follow
      await pool.execute(
        'INSERT INTO follows (followerId, followingId) VALUES (?, ?)',
        [followerId, followingId]
      );
      res.json({ success: true, isFollowing: true });
    }
  } catch (error) {
    console.error("Follow Error:", error);
    res.status(500).json({ message: 'Error toggling follow' });
  }
});

// 2. Get Social Stats (Followers/Following)
app.get('/api/users/:id/social', async (req, res) => {
  const { id } = req.params;
  try {
    // Get Followers count
    const [followersRows]: any = await pool.execute(
      'SELECT COUNT(*) as count FROM follows WHERE followingId = ?',
      [id]
    );
    // Get Following count
    const [followingRows]: any = await pool.execute(
      'SELECT COUNT(*) as count FROM follows WHERE followerId = ?',
      [id]
    );

    // Check if current user follows this profile (optional, if query param provided)
    let isFollowing = false;
    const viewerId = req.query.viewerId;
    if (viewerId) {
      const [checkRows]: any = await pool.execute(
        'SELECT * FROM follows WHERE followerId = ? AND followingId = ?',
        [viewerId, id]
      );
      isFollowing = checkRows.length > 0;
    }

    res.json({
      followers: followersRows[0].count,
      following: followingRows[0].count,
      isFollowing
    });
  } catch (error) {
    console.error("Social Stats Error:", error);
    res.status(500).json({ message: 'Error fetching stats' });
  }
});

app.get('/api/users/:id/following', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows]: any = await pool.execute(
      `SELECT u.id, u.username, u.avatarUrl 
       FROM follows f
       JOIN users u ON f.followingId = u.id
       WHERE f.followerId = ?`,
      [id]
    );
    res.json(rows);
  } catch (error) {
    console.error("Following List Error:", error);
    res.status(500).json({ message: 'Error fetching following list' });
  }
});




// --- POST ROUTES ---

app.post('/api/posts', async (req, res) => {
  const { id, userId, content, movieId } = req.body;
  try {
    await pool.execute(
      'INSERT INTO social_posts (id, userId, content, movieId, timestamp, likes) VALUES (?, ?, ?, ?, NOW(), 0)',
      [id, userId, content, movieId || null]
    );
    res.status(201).json({ success: true });
  } catch (error) {
    console.error("Add Post Error:", error);
    res.status(400).json({ message: 'Error adding post' });
  }
});

app.delete('/api/posts/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM social_posts WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting post' });
  }
});

// --- ANALYTICS ROUTES ---

// --- ANALYTICS ROUTES ---

app.post('/api/movies/:id/view', async (req, res) => {
  try {
    const { id } = req.params;
    const viewId = crypto.randomUUID();

    // 1. Log individual view
    await pool.execute('INSERT INTO movie_views (id, movieId) VALUES (?, ?)', [viewId, id]);

    // 2. Keep the aggregate counter for easy display in tables
    await pool.execute('UPDATE movies SET pageViews = COALESCE(pageViews, 0) + 1 WHERE id = ?', [id]);

    res.json({ success: true });
  } catch (error) {
    console.error("View Track Error:", error);
    res.status(500).json({ success: false });
  }
});

app.get('/api/admin/analytics', async (req, res) => {
  try {
    // 1. User Growth (Timeframes)
    // Helper for growth queries
    const fetchGrowth = async (groupBy: string, intervalDay: number) => {
      // 1. Get base count (users before the start date)
      const [baseRows]: any = await pool.execute(
        `SELECT COUNT(*) as count FROM users WHERE createdAt < DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [intervalDay]
      );
      let runningTotal = baseRows[0].count;

      // 2. Get daily/hourly increments
      const [rows]: any = await pool.execute(`
            SELECT DATE_FORMAT(createdAt, ?) as date, COUNT(*) as inc 
            FROM users 
            WHERE createdAt >= DATE_SUB(NOW(), INTERVAL ? DAY)
            GROUP BY date
            ORDER BY date ASC
        `, [groupBy, intervalDay]);

      // 3. Transform to cumulative
      return rows.map((row: any) => {
        runningTotal += row.inc;
        return { date: row.date, count: runningTotal };
      });
    };

    const userGrowth = {
      day: await fetchGrowth('%Y-%m-%d %H:00', 1),   // Hourly for last 24h
      week: await fetchGrowth('%Y-%m-%d', 7),        // Daily for last 7d
      month: await fetchGrowth('%Y-%m-%d', 30),      // Daily for last 30d
      year: await fetchGrowth('%Y-%m', 365)          // Monthly for last year
    };

    // 2. Total Stats & Growth (MoM)
    const [totalUsersRows]: any = await pool.execute('SELECT COUNT(*) as count FROM users');
    const [premiumUsersRows]: any = await pool.execute('SELECT COUNT(*) as count FROM users WHERE role = "premium"');
    const [reviewsRows]: any = await pool.execute('SELECT COUNT(*) as count FROM reviews');
    const [discussionsRows]: any = await pool.execute('SELECT COUNT(*) as count FROM discussions');

    // --- Growth Calculation Helpers ---
    const getCountBefore = async (table: string, dateColumn: string, daysAgo: number) => {
      const [rows]: any = await pool.execute(
        `SELECT COUNT(*) as count FROM ${table} WHERE ${dateColumn} < DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [daysAgo]
      );
      return rows[0].count;
    };

    const getPremiumCountBefore = async (daysAgo: number) => {
      const [rows]: any = await pool.execute(
        `SELECT COUNT(*) as count FROM users WHERE role = 'premium' AND premiumSince < DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [daysAgo]
      );
      return rows[0].count;
    };

    const getActiveUsersBefore = async (startDaysAgo: number, endDaysAgo: number) => {
      // Count unique users active in that window using SQL date math
      const [rows]: any = await pool.execute(
        `SELECT COUNT(DISTINCT userId) as count FROM user_sessions 
         WHERE lastActive BETWEEN DATE_SUB(NOW(), INTERVAL ? DAY) AND DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [endDaysAgo, startDaysAgo]
      );
      return rows[0].count;
    };

    const calcGrowth = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / previous) * 100;
    };

    // Current Values
    const currentTotalUsers = totalUsersRows[0].count;
    const currentPremiumUsers = premiumUsersRows[0].count;

    // 3. Active Users (Last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const [activeUsersRows]: any = await pool.execute(
      'SELECT COUNT(DISTINCT userId) as count FROM user_sessions WHERE lastActive >= ?',
      [thirtyDaysAgo.toISOString().slice(0, 19).replace('T', ' ')]
    );
    const currentActiveUsers = activeUsersRows[0].count;

    // Previous Values (30 days ago)
    const prevTotalUsers = await getCountBefore('users', 'createdAt', 30);
    const prevPremiumUsers = await getPremiumCountBefore(30);
    const prevActiveUsers = await getActiveUsersBefore(30, 60);

    const growth = {
      totalUsers: calcGrowth(currentTotalUsers, prevTotalUsers),
      premiumUsers: calcGrowth(currentPremiumUsers, prevPremiumUsers),
      activeUsers: calcGrowth(currentActiveUsers, prevActiveUsers),
      revenue: calcGrowth(currentPremiumUsers * 1999, prevPremiumUsers * 1999) // ARR Growth follows Premium Growth
    };

    // 4. Genre Popularity (Based on Page VISITS)
    const [allMoviesRows]: any = await pool.execute('SELECT id, metadata FROM movies');
    const [allViewsRows]: any = await pool.execute('SELECT movieId FROM movie_views');

    const movieGenresMap = new Map();
    allMoviesRows.forEach((m: any) => {
      let g: string[] = [];
      try {
        const meta = (typeof m.metadata === 'string') ? JSON.parse(m.metadata) : m.metadata;
        if (meta && meta.genres) {
          if (Array.isArray(meta.genres)) g = meta.genres;
          else if (typeof meta.genres === 'string') g = meta.genres.split(',').map((s: string) => s.trim());
        }
      } catch (e) { }
      movieGenresMap.set(m.id, g);
    });

    const genreCounts: Record<string, number> = {};
    allViewsRows.forEach((v: any) => {
      const genres = movieGenresMap.get(v.movieId) || [];
      genres.forEach((g: string) => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      });
    });

    const topGenres = Object.entries(genreCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    // 5. Trending Movies (Timeframes: Day, Week, Month, Year)
    // Helper to fetch Top N viewed movies after a certain date
    const fetchTrending = async (days: number) => {
      const date = new Date();
      date.setDate(date.getDate() - days);
      const iso = date.toISOString().slice(0, 19).replace('T', ' ');

      const [rows]: any = await pool.execute(`
            SELECT m.title, COUNT(v.id) as views 
            FROM movie_views v
            JOIN movies m ON v.movieId = m.id
            WHERE v.timestamp >= ?
            GROUP BY v.movieId
            ORDER BY views DESC
            LIMIT 10
        `, [iso]);
      return rows;
    };

    const trending = {
      day: await fetchTrending(1),
      week: await fetchTrending(7),
      month: await fetchTrending(30),
      year: await fetchTrending(365)
    };

    // 6. Deep Engagement Metrics (Real Data)
    // 6. Deep Engagement Metrics (Real Data: Time Logs)
    const [timeStats]: any = await pool.execute(`SELECT AVG(durationSeconds) as avgTime FROM movie_time_logs`);
    const [totalVisits]: any = await pool.execute(`SELECT COUNT(*) as count FROM movie_views`);
    const [totalPosts]: any = await pool.execute(`SELECT COUNT(*) as count FROM social_posts`);

    // Avoid division by zero
    const totalU = totalUsersRows[0].count || 1;
    const avgTime = Math.round(timeStats[0].avgTime || 0);

    // Formating seconds to Xm Ys
    const m = Math.floor(avgTime / 60);
    const s = avgTime % 60;

    const engagement = {
      avgTime: `${m}m ${s}s`,
      avgMoviesVisited: (totalVisits[0].count / totalU).toFixed(1),
      avgSocialPosts: (totalPosts[0].count / totalU).toFixed(1)
    };

    res.json({
      growth: userGrowth,
      stats: {
        totalUsers: currentTotalUsers,
        premiumUsers: currentPremiumUsers,
        activeUsers: currentActiveUsers,
        totalReviews: reviewsRows[0].count,
        totalDiscussions: discussionsRows[0].count,
        revenue: currentPremiumUsers * 1999,
        growthPercent: growth
      },
      genres: topGenres,
      trending: trending,
      engagement: engagement
    });

  } catch (error: any) {
    console.error("Analytics Error:", error);
    res.status(500).json({ message: 'Error fetching analytics' });
  }
});



app.post('/api/posts/:id/like', async (req, res) => {
  const { id } = req.params;
  const { userId } = req.body; // Need userId to know WHO liked it

  if (!userId) return res.status(400).json({ message: 'UserId required' });

  try {
    // Check if already liked
    const [existing]: any = await pool.execute(
      'SELECT * FROM social_post_likes WHERE userId = ? AND postId = ?',
      [userId, id]
    );

    if (existing.length > 0) {
      // Unlike
      await pool.execute('DELETE FROM social_post_likes WHERE userId = ? AND postId = ?', [userId, id]);
      await pool.execute('UPDATE social_posts SET likes = GREATEST(likes - 1, 0) WHERE id = ?', [id]);
      res.json({ success: true, liked: false });
    } else {
      // Like
      await pool.execute('INSERT INTO social_post_likes (userId, postId) VALUES (?, ?)', [userId, id]);
      await pool.execute('UPDATE social_posts SET likes = likes + 1 WHERE id = ?', [id]);
      res.json({ success: true, liked: true });
    }
  } catch (error) {
    console.error("Like Error:", error);
    res.status(500).json({ message: 'Error toggling like' });
  }
});

app.get('/api/posts/:id/comments', async (req, res) => {
  try {
    const [comments]: any = await pool.execute(
      `SELECT c.*, u.username, u.avatarUrl 
             FROM social_post_comments c
             JOIN users u ON c.userId = u.id
             WHERE c.postId = ?
             ORDER BY c.timestamp ASC`,
      [req.params.id]
    );
    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching comments' });
  }
});

app.post('/api/posts/:id/comments', async (req, res) => {
  const { id } = req.params;
  const { userId, content } = req.body;
  const commentId = `pc_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  try {
    await pool.execute(
      'INSERT INTO social_post_comments (id, userId, postId, content, timestamp) VALUES (?, ?, ?, ?, NOW())',
      [commentId, userId, id, content]
    );
    // Return the full comment object with user details
    const [userRows]: any = await pool.execute('SELECT username, avatarUrl FROM users WHERE id = ?', [userId]);
    const user = userRows[0];

    res.status(201).json({
      id: commentId,
      userId,
      postId: id,
      content,
      timestamp: new Date(),
      username: user.username,
      avatarUrl: user.avatarUrl
    });
  } catch (error) {
    console.error("Comment Error:", error);
    res.status(500).json({ message: 'Error adding comment' });
  }
});

// 4. Social Feed (Reviews AND Posts)
app.get('/api/feed', async (req, res) => {
  const { userId } = req.query;
  console.log(`📡 Fetching feed for user: ${userId}`);
  if (!userId) return res.status(400).json({ message: 'UserId required' });

  try {
    // 1. Get reviews from followed users AND self (optional, usually feed includes self)
    // For reviews, we usually just show what others reviewed.
    const [reviews]: any = await pool.execute(
      `SELECT r.*, u.avatarUrl, 'review' as type 
       FROM reviews r
       JOIN follows f ON r.userId = f.followingId
       JOIN users u ON r.userId = u.id
       WHERE f.followerId = ?
       ORDER BY r.timestamp DESC
       LIMIT 20`,
      [userId]
    );

    // 2. Get posts from followed users AND CURRENT USER
    // Also join with likes to check if current user liked it
    const [posts]: any = await pool.execute(
      `SELECT p.*, u.username as userName, u.avatarUrl, 'post' as type,
         (SELECT COUNT(*) FROM social_post_likes spl WHERE spl.postId = p.id AND spl.userId = ?) as isLiked,
         (SELECT COUNT(*) FROM social_post_comments spc WHERE spc.postId = p.id) as commentCount
         FROM social_posts p
         JOIN users u ON p.userId = u.id
         WHERE p.userId = ? OR p.userId IN (SELECT followingId FROM follows WHERE followerId = ?)
         ORDER BY p.timestamp DESC
         LIMIT 20`,
      [userId, userId, userId]
    );

    // 3. Merge and Sort
    let feedItems = [...reviews, ...posts];
    feedItems.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    feedItems = feedItems.slice(0, 30); // Limit total items

    // 4. Enrich
    const enrichedFeed = await Promise.all(feedItems.map(async (item: any) => {
      try {
        // For reviews or posts about a movie
        if (item.movieId) {
          const [movieRows]: any = await pool.execute('SELECT title, metadata FROM movies WHERE id = ?', [item.movieId]);
          const movieTitle = movieRows[0]?.title || "Unknown Title";
          let posterUrl = null;
          if (movieRows[0]?.metadata) {
            try {
              const meta = typeof movieRows[0].metadata === 'string'
                ? JSON.parse(movieRows[0].metadata)
                : movieRows[0].metadata;
              posterUrl = meta.posterUrl;
            } catch (e) { /* ignore */ }
          }
          return { ...item, movieTitle, posterUrl };
        }
        return item;
      } catch (e) {
        return item;
      }
    }));

    res.json(enrichedFeed);
  } catch (error: any) {
    console.error("❌ Feed Error:", error.message, error.stack);
    res.status(500).json({ message: 'Error fetching feed: ' + error.message });
  }
});

app.post('/api/analytics/time', async (req, res) => {
  const { movieId, durationSeconds } = req.body;
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(200).json({ skipped: true });

  try {
    await pool.execute(
      'INSERT INTO movie_time_logs (userId, movieId, durationSeconds) VALUES (?, ?, ?)',
      [userId, movieId, durationSeconds]
    );
    res.json({ success: true });
  } catch (error) {
    console.error("Time Log Error:", error);
    res.status(500).json({ message: 'Error logging time' });
  }
});

const PORT = process.env.PORT || 5000;

// Only listen if running locally. In Vercel, this file is imported.
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
