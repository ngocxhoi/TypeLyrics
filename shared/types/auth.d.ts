// shared/types/auth.d.ts
declare module "#auth-utils" {
  interface User {
    userId: string;
    userName: string;
  }

  interface UserSession {
    // Add your own fields
    createdAt: number;
  }

  interface SecureSessionData {
    // Add your own fields
    ip?: string;
  }
}

export {};
