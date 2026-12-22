import { getFavoritesForUid, getSessionsForUid } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  const user = event.context.user;
  try {
    const [sessions, favorites] = await Promise.all([
      getSessionsForUid(user.id),
      getFavoritesForUid(user.id),
    ]);

    const totalSessions = sessions.length;
    const personalBestWpm = sessions.reduce(
      (max, s) => Math.max(max, s.wpm),
      0,
    );
    const avgWpm =
      totalSessions > 0
        ? Math.round(
            sessions.reduce((sum, s) => sum + s.wpm, 0) / totalSessions,
          )
        : 0;
    const avgAccuracy =
      totalSessions > 0
        ? Number(
            (
              sessions.reduce((sum, s) => sum + s.accuracy, 0) / totalSessions
            ).toFixed(1),
          )
        : 100;
    const totalPracticeSeconds = sessions.reduce(
      (sum, s) => sum + s.duration,
      0,
    );

    return JSON.stringify({
      user,
      stats: {
        totalSessions,
        personalBestWpm,
        avgWpm,
        avgAccuracy,
        totalPracticeSeconds,
      },
      favorites,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    return JSON.stringify({ error: "Failed to load profile." });
  } finally {
  }
});
