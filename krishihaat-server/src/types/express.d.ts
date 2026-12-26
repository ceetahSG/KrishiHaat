import type { Role } from "../lib/constants.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
      dbUser?: {
        id: string;
        email: string;
        role: Role;
        isVerified: boolean;
        name?: string;
        emailVerified?: boolean;
        image?: string | null;
        phone?: string | null;
        district?: string | null;
        address?: string | null;
        farmName?: string | null;
      };
    }
  }
}

export {};
