import React, { createContext, useContext, useMemo, useRef, useEffect } from "react";
import { useConvexAuth, useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Doc } from "../convex/_generated/dataModel";

export type SubscriptionTier = "free" | "student" | "pro";
export type Gender = "male" | "female";
export type UserRole = "user" | "moderator" | "admin" | "system";

export type UserProfile = {
  id: string;
  email: string;
  role: UserRole;
  subscription_tier: SubscriptionTier;
  full_name?: string;
  avatar_url?: string;
  gender?: Gender;
  onboarding_completed?: boolean;
};

function userMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== "object") return fallback;
  const e = err as Record<string, unknown>;
  if (typeof e.data === "string" && e.data) return e.data;
  if (typeof e.message === "string" && !e.message.startsWith("[CONVEX")) return e.message;
  return fallback;
}

function toUserProfile(doc: Doc<"users"> | null): UserProfile | null {
  if (!doc) return null;
  return {
    id: doc._id,
    email: doc.email ?? "",
    role: (doc.role ?? "user") as UserRole,
    subscription_tier: (doc.subscriptionTier ?? "free") as SubscriptionTier,
    full_name: doc.fullName ?? undefined,
    avatar_url: doc.avatarUrl ?? undefined,
    gender: doc.gender as Gender | undefined,
    onboarding_completed: doc.onboardingCompleted ?? false,
  };
}

type AuthState = {
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  signInWithPassword: (params: { email: string; password: string }) => Promise<void>;
  signUp: (params: { email: string; password: string; fullName: string; gender?: Gender }) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signIn, signOut: convexSignOut } = useAuthActions();
  const currentUser = useQuery(api.users.currentUser);

  const wasAuthenticatedRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (wasAuthenticatedRef.current === true && !isAuthenticated) {
      convexSignOut();
    }
    if (wasAuthenticatedRef.current === null) {
      wasAuthenticatedRef.current = isAuthenticated;
    } else {
      wasAuthenticatedRef.current = isAuthenticated;
    }
  }, [isLoading, isAuthenticated, convexSignOut]);

  const profile = useMemo(() => toUserProfile(currentUser ?? null), [currentUser]);
  const isAdmin = useMemo(() => profile?.role === "admin" || profile?.role === "system", [profile]);

  // The backend registers one provider, "credentials" (web convex/auth.ts),
  // which both signs in and signs up: an unknown email creates an account.
  // Account existence is deliberately not queryable from the client.
  async function signInWithPassword({ email, password }: { email: string; password: string }) {
    try {
      await signIn("credentials", { email: email.toLowerCase().trim(), password });
    } catch (err) {
      throw new Error(userMessage(err, "Sign in failed. Please try again."));
    }
  }

  async function signUp({ email, password, fullName, gender }: {
    email: string; password: string; fullName: string; gender?: Gender;
  }) {
    if (!fullName?.trim()) return { error: new Error("Please enter your full name.") };
    try {
      await signIn("credentials", {
        email: email.toLowerCase().trim(),
        password,
        name: fullName.trim(),
        ...(gender ? { gender } : {}),
      });
    } catch (err) {
      return { error: new Error(userMessage(err, "Sign up failed. Please try again.")) };
    }
    return { error: null };
  }

  async function signOutFn() {
    await convexSignOut();
  }

  const loading = isLoading || (isAuthenticated && currentUser === undefined);

  return (
    <AuthContext.Provider value={{ profile, isAdmin, loading, signInWithPassword, signUp, signOut: signOutFn }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
