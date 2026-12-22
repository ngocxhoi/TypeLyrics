import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------- Auth ----------

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("Typist"),
  email: text("email").notNull().unique(), // đã lowercase khi ghi
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;

// Mỗi user có thể có nhiều cách đăng nhập: "credential", "google", "github"
export const accounts = pgTable(
  "accounts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    provider: text("provider").notNull(),
    // credential: email (lowercase); oauth: sub do provider trả về
    providerAccountId: text("provider_account_id").notNull(),
    passwordHash: text("password_hash"), // chỉ dùng khi provider = "credential"
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("accounts_provider_account_idx").on(
      t.provider,
      t.providerAccountId,
    ),
    index("accounts_user_id_idx").on(t.userId),
  ],
);

// id là sha256(token), không lưu token thô
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

// Token dùng một lần cho xác minh email và reset mật khẩu
export const authTokens = pgTable(
  "auth_tokens",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    type: text("type").notNull(), // "verify_email" | "reset_password"
    tokenHash: text("token_hash").notNull().unique(), // sha256(token)
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("auth_tokens_user_id_idx").on(t.userId)],
);

// ---------- Domain ----------

export const songs = pgTable(
  "songs",
  {
    id: serial("id").primaryKey(),
    youtubeVideoId: text("youtube_video_id").notNull().unique(),
    title: text("title").notNull(),
    artist: text("artist").notNull(),
    thumbnailUrl: text("thumbnail_url").notNull(),
    duration: integer("duration").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("songs_youtube_video_id_idx").on(table.youtubeVideoId),
  ],
);

export const lyrics = pgTable(
  "lyrics",
  {
    id: serial("id").primaryKey(),
    songId: integer("song_id")
      .references(() => songs.id, { onDelete: "cascade" })
      .notNull(),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    content: text("content").notNull(),
    language: text("language").notNull().default("en"),
    source: text("source").notNull().default("manual"),
    isTimestamped: boolean("is_timestamped").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("lyrics_song_id_idx").on(table.songId)],
);

export const lyricLines = pgTable(
  "lyric_lines",
  {
    id: serial("id").primaryKey(),
    lyricsId: integer("lyrics_id")
      .references(() => lyrics.id, { onDelete: "cascade" })
      .notNull(),
    lineNumber: integer("line_number").notNull(),
    content: text("content").notNull(),
    startTime: doublePrecision("start_time"),
    endTime: doublePrecision("end_time"),
  },
  (table) => [index("lyric_lines_lyrics_id_idx").on(table.lyricsId)],
);

export const typingSessions = pgTable(
  "typing_sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    songId: integer("song_id")
      .references(() => songs.id, { onDelete: "cascade" })
      .notNull(),
    lyricsId: integer("lyrics_id").references(() => lyrics.id, {
      onDelete: "set null",
    }),
    typingMode: text("typing_mode").notNull(),
    duration: integer("duration").notNull(),
    wpm: integer("wpm").notNull(),
    rawWpm: integer("raw_wpm").notNull(),
    maxWpm: integer("max_wpm").notNull().default(0),
    accuracy: doublePrecision("accuracy").notNull(),
    correctChars: integer("correct_chars").notNull(),
    incorrectChars: integer("incorrect_chars").notNull(),
    totalChars: integer("total_chars").notNull(),
    completionPct: doublePrecision("completion_pct").notNull().default(100),
    wpmTimeline: text("wpm_timeline").notNull().default("[]"),
    completedAt: timestamp("completed_at").defaultNow().notNull(),
  },
  (table) => [
    index("typing_sessions_user_id_idx").on(table.userId),
    index("typing_sessions_song_id_idx").on(table.songId),
  ],
);

export const favoriteSongs = pgTable(
  "favorite_songs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    songId: integer("song_id")
      .references(() => songs.id, { onDelete: "cascade" })
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("favorite_songs_user_song_idx").on(table.userId, table.songId),
  ],
);

export const userSettings = pgTable("user_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  theme: text("theme").notNull().default("obsidian"),
  fontSize: text("font_size").notNull().default("lg"),
  typingMode: text("typing_mode").notNull().default("full"),
  caretStyle: text("caret_style").notNull().default("line"),
  autoScroll: boolean("auto_scroll").notNull().default(true),
  soundEnabled: boolean("sound_enabled").notNull().default(true),
  youtubeSyncEnabled: boolean("youtube_sync_enabled").notNull().default(true),
  stepSyncEnabled: boolean("step_sync_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ---------- Relations ----------

export const usersRelations = relations(users, ({ many, one }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  authTokens: many(authTokens),
  typingSessions: many(typingSessions),
  favorites: many(favoriteSongs),
  settings: one(userSettings, {
    fields: [users.id],
    references: [userSettings.userId],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const authTokensRelations = relations(authTokens, ({ one }) => ({
  user: one(users, { fields: [authTokens.userId], references: [users.id] }),
}));

export const songsRelations = relations(songs, ({ many }) => ({
  lyrics: many(lyrics),
  sessions: many(typingSessions),
  favorites: many(favoriteSongs),
}));

export const lyricsRelations = relations(lyrics, ({ one, many }) => ({
  song: one(songs, { fields: [lyrics.songId], references: [songs.id] }),
  lines: many(lyricLines),
}));

export const lyricLinesRelations = relations(lyricLines, ({ one }) => ({
  lyricSet: one(lyrics, {
    fields: [lyricLines.lyricsId],
    references: [lyrics.id],
  }),
}));

export const typingSessionsRelations = relations(typingSessions, ({ one }) => ({
  user: one(users, { fields: [typingSessions.userId], references: [users.id] }),
  song: one(songs, { fields: [typingSessions.songId], references: [songs.id] }),
}));

export const favoriteSongsRelations = relations(favoriteSongs, ({ one }) => ({
  user: one(users, { fields: [favoriteSongs.userId], references: [users.id] }),
  song: one(songs, { fields: [favoriteSongs.songId], references: [songs.id] }),
}));
