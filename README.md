# LyricType

**LyricType** là ứng dụng web luyện gõ phím tốc độ và độ chính xác theo lời bài hát đồng bộ với video **YouTube**. Ứng dụng kết hợp trải nghiệm luyện gõ tối giản (kiểu Monkeytype) với trình phát nhạc YouTube chính thức, lời bài hát chuẩn **LRC**, và chế độ **Sheet Gate (sync từng sheet)**.

---

## Tính năng chính

### 1. Tích hợp YouTube

- Hỗ trợ dán các định dạng URL phổ biến:
  - `https://www.youtube.com/watch?v=VIDEO_ID`
  - `https://youtu.be/VIDEO_ID`
  - `https://www.youtube.com/embed/VIDEO_ID`
- Tự động trích xuất Video ID và lấy metadata (tiêu đề, kênh, thumbnail, thời lượng) qua **YouTube Data API v3** (nếu cấu hình `YOUTUBE_API_KEY`) hoặc fallback sang **YouTube oEmbed** chính thức.
- Nhúng trình phát bằng **YouTube IFrame Player API** với thanh điều khiển tùy chỉnh (phát, tạm dừng, tua, khởi động lại, âm lượng, tắt tiếng).
- Tuân thủ chính sách bản quyền của YouTube: **không tải hay trích xuất âm thanh** từ YouTube. Khi video bị chủ sở hữu chặn nhúng, người dùng vẫn có thể luyện gõ lời bài hát độc lập.

### 2. Quản lý lời bài hát

