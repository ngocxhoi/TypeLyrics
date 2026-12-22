import {
  getSongByYouTubeId,
  saveLyricsForSong,
  upsertSong,
} from "../db/repository";

export const rateBucket = new Map<string, { count: number; resetAt: number }>();

export async function seedCuratedTrackIfNeeded(trackIdOrVideoId: string) {
  const curated = findCuratedTrack(trackIdOrVideoId);
  if (!curated) return null;

  const existing = await getSongByYouTubeId(curated.youtubeVideoId);
  if (existing && existing.lines.length > 0) {
    return existing;
  }

  const song = await upsertSong({
    youtubeVideoId: curated.youtubeVideoId,
    title: curated.title,
    artist: curated.artist,
    thumbnailUrl: curated.coverImage,
    duration: curated.duration,
  });

  if (!song) throw Error("Cannot upsert this song!");

  const saved = await saveLyricsForSong({
    songId: song.id,
    userId: null,
    rawContent: curated.rawLrc,
    language: curated.language,
    source: "curated",
  });

  return {
    song,
    lyrics: saved.lyrics,
    lines: saved.lines,
  };
}

// Lightweight per-IP rate limiter for external API calls
export function checkRateLimit(
  ip: string,
  maxRequests = 30,
  windowMs = 60_000,
): boolean {
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateBucket.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export async function fetchYouTubeMetadata(videoId: string) {
  const curated = findCuratedTrack(videoId);

  // 1. If YOUTUBE_API_KEY is configured, use official YouTube Data API v3
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (apiKey) {
    const apiUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(apiKey)}`;
    const resp = await fetch(apiUrl, { signal: AbortSignal.timeout(7000) });
    if (resp.status === 403) {
      throw new Error(
        "YouTube Data API quota exceeded. You can still load the video player or enter details manually.",
      );
    }
    if (resp.ok) {
      const data = (await resp.json()) as {
        items?: Array<{
          snippet?: {
            title?: string;
            channelTitle?: string;
            thumbnails?: { high?: { url?: string } };
          };
          contentDetails?: { duration?: string };
          status?: { embeddable?: boolean; privacyStatus?: string };
        }>;
      };
      const item = data.items?.[0];
      if (!item) {
        throw new Error(
          "This YouTube video appears private, deleted, or unavailable.",
        );
      }
      if (item.status?.embeddable === false) {
        throw new Error(
          "Embedding is disabled by the video owner, but you can still practice lyrics independently.",
        );
      }
      return {
        youtubeVideoId: videoId,
        title: item.snippet?.title ?? "Untitled YouTube Track",
        artist: item.snippet?.channelTitle ?? "YouTube Channel",
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ??
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        duration: item.contentDetails?.duration
          ? parseIso8601Duration(item.contentDetails.duration)
          : 0,
      };
    }
  }

  // 2. Standard zero-key official YouTube oEmbed metadata endpoint
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
    const resp = await fetch(oembedUrl, { signal: AbortSignal.timeout(6000) });
    if (resp.status === 401 || resp.status === 403) {
      throw new Error(
        "This video restricts embedding or playback. Practice lyrics independently or try another video.",
      );
    }
    if (resp.status === 404) {
      throw new Error(
        "Video not found. Verify the YouTube link is public and valid.",
      );
    }
    if (resp.ok) {
      const data = (await resp.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      return {
        youtubeVideoId: videoId,
        title: data.title ?? curated?.title ?? `YouTube Video (${videoId})`,
        artist: data.author_name ?? curated?.artist ?? "YouTube Creator",
        thumbnailUrl:
          data.thumbnail_url ??
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        duration: curated?.duration ?? 0,
      };
    }
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes("Video not found") ||
        err.message.includes("restricts"))
    ) {
      throw err;
    }
    // Fall through to curated or basic metadata when network is offline in sandbox
  }

  if (curated) {
    return {
      youtubeVideoId: curated.youtubeVideoId,
      title: curated.title,
      artist: curated.artist,
      thumbnailUrl: curated.coverImage,
      duration: curated.duration,
    };
  }

  return {
    youtubeVideoId: videoId,
    title: `YouTube Track (${videoId})`,
    artist: "YouTube Video",
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    duration: 0,
  };
}
