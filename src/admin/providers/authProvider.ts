import type { AuthProvider } from "@refinedev/core";
import { supabase } from "@/lib/supabase";
import { checkIsPlatformOps } from "./api";

const OPS_DENIED = "ops_denied";

export const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: String(email || "").trim(),
      password: String(password || ""),
    });
    if (error) {
      return {
        success: false,
        error: {
          name: "Login failed",
          message: error.message || "Invalid credentials",
        },
      };
    }
    const allowed = await checkIsPlatformOps();
    if (!allowed) {
      await supabase.auth.signOut();
      return {
        success: false,
        error: {
          name: "Access denied",
          message: "This account is not authorized for Orderbook Ops.",
        },
      };
    }
    return { success: true, redirectTo: "/" };
  },
  logout: async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      /* ignore */
    }
    return { success: true, redirectTo: "/login" };
  },
  check: async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      return { authenticated: false, redirectTo: "/login", logout: true };
    }
    const allowed = await checkIsPlatformOps();
    if (!allowed) {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(OPS_DENIED, "1");
        window.location.replace("/dashboard/");
      }
      return { authenticated: false, redirectTo: "/login", logout: true };
    }
    return { authenticated: true };
  },
  getPermissions: async () => null,
  getIdentity: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return {
      id: user?.id || "ops",
      name: user?.email || "Orderbook Ops",
      avatar: undefined,
    };
  },
  onError: async (error) => {
    if (error?.statusCode === 401 || error?.statusCode === 403) {
      return { logout: true, redirectTo: "/login" };
    }
    return { error };
  },
};
