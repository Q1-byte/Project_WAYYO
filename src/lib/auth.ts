import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import pool from "./db/client";
import type { RowDataPacket } from "mysql2";

interface UserRow extends RowDataPacket {
  id: string;
  username: string;
  real_name: string;
  total_points: number;
  rank_tier: string;
  win_count: number;
  loss_count: number;
  avatar_url: string;
  onboarding_done: boolean;
  role: string;
}

interface UserIdRow extends RowDataPacket {
  id: string;
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 3 * 24 * 60 * 60, // 3일
  },
  cookies: {
    state: {
      name: "next-auth.state",
      options: {
        httpOnly: true,
        sameSite: "none" as const,
        path: "/",
        secure: true,
      },
    },
    pkceCodeVerifier: {
      name: "next-auth.pkce.code_verifier",
      options: {
        httpOnly: true,
        sameSite: "none" as const,
        path: "/",
        secure: true,
      },
    },
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "google") return false;

      const conn = await pool.getConnection();
      try {
        const [rows] = await conn.execute<UserIdRow[]>(
          "SELECT id FROM users WHERE social_provider = ? AND social_id = ?",
          ["google", account.providerAccountId]
        );

        if (rows.length === 0) {
          // 신규 유저 — real_name, Google 아바타 저장, onboarding_done = FALSE
          const tempUsername = "user_" + Date.now();
          await conn.query(
            "INSERT INTO users (id, email, username, real_name, avatar_url, social_provider, social_id, is_verified, terms_agreed, privacy_agreed, onboarding_done) VALUES (UUID(), ?, ?, ?, ?, 'google', ?, TRUE, FALSE, FALSE, FALSE)",
            [user.email, tempUsername, user.name ?? "", user.image, account.providerAccountId]
          );
        } else {
          // 기존 유저 — real_name, email 최신화 + 탈퇴 후 재가입 시 is_active 복구
          await conn.execute(
            "UPDATE users SET real_name = ?, email = ?, is_active = TRUE WHERE social_provider = 'google' AND social_id = ?",
            [user.name ?? "", user.email ?? "", account.providerAccountId]
          );
        }
      } finally {
        conn.release();
      }

      return true;
    },

    async jwt({ token, trigger }) {
      if (token.email && (trigger === "signIn" || trigger === "update" || token.sub === undefined)) {
        const conn = await pool.getConnection();
        try {
          const [rows] = await conn.execute<UserRow[]>(
            "SELECT id, username, real_name, total_points, rank_tier, win_count, loss_count, avatar_url, onboarding_done, role FROM users WHERE email = ?",
            [token.email]
          );
          if (rows[0]) {
            const u = rows[0];
            token.sub = u.id;
            token.username = u.username;
            token.realName = u.real_name;
            token.totalPoints = u.total_points;
            token.rankTier = u.rank_tier;
            token.winCount = u.win_count;
            token.lossCount = u.loss_count;
            token.avatarUrl = u.avatar_url;
            token.onboardingDone = Boolean(u.onboarding_done);
            token.role = u.role ?? "user";
          }
        } finally {
          conn.release();
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user && token.sub) {
        Object.assign(session.user, {
          id: token.sub,
          username: token.username,
          realName: token.realName,
          totalPoints: token.totalPoints,
          rankTier: token.rankTier,
          winCount: token.winCount,
          lossCount: token.lossCount,
          onboardingDone: token.onboardingDone,
          role: token.role,
          image: token.avatarUrl || session.user.image,
        });
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};

export default NextAuth(authOptions);
