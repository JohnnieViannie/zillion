-- Run once on the live database before deploying the PHP/site changes.

ALTER TABLE users
  ADD COLUMN withdraw_cycle ENUM('april','october') NOT NULL DEFAULT 'october';

CREATE TABLE IF NOT EXISTS withdraw_schedule (
  cycle ENUM('april','october') NOT NULL PRIMARY KEY,
  opens_at DATETIME NULL,
  closes_at DATETIME NULL
);

INSERT IGNORE INTO withdraw_schedule (cycle) VALUES ('april'), ('october');
