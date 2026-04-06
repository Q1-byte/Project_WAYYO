import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      username?: string;
      realName?: string;
      totalPoints?: number;
      rankTier?: string;
      winCount?: number;
      lossCount?: number;
      onboardingDone?: boolean;
      role?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    username?: string;
    realName?: string;
    totalPoints?: number;
    rankTier?: string;
    winCount?: number;
    lossCount?: number;
    avatarUrl?: string;
    onboardingDone?: boolean;
    role?: string;
  }
}
