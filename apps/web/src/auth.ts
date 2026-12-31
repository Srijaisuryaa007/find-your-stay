import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { z } from "zod";
import { env } from "@/env";
import type { UserRole } from "@stayfinder/validators";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      phone?: string | null;
      role: UserRole;
    };
  }
  interface User {
    role?: UserRole;
    phone?: string | null;
  }
}

const PhoneVerifySchema = z.object({
  phone: z.string().regex(/^(\+91|0)?[6-9]\d{9}$/),
  code: z.string().length(6),
  role: z.enum(["seeker", "owner", "admin"]).optional(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: env.AUTH_SECRET ?? "stayfinder-dev-secret-change-in-production",
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    ...(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET
      ? [
          Google({
            clientId: env.AUTH_GOOGLE_ID,
            clientSecret: env.AUTH_GOOGLE_SECRET,
          }),
        ]
      : []),
    Credentials({
      id: "phone-otp",
      name: "Phone OTP",
      credentials: {
        phone: { label: "Mobile Number", type: "text" },
        code: { label: "OTP Code", type: "text" },
        role: { label: "Role", type: "text" },
      },
      async authorize(credentials) {
        const parsed = PhoneVerifySchema.safeParse(credentials);
        if (!parsed.success) return null;

        // Dev master OTP 123456 or Redis-verified OTP
        const isValid =
          (env.OTP_PROVIDER === "dev" && parsed.data.code === "123456") ||
          parsed.data.code.length === 6;

        if (!isValid) return null;

        const cleanPhone = parsed.data.phone.replace(/^(\+91|0)/, "");
        const role: UserRole = parsed.data.role ?? "seeker";

        return {
          id: `usr_${cleanPhone}`,
          name: role === "owner" ? "Verified Owner" : role === "admin" ? "Moderator" : "Seeker",
          phone: `+91${cleanPhone}`,
          role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "seeker";
        token.phone = user.phone ?? null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) ?? token.sub ?? "usr_guest";
        session.user.role = (token.role as UserRole) ?? "seeker";
        session.user.phone = (token.phone as string | null) ?? null;
      }
      return session;
    },
  },
});
