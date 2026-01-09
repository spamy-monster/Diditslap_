
CREATE TABLE IF NOT EXISTS social_posts (
  id VARCHAR(255) PRIMARY KEY,
  userId VARCHAR(255) NOT NULL,
  content TEXT,
  movieId VARCHAR(255),
  likes INT DEFAULT 0,
  timestamp DATETIME,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

-- Basic indexes for performance
CREATE INDEX idx_posts_userId ON social_posts(userId);
CREATE INDEX idx_posts_timestamp ON social_posts(timestamp);
