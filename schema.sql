-- Database Schema for Did It Slap?

CREATE DATABASE IF NOT EXISTS diditslap_db;
USE diditslap_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(255) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL, -- Stored as plaintext in this demo, hash in production!
  firstName VARCHAR(100),
  lastName VARCHAR(100),
  role ENUM('user', 'premium', 'admin') DEFAULT 'user',
  watchlist JSON, -- Storing array of movie IDs
  personalSchedule JSON, -- Storing schedule objects
  avatarUrl TEXT
);

-- 2. Movies Table
CREATE TABLE IF NOT EXISTS movies (
  id VARCHAR(255) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  overview TEXT,
  overallScore DECIMAL(3,1),
  voteCount INT DEFAULT 0,
  metadata JSON -- Stores extensive detailed fields (aspects, cast, crew, production, etc.)
);

-- 3. Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
  id VARCHAR(255) PRIMARY KEY,
  movieId VARCHAR(255) NOT NULL,
  userId VARCHAR(255) NOT NULL,
  userName VARCHAR(255),
  userRole VARCHAR(50),
  content TEXT,
  aspects JSON,
  vibe VARCHAR(50),
  timestamp DATETIME,
  likes INT DEFAULT 0,
  isVerifyUser BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (movieId) REFERENCES movies(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

-- Initial Admin User (Password: admin)
-- Replace with hashed password in production
INSERT IGNORE INTO users (id, email, username, password, firstName, lastName, role, watchlist, personalSchedule, avatarUrl) 
VALUES ('a1', 'admin@diditslap.com', 'admin', 'admin', 'Admin', 'User', 'admin', '[]', '[]', 'https://ui-avatars.com/api/?name=Admin+User&background=ef4444&color=fff');