- **Tìm kiếm tự động**: Tra cứu lời bài hát (đồng bộ LRC hoặc văn bản thường) qua [LRCLIB](https://lrclib.net/).
- **Nhập thủ công**: Trình soạn thảo cho phép dán, chỉnh sửa và lưu lời bài hát.
- **Hỗ trợ LRC (Timestamped Lyrics)**: Phân tích các mốc thời gian `[mm:ss.xx]` thành từng dòng/sheet để đồng bộ trực tiếp với thời gian phát của YouTube.
- **4 bài hát mẫu tích hợp sẵn** (gồm cả tiếng Anh và tiếng Việt):
  - _Midnight Echoes_ — Lofi Study Session (EN)
  - _Velvet Horizon_ — Nocturne FM (EN)
  - _Never Gonna Give You Up (Practice Cut)_ — Rick Astley (EN)
  - _Chiều Mưa Phố Nhỏ_ — Acoustic Loft (VI)

### 3. Công cụ luyện gõ (Typing Engine)

- Hỗ trợ gõ tiếng Việt và ký tự Unicode (xử lý IME `compositionstart` / `compositionend` và chuẩn hóa `NFC`).
- Hiển thị ký tự đúng/sai theo thời gian thực, hỗ trợ dấu câu, viết hoa, xuống dòng, `Backspace` để sửa và `Esc` để tạm dừng/tiếp tục.
- **5 chế độ luyện tập**:
  - **Full Lyrics**: Gõ toàn bộ bài hát từ đầu đến cuối.
  - **Line by Line**: Gõ từng dòng và tự động chuyển sang dòng kế tiếp.
  - **Timed**: Thử thách theo thời gian `15s`, `30s`, `60s` hoặc `120s`.
  - **Random**: Chọn ngẫu nhiên các dòng trong bài hát.
  - **Listening**: Ẩn lời bài hát để nghe và gõ lại; có nút **Replay Line Audio** và **Reveal Lyric**.
- **Tùy chỉnh giao diện**: 3 theme (_Obsidian_, _Carbon_, _Midnight_), cỡ chữ (`md` / `lg` / `xl`), kiểu con trỏ (`line` / `block` / `underline`), tự động cuộn và âm thanh phím gõ.

### 4. Đồng bộ từng sheet (Sheet Gate)

- Khi bài hát có timestamp LRC và bật **Sync On** + **Sheet Gate On**:
  - Trình phát sẽ **tự động tạm dừng ở cuối sheet hiện tại** nếu bạn chưa gõ xong.
  - Ngay khi gõ hoàn thành sheet hiện tại và chuyển sang sheet tiếp theo, nhạc sẽ **tự động tua (nếu cần) và phát tiếp** sang sheet mới.
  - Có nút **Replay Sheet** để nghe lại đoạn của sheet đang gõ.
  - Bảng **Synced Cue Sheet** hiển thị trạng thái `Active` / `Waiting` cho từng sheet và cho phép bấm vào một sheet bất kỳ để tua nhạc.
- Có thể bật/tắt nhanh trên màn hình **Practice** hoặc trong mục **Settings** (`Sheet-by-Sheet Playback Gate`).

### 5. Thống kê, Kết quả & Tài khoản

- Tính toán trực tiếp và lưu lại sau mỗi phiên:
  - **WPM** = `(Số ký tự đúng / 5) / Số phút đã trôi qua`
  - **Raw WPM** = `(Tổng số ký tự đã gõ / 5) / Số phút đã trôi qua`
  - **Accuracy** = `(Số ký tự đúng / Tổng số ký tự đã gõ) × 100`
  - Số lỗi, tiến độ hoàn thành (`%`), thời lượng, **Max WPM**, biểu đồ WPM theo thời gian.
- **Tài khoản người dùng (Firebase Authentication)**:
  - Đăng nhập để lưu lịch sử luyện tập, bài hát yêu thích, lời bài hát và cài đặt cá nhân lên cơ sở dữ liệu PostgreSQL.
  - **Chế độ Khách (Guest Mode)**: Luyện gõ ngay không cần đăng nhập; lịch sử và bài yêu thích được lưu cục bộ trên trình duyệt.

---

## Công nghệ sử dụng

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Zustand, Lucide React, Motion
- **Backend**: Express 4 (chạy qua `tsx server.ts`, tích hợp Vite middleware trong môi trường dev)
- **Cơ sở dữ liệu**: PostgreSQL với Drizzle ORM (`pg`, `drizzle-orm`, `drizzle-kit`)
- **Xác thực**: Firebase Authentication (`firebase`, `firebase-admin`)
- **API bên ngoài**: YouTube IFrame Player API, YouTube oEmbed / Data API v3, LRCLIB API

---

## Cấu trúc thư mục

```text
├── server.ts                          # Express server + API routes + Vite middleware
├── index.html                         # HTML entry point & SEO metadata
├── metadata.json                      # Tên và mô tả ứng dụng
├── .env.example                       # Mẫu biến môi trường
├── firebase-applet-config.json        # Cấu hình Firebase client
├── src/
│   ├── App.tsx                        # Điều hướng chính giữa các trang
│   ├── index.css                      # Tailwind CSS v4 & biến màu theme
│   ├── data/
│   │   └── curatedSongs.ts            # Danh sách bài hát mẫu có sẵn LRC
│   ├── db/
│   │   ├── index.ts                   # Kết nối PostgreSQL pool & Drizzle
│   │   ├── schema.ts                  # Định nghĩa bảng dữ liệu
│   │   └── repository.ts              # Truy vấn cơ sở dữ liệu
│   ├── features/
│   │   └── typing-engine/
│   │       ├── engine.ts              # Logic thuần của typing engine
│   │       └── sheetSync.ts           # Logic gating/sync từng sheet
│   ├── lib/
│   │   ├── firebase.ts                # Khởi tạo Firebase client & authFetch
│   │   ├── firebase-admin.ts          # Xác thực ID token phía server
│   │   ├── lrc.ts                     # Parser và xử lý lời bài hát LRC
│   │   ├── sound.ts                   # Hiệu ứng âm thanh gõ phím
│   │   ├── youtube.ts                 # Validate/parse URL & thời lượng YouTube
│   │   └── typing-engine.test.ts      # Unit test (node:test)
│   ├── middleware/
│   │   └── auth.ts                    # Middleware requireAuth / optionalAuth
│   ├── stores/
│   │   └── useAppStore.ts             # Zustand store quản lý state toàn cục
│   └── components/
│       ├── layout/TopBar.tsx
│       ├── lyrics/LyricsManagerModal.tsx
│       ├── typing/TypingArena.tsx
│       ├── youtube/YouTubePlayer.tsx
│       └── pages/                     # Home, Practice, Results, History, Profile, Settings
```

---

## Lược đồ cơ sở dữ liệu (PostgreSQL)

| Bảng              | Mô tả                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------- |
| `users`           | Thông tin người dùng liên kết với Firebase `uid`                                        |
| `songs`           | Thông tin bài hát YouTube (`youtube_video_id`, tiêu đề, nghệ sĩ, thumbnail, thời lượng) |
| `lyrics`          | Bản lời bài hát gốc, ngôn ngữ, nguồn (`curated` / `manual` / provider)                  |
| `lyric_lines`     | Từng dòng lời bài hát và mốc thời gian `start_time`, `end_time`                         |
| `typing_sessions` | Lịch sử các phiên gõ (mode, WPM, raw WPM, max WPM, accuracy, timeline)                  |
| `favorite_songs`  | Danh sách bài hát yêu thích của người dùng                                              |
| `user_settings`   | Cài đặt giao diện, typing mode, âm thanh, `youtube_sync_enabled`, `step_sync_enabled`   |

---

## Biến môi trường

Sao chép `.env.example` thành `.env` và cấu hình các giá trị phù hợp:

```env
# Bắt buộc nếu sử dụng tính năng Gemini phía server
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# Tùy chọn: dùng YouTube Data API v3 để lấy chi tiết thời lượng video.
# Nếu để trống, ứng dụng tự động dùng YouTube oEmbed.
YOUTUBE_API_KEY=""

# URL public của ứng dụng
APP_URL="MY_APP_URL"
```

Ngoài ra, server kết nối PostgreSQL qua các biến môi trường sau:

```env
SQL_HOST="..."
SQL_USER="..."
SQL_PASSWORD="..."
SQL_DB_NAME="..."
```

> Lưu ý: Không commit file `.env` hoặc bất kỳ khóa bí mật nào lên kho mã nguồn.

---

## Các API endpoint chính

| Phương thức | Endpoint                            | Xác thực | Mô tả                                             |
| ----------- | ----------------------------------- | -------- | ------------------------------------------------- |
| `GET`       | `/api/health`                       | Không    | Kiểm tra trạng thái server                        |
| `GET`       | `/api/songs`                        | Không    | Lấy danh sách bài mẫu và bài gần đây              |
| `POST`      | `/api/youtube/resolve`              | Không    | Validate URL YouTube, lấy metadata và lời đã lưu  |
| `GET`       | `/api/songs/:idOrSlug`              | Không    | Lấy thông tin bài hát theo ID, slug hoặc Video ID |
| `GET`       | `/api/lyrics/search?title=&artist=` | Không    | Tìm kiếm lời bài hát qua LRCLIB                   |
| `POST`      | `/api/songs/:id/lyrics`             | Tùy chọn | Lưu lời bài hát (plain hoặc LRC)                  |
| `GET`       | `/api/sessions`                     | Bắt buộc | Lấy lịch sử luyện gõ của người dùng               |
| `POST`      | `/api/sessions`                     | Bắt buộc | Lưu kết quả một phiên luyện gõ                    |
| `GET`       | `/api/favorites`                    | Bắt buộc | Lấy danh sách bài yêu thích                       |
| `POST`      | `/api/favorites/:songId`            | Bắt buộc | Thêm/bỏ bài hát yêu thích                         |
| `GET`       | `/api/settings`                     | Bắt buộc | Lấy cài đặt người dùng                            |
| `PUT`       | `/api/settings`                     | Bắt buộc | Cập nhật cài đặt người dùng                       |
| `GET`       | `/api/profile`                      | Bắt buộc | Lấy hồ sơ và thống kê tổng hợp                    |
| `PATCH`     | `/api/profile`                      | Bắt buộc | Cập nhật tên hiển thị                             |

---

## Cài đặt và chạy dự án

### 1. Cài đặt phụ thuộc

```bash
npm install
```

### 2. Chạy môi trường phát triển (cổng 3000)

```bash
npm run dev
```

### 3. Build và chạy bản production

```bash
npm run build
NODE_ENV=production npm run start
```

### 4. Kiểm tra TypeScript

```bash
npm run lint
```

### 5. Chạy unit test cho typing engine, LRC, YouTube URL & Sheet Gate

```bash
npx tsx --test src/lib/typing-engine.test.ts
```

---

## Ghi chú

- Ứng dụng sử dụng **YouTube IFrame Player API** chính thức và không lưu trữ hay tải xuống nội dung âm thanh có bản quyền.
- Việc tìm kiếm lời bài hát tự động phụ thuộc vào dữ liệu khả dụng trên **LRCLIB**; nếu không tìm thấy hoặc dịch vụ tạm gián đoạn, người dùng có thể nhập/dán trực tiếp lời bài hát hoặc file LRC trong hộp thoại **Edit Lyrics**.
