import { getCurrentUser } from "~~/server/utils/session";

// Các route không cần đăng nhập
const PUBLIC_ROUTES = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/resend-verification",
  "/api/auth/me", // trả về null nếu chưa đăng nhập, không phải lỗi
  "/api/auth/logout",
]);

export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname;

  // Chỉ bảo vệ API, không ảnh hưởng tới trang SSR
  if (!path.startsWith("/api/")) return;
  if (PUBLIC_ROUTES.has(path)) return;

  const user = await getCurrentUser(event);

  if (!user) {
    setResponseStatus(event, 401);
    return { statusCode: 401, statusMessage: "Unauthorized" };
  }

  // Handler dùng lại user này, không cần query thêm
  event.context.user = user;
});
