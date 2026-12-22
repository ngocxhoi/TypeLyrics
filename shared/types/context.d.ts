import type { User } from "~~/server/db/schema"; // Thay bằng đường dẫn type của bạn

declare module "h3" {
  interface H3EventContext {
    // Khai báo các thuộc tính bạn muốn gắn vào event.context
    user: User;
    requestId?: string;
    auth?: {
      userId: number;
      role: "admin" | "user";
    };
  }
}

// Bắt buộc phải có dòng export {} để TypeScript hiểu đây là một module
export {};
