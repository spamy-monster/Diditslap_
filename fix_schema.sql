-- Patch to add missing personalSchedule column to users table
USE diditslap_db;

-- Add the column if it doesn't exist (using a safe approach for MySQL 8.0+)
-- If you are on an older version and this fails, simply run:
-- ALTER TABLE users ADD COLUMN personalSchedule JSON;

SET @dbname = DATABASE();
SET @tablename = "users";
SET @columnname = "personalSchedule";
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (column_name = @columnname)
  ) > 0,
  "SELECT 1",
  "ALTER TABLE users ADD COLUMN personalSchedule JSON;"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Re-run the Admin insert
INSERT IGNORE INTO users (id, email, username, password, firstName, lastName, role, watchlist, personalSchedule, avatarUrl) 
VALUES ('a1', 'admin@diditslap.com', 'admin', 'admin', 'Admin', 'User', 'admin', '[]', '[]', 'https://ui-avatars.com/api/?name=Admin+User&background=ef4444&color=fff');
