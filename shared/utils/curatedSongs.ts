export interface CuratedTrack {
  id: string;
  youtubeVideoId: string;
  title: string;
  artist: string;
  duration: number;
  language: "en" | "vi";
  difficulty: "Flow" | "Tempo" | "Precision";
  coverImage: string;
  rawLrc: string;
  lines: ParsedLyricLine[];
  isTimestamped: boolean;
}

const RAW_CURATED: Omit<CuratedTrack, "lines" | "isTimestamped">[] = [
  {
    id: "curated-midnight-echoes",
    youtubeVideoId: "jfKfPfyJRdk",
    title: "Midnight Echoes",
    artist: "Lofi Study Session",
    duration: 184,
    language: "en",
    difficulty: "Flow",
    coverImage: "/images/cover_midnight_echoes_1796878814605.jpg",
    rawLrc: `[00:02.00]City lights blur through the midnight glass
[00:08.50]Quiet keys click as the minutes pass
[00:15.00]Warm vinyl crackle in the corner room
[00:21.50]Chasing a rhythm through the amber gloom
[00:28.00]Every single syllable finds its place
[00:34.50]Steady on the tempo, matching the pace
[00:41.00]No need to hurry when the groove is clean
[00:47.50]Hands on the home row, calm and serene`,
  },
  {
    id: "curated-velvet-horizon",
    youtubeVideoId: "5qap5aO4i9A",
    title: "Velvet Horizon",
    artist: "Nocturne FM",
    duration: 212,
    language: "en",
    difficulty: "Tempo",
    coverImage: "/images/cover_velvet_horizon_1796878814706.jpg",
    rawLrc: `[00:03.00]Neon reflections on the wet asphalt
[00:09.00]Missed a comma once, never my fault
[00:15.20]Hold down the rhythm as the synth swells high
[00:21.40]Golden horizon underneath dark sky
[00:27.80]Count every beat in the quiet night
[00:34.10]Fingers move faster when the timing's right
[00:40.50]Echoes of traffic fade into the bass
[00:47.00]Precision and speed in a single space`,
  },
  {
    id: "curated-acoustic-dawn",
    youtubeVideoId: "dQw4w9WgXcQ",
    title: "Never Gonna Give You Up (Practice Cut)",
    artist: "Rick Astley",
    duration: 213,
    language: "en",
    difficulty: "Precision",
    coverImage: "/images/cover_acoustic_dawn_1796878813822.jpg",
    rawLrc: `[00:18.50]We're no strangers to love
[00:22.40]You know the rules and so do I
[00:26.80]A full commitment's what I'm thinking of
[00:31.00]You wouldn't get this from any other guy
[00:35.20]I just wanna tell you how I'm feeling
[00:40.00]Gotta make you understand
[00:43.20]Never gonna give you up
[00:45.40]Never gonna let you down
[00:47.60]Never gonna run around and desert you`,
  },
  {
    id: "curated-saigon-rain",
    youtubeVideoId: "4xDzrJKXOOY",
    title: "Chiều Mưa Phố Nhỏ",
    artist: "Acoustic Loft",
    duration: 196,
    language: "vi",
    difficulty: "Precision",
    coverImage: "/images/cover_saigon_rain_1796878813284.jpg",
    rawLrc: `[00:04.00]Giọt mưa rơi nhẹ bên hiên quán quen
[00:10.50]Ánh đèn vàng hắt qua ô cửa kính
[00:17.00]Nhịp đàn buông chậm theo từng bước chân
[00:23.50]Gõ từng phím chữ giữ lại thanh âm
[00:30.00]Phố cũ chiều nay nghe lòng bình yên
[00:36.50]Một bản nhạc xưa vang lên dịu êm`,
  },
];

export const CURATED_TRACKS: CuratedTrack[] = RAW_CURATED.map((item) => {
  const parsed = parseLyrics(item.rawLrc);
  return {
    ...item,
    lines: parsed.lines,
    isTimestamped: parsed.isTimestamped,
  };
});

export function findCuratedTrack(
  idOrVideoId: string,
): CuratedTrack | undefined {
  return CURATED_TRACKS.find(
    (t) => t.id === idOrVideoId || t.youtubeVideoId === idOrVideoId,
  );
}
