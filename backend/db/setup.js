import db from "./db.config.js";

const alreadyThere = ["ER_DUP_FIELDNAME", "ER_DUP_KEYNAME"];

// Creates whatever the database is missing. Never drops or deletes anything.
export async function setupDatabase() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      chat_id CHAR(36) NULL,
      role ENUM ('user', 'assistant') NOT NULL,
      content TEXT NOT NULL,
      token_count INT UNSIGNED NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_conversations_chat (chat_id, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Tables made before chat_id existed get the column added
  try {
    await db.query("SELECT chat_id FROM conversations LIMIT 1");
  } catch (error) {
    if (error.code !== "ER_BAD_FIELD_ERROR") throw error;
    await db
      .query(
        "ALTER TABLE conversations ADD COLUMN chat_id CHAR(36) NULL AFTER id, ADD INDEX idx_conversations_chat (chat_id, id)",
      )
      .catch((alterError) => {
        // Another copy of the app may have added it a moment earlier
        if (!alreadyThere.includes(alterError.code)) throw alterError;
      });
  }
}
