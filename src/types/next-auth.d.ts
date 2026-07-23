import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      sessionTimeout: number;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    sessionTimeout: number;
  }
}
