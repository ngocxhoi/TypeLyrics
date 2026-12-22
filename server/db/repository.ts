import { and, desc, eq, asc } from "drizzle-orm";
import { db } from "@nuxthub/db";
import {
  favoriteSongs,
  lyricLines,
  lyrics,
  songs,
  typingSessions,
  userSettings,
  users,
} from "./schema.ts";

export async function getOrCreateUser(email: string, name?: string) {
  try {
    const cleanName = (name && name.trim()) || email.split("@")[0] || "Typist";
    const result = await db
      .insert(users)
      .values({ email, name: cleanName })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database user upsert failed:", error);
    throw new Error("Failed to synchronize user account.", { cause: error });
  }
}

export async function updateUserName(id: number, name: string) {
  try {
    const clean = name.trim().slice(0, 64);
    if (!clean) throw new Error("Display name cannot be empty.");
    const result = await db
      .update(users)
      .set({ name: clean, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error("Database user name update failed:", error);
    throw new Error("Failed to update profile name.", { cause: error });
  }
}

export interface UpsertSongInput {
  youtubeVideoId: string;
  title: string;
  artist: string;
  thumbnailUrl: string;
  duration: number;
}

export async function upsertSong(input: UpsertSongInput) {
  try {
    const result = await db
      .insert(songs)
      .values({
        youtubeVideoId: input.youtubeVideoId,
        title: input.title,
        artist: input.artist,
        thumbnailUrl: input.thumbnailUrl,
        duration: input.duration,
      })
      .onConflictDoUpdate({
        target: songs.youtubeVideoId,
        set: {
          title: input.title,
          artist: input.artist,
          thumbnailUrl: input.thumbnailUrl,
          duration: input.duration,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database song upsert failed:", error);
    throw new Error("Failed to save song metadata.", { cause: error });
  }
}

export async function getSongWithLatestLyrics(songId: number) {
  try {
    const [song] = await db
      .select()
      .from(songs)
      .where(eq(songs.id, songId))
      .limit(1);
    if (!song) return null;

    const [latestLyrics] = await db
      .select()
      .from(lyrics)
      .where(eq(lyrics.songId, songId))
      .orderBy(desc(lyrics.updatedAt), desc(lyrics.id))
      .limit(1);

    if (!latestLyrics) {
      return { song, lyrics: null, lines: [] };
    }

    const lines = await db
      .select()
      .from(lyricLines)
      .where(eq(lyricLines.lyricsId, latestLyrics.id))
      .orderBy(asc(lyricLines.lineNumber));

    return { song, lyrics: latestLyrics, lines };
  } catch (error) {
    console.error("Database song fetch failed:", error);
    throw new Error("Failed to load song details.", { cause: error });
  }
}

export async function getSongByYouTubeId(youtubeVideoId: string) {
  try {
    const [song] = await db
      .select()
      .from(songs)
      .where(eq(songs.youtubeVideoId, youtubeVideoId))
      .limit(1);
    if (!song) return null;
    return getSongWithLatestLyrics(song.id);
  } catch (error) {
    console.error("Database song lookup failed:", error);
    throw new Error("Failed to look up song.", { cause: error });
  }
}

export async function listRecentSongs(limitCount = 12) {
  try {
    return await db
      .select()
      .from(songs)
      .orderBy(desc(songs.createdAt))
      .limit(limitCount);
  } catch (error) {
    console.error("Database recent songs failed:", error);
    throw new Error("Failed to load recent songs.", { cause: error });
  }
}

export interface SaveLyricsInput {
  songId: number;
  userId: number | null;
  rawContent: string;
  language?: string;
  source?: string;
}

export async function saveLyricsForSong(input: SaveLyricsInput) {
  const parsed = parseLyrics(input.rawContent);
  if (parsed.lines.length === 0) {
    throw new Error("Lyrics content cannot be empty.");
  }

  try {
    return await db.transaction(async (tx) => {
      const [insertedLyrics] = await tx
        .insert(lyrics)
        .values({
          songId: input.songId,
          userId: input.userId,
          content: input.rawContent.trim(),
          language: input.language ?? "en",
          source: input.source ?? "manual",
          isTimestamped: parsed.isTimestamped,
        })
        .returning();

      const lineValues = parsed.lines.map((line) => ({
        lyricsId: insertedLyrics!.id,
        lineNumber: line.lineNumber,
        content: line.content,
        startTime: line.startTime,
        endTime: line.endTime,
      }));

      const insertedLines = await tx
        .insert(lyricLines)
        .values(lineValues)
        .returning();
      return { lyrics: insertedLyrics, lines: insertedLines };
    });
  } catch (error) {
    console.error("Database lyrics save failed:", error);
    throw new Error("Failed to save lyrics.", { cause: error });
  }
}

export interface CreateSessionInput {
  userId: number;
  songId: number;
  lyricsId: number | null;
  typingMode: string;
  duration: number;
  wpm: number;
  rawWpm: number;
  maxWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  completionPct: number;
  wpmTimeline: string;
}

export async function createTypingSessionRecord(input: CreateSessionInput) {
  try {
    const [created] = await db.insert(typingSessions).values(input).returning();
    return created;
  } catch (error) {
    console.error("Database session insert failed:", error);
    throw new Error("Failed to save typing session.", { cause: error });
  }
}

export async function getSessionsForUid(id: number) {
  try {
    return await db
      .select({
        id: typingSessions.id,
        songId: typingSessions.songId,
        youtubeVideoId: songs.youtubeVideoId,
        songTitle: songs.title,
        songArtist: songs.artist,
        thumbnailUrl: songs.thumbnailUrl,
        typingMode: typingSessions.typingMode,
        duration: typingSessions.duration,
        wpm: typingSessions.wpm,
        rawWpm: typingSessions.rawWpm,
        maxWpm: typingSessions.maxWpm,
        accuracy: typingSessions.accuracy,
        correctChars: typingSessions.correctChars,
        incorrectChars: typingSessions.incorrectChars,
        totalChars: typingSessions.totalChars,
        completionPct: typingSessions.completionPct,
        wpmTimeline: typingSessions.wpmTimeline,
        completedAt: typingSessions.completedAt,
      })
      .from(typingSessions)
      .innerJoin(users, eq(typingSessions.userId, users.id))
      .innerJoin(songs, eq(typingSessions.songId, songs.id))
      .where(eq(users.id, id))
      .orderBy(desc(typingSessions.completedAt))
      .limit(100);
  } catch (error) {
    console.error("Database sessions query failed:", error);
    throw new Error("Failed to fetch typing history.", { cause: error });
  }
}

export async function toggleFavoriteSongForUid(email: string, songId: number) {
  try {
    const user = await getOrCreateUser(email);
    const existing = await db
      .select()
      .from(favoriteSongs)
      .where(
        and(
          eq(favoriteSongs.userId, user!.id),
          eq(favoriteSongs.songId, songId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .delete(favoriteSongs)
        .where(eq(favoriteSongs.id, existing[0]!.id));
      return { favorited: false };
    }

    await db.insert(favoriteSongs).values({ userId: user!.id, songId });
    return { favorited: true };
  } catch (error) {
    console.error("Database favorite toggle failed:", error);
    throw new Error("Failed to update favorite songs.", { cause: error });
  }
}

export async function getFavoritesForUid(id: number) {
  try {
    return await db
      .select({
        id: songs.id,
        youtubeVideoId: songs.youtubeVideoId,
        title: songs.title,
        artist: songs.artist,
        thumbnailUrl: songs.thumbnailUrl,
        duration: songs.duration,
        favoritedAt: favoriteSongs.createdAt,
      })
      .from(favoriteSongs)
      .innerJoin(users, eq(favoriteSongs.userId, users.id))
      .innerJoin(songs, eq(favoriteSongs.songId, songs.id))
      .where(eq(users.id, id))
      .orderBy(desc(favoriteSongs.createdAt));
  } catch (error) {
    console.error("Database favorites fetch failed:", error);
    throw new Error("Failed to fetch favorite songs.", { cause: error });
  }
}

export interface UserSettingsPayload {
  theme: string;
  fontSize: string;
  typingMode: string;
  caretStyle: string;
  autoScroll: boolean;
  soundEnabled: boolean;
  youtubeSyncEnabled: boolean;
  stepSyncEnabled: boolean;
}

export async function getSettingsForUid(id: number) {
  try {
    const rows = await db
      .select({
        theme: userSettings.theme,
        fontSize: userSettings.fontSize,
        typingMode: userSettings.typingMode,
        caretStyle: userSettings.caretStyle,
        autoScroll: userSettings.autoScroll,
        soundEnabled: userSettings.soundEnabled,
        youtubeSyncEnabled: userSettings.youtubeSyncEnabled,
        stepSyncEnabled: userSettings.stepSyncEnabled,
      })
      .from(userSettings)
      .innerJoin(users, eq(userSettings.userId, users.id))
      .where(eq(users.id, id))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error("Database settings fetch failed:", error);
    throw new Error("Failed to load settings.", { cause: error });
  }
}

export async function upsertSettingsForUid(
  email: string,
  payload: Partial<UserSettingsPayload>,
) {
  try {
    const user = await getOrCreateUser(email);
    const result = await db
      .insert(userSettings)
      .values({
        userId: user!.id,
        theme: payload.theme ?? "obsidian",
        fontSize: payload.fontSize ?? "lg",
        typingMode: payload.typingMode ?? "full",
        caretStyle: payload.caretStyle ?? "line",
        autoScroll: payload.autoScroll ?? true,
        soundEnabled: payload.soundEnabled ?? true,
        youtubeSyncEnabled: payload.youtubeSyncEnabled ?? true,
        stepSyncEnabled: payload.stepSyncEnabled ?? true,
      })
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: {
          ...(payload.theme !== undefined ? { theme: payload.theme } : {}),
          ...(payload.fontSize !== undefined
            ? { fontSize: payload.fontSize }
            : {}),
          ...(payload.typingMode !== undefined
            ? { typingMode: payload.typingMode }
            : {}),
          ...(payload.caretStyle !== undefined
            ? { caretStyle: payload.caretStyle }
            : {}),
          ...(payload.autoScroll !== undefined
            ? { autoScroll: payload.autoScroll }
            : {}),
          ...(payload.soundEnabled !== undefined
            ? { soundEnabled: payload.soundEnabled }
            : {}),
          ...(payload.youtubeSyncEnabled !== undefined
            ? { youtubeSyncEnabled: payload.youtubeSyncEnabled }
            : {}),
          ...(payload.stepSyncEnabled !== undefined
            ? { stepSyncEnabled: payload.stepSyncEnabled }
            : {}),
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error("Database settings save failed:", error);
    throw new Error("Failed to save settings.", { cause: error });
  }
}
