"use client";

/**
 * Auth slot. Today there is no account system, so this always reports
 * "unavailable". A Supabase implementation (email + Google) can replace
 * `useAuth` later without touching the menu UI.
 */
export interface AuthUser {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface AuthState {
  status: "unavailable" | "signed-out" | "signed-in";
  user: AuthUser | null;
  signIn?: () => Promise<void>;
  signOut?: () => Promise<void>;
}

export function useAuth(): AuthState {
  return { status: "unavailable", user: null };
}
