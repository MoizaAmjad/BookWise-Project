import type { Role } from "@prisma/client";
import type { DefaultSession } from "next-auth";
import type { DefaultUser } from "@auth/core/types";

declare module "next-auth" {
  interface User extends DefaultUser {
    role: Role;
    emailVerifiedAt: string | null;
  }

  interface Session {
    user: {
      id: string;
      role: Role;
      emailVerifiedAt: string | null;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    emailVerifiedAt?: string | null;
  }
}

declare module "@auth/core/types" {
  interface User {
    role: Role;
    emailVerifiedAt: string | null;
  }

  interface Session {
    user: {
      id: string;
      role: Role;
      emailVerifiedAt: string | null;
    } & DefaultSession["user"];
  }
}

export {};
