CREATE TABLE IF NOT EXISTS "user" (
  "id" INTEGER NOT NULL,
  "license" TEXT NOT NULL UNIQUE,
  "last_seen" TIMESTAMP NOT NULL,
  PRIMARY KEY("id")
);
CREATE TABLE IF NOT EXISTS "user_tokens" (
  "user_id" INTEGER NOT NULL,
  "token" TEXT NOT NULL,
  "last_seen" TIMESTAMP NOT NULL,
  PRIMARY KEY("user_id", "token"),
  FOREIGN KEY ("user_id") REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "user_tokens_token" ON "user_tokens" ("token");
CREATE TABLE IF NOT EXISTS "user_bans" (
  "user_id" INTEGER NOT NULL,
  "reason" TEXT NULL,
  "banned_at" TIMESTAMP NOT NULL DEFAULT (unixepoch()),
  "expires_at" TIMESTAMP NULL,
  CHECK (
    "expires_at" IS NULL
    OR "expires_at" >= "banned_at"
  ),
  FOREIGN KEY ("user_id") REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "user_bans_user_id" ON "user_bans" ("user_id");
CREATE TABLE IF NOT EXISTS "character" (
  "id" INTEGER NOT NULL,
  "user_id" INTEGER NOT NULL,
  "uuid" BLOB NOT NULL UNIQUE,
  "last_seen" TIMESTAMP NOT NULL,
  PRIMARY KEY("id"),
  FOREIGN KEY ("user_id") REFERENCES "user"("id") ON UPDATE CASCADE ON DELETE CASCADE
);
