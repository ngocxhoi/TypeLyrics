const lyricsLimitError =
  "Lyrics search rate limit reached. Try manual input or wait 1 minute.";
const tooManyRError =
  "Too many requests. Please wait a moment before trying again.";

export default defineEventHandler((event) => {
  const clientIp = getRequestIP(event);
  // console.log("Ip: ", clientIp ?? "unknown");
  // if (!clientIp) {
  //   setResponseStatus(event, 400);
  //   return JSON.stringify({
  //     error: "Cannot detect your IP!",
  //     ip: clientIp ?? "unknown",
  //     path: path,
  //   });
  // }
  if (!checkRateLimit(clientIp ?? "unknown", 30, 60_000)) {
    const path = getRequestURL(event);
    const error = path.pathname.startsWith("/api/lyrics/search")
      ? lyricsLimitError
      : tooManyRError;
    setResponseStatus(event, 429);
    return {
      error,
    };
  }
});
