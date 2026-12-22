CREATE TABLE "favorite_songs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"song_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lyric_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"lyrics_id" integer NOT NULL,
	"line_number" integer NOT NULL,
	"content" text NOT NULL,
	"start_time" double precision,
	"end_time" double precision
);
--> statement-breakpoint
CREATE TABLE "lyrics" (
	"id" serial PRIMARY KEY NOT NULL,
	"song_id" integer NOT NULL,
	"user_id" integer,
	"content" text NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"is_timestamped" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "songs" (
	"id" serial PRIMARY KEY NOT NULL,
	"youtube_video_id" text NOT NULL,
	"title" text NOT NULL,
	"artist" text NOT NULL,
	"thumbnail_url" text NOT NULL,
	"duration" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "songs_youtube_video_id_unique" UNIQUE("youtube_video_id")
);
--> statement-breakpoint
CREATE TABLE "typing_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"song_id" integer NOT NULL,
	"lyrics_id" integer,
	"typing_mode" text NOT NULL,
	"duration" integer NOT NULL,
	"wpm" integer NOT NULL,
	"raw_wpm" integer NOT NULL,
	"max_wpm" integer DEFAULT 0 NOT NULL,
	"accuracy" double precision NOT NULL,
	"correct_chars" integer NOT NULL,
	"incorrect_chars" integer NOT NULL,
	"total_chars" integer NOT NULL,
	"completion_pct" double precision DEFAULT 100 NOT NULL,
	"wpm_timeline" text DEFAULT '[]' NOT NULL,
	"completed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"theme" text DEFAULT 'obsidian' NOT NULL,
	"font_size" text DEFAULT 'lg' NOT NULL,
	"typing_mode" text DEFAULT 'full' NOT NULL,
	"caret_style" text DEFAULT 'line' NOT NULL,
	"auto_scroll" boolean DEFAULT true NOT NULL,
	"sound_enabled" boolean DEFAULT true NOT NULL,
	"youtube_sync_enabled" boolean DEFAULT true NOT NULL,
	"step_sync_enabled" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_settings_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"uid" text NOT NULL,
	"name" text DEFAULT 'Typist' NOT NULL,
	"email" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_uid_unique" UNIQUE("uid")
);
--> statement-breakpoint
ALTER TABLE "favorite_songs" ADD CONSTRAINT "favorite_songs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorite_songs" ADD CONSTRAINT "favorite_songs_song_id_songs_id_fk" FOREIGN KEY ("song_id") REFERENCES "public"."songs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyric_lines" ADD CONSTRAINT "lyric_lines_lyrics_id_lyrics_id_fk" FOREIGN KEY ("lyrics_id") REFERENCES "public"."lyrics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyrics" ADD CONSTRAINT "lyrics_song_id_songs_id_fk" FOREIGN KEY ("song_id") REFERENCES "public"."songs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyrics" ADD CONSTRAINT "lyrics_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "typing_sessions" ADD CONSTRAINT "typing_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "typing_sessions" ADD CONSTRAINT "typing_sessions_song_id_songs_id_fk" FOREIGN KEY ("song_id") REFERENCES "public"."songs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "typing_sessions" ADD CONSTRAINT "typing_sessions_lyrics_id_lyrics_id_fk" FOREIGN KEY ("lyrics_id") REFERENCES "public"."lyrics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "favorite_songs_user_song_idx" ON "favorite_songs" USING btree ("user_id","song_id");--> statement-breakpoint
CREATE INDEX "lyric_lines_lyrics_id_idx" ON "lyric_lines" USING btree ("lyrics_id");--> statement-breakpoint
CREATE INDEX "lyrics_song_id_idx" ON "lyrics" USING btree ("song_id");--> statement-breakpoint
CREATE UNIQUE INDEX "songs_youtube_video_id_idx" ON "songs" USING btree ("youtube_video_id");--> statement-breakpoint
CREATE INDEX "typing_sessions_user_id_idx" ON "typing_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "typing_sessions_song_id_idx" ON "typing_sessions" USING btree ("song_id");