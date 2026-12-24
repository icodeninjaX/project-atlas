"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { getAppUrl } from "@/lib/env";
import { pathWithNext, safeRedirectPath } from "@/lib/auth/redirects";
import { createClient } from "@/lib/supabase/server";
import { authSchema } from "@/lib/validation/schemas";

export type AuthState = {
  message: string;
  success: boolean;
  /** The submitted email, so a failed attempt does not clear the field. */
  email?: string;
};
export type AuthAction = (
  state: AuthState,
  formData: FormData,
) => Promise<AuthState>;

const configurationError: AuthState = {
  success: false,
  message:
    "Authentication is not configured yet. Add the Supabase environment variables to continue.",
};

export async function signInAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  const values = authSchema.safeParse(Object.fromEntries(formData));
  if (!values.success) {
    return {
      success: false,
      email,
      message: values.error.issues[0]?.message ?? "Check your details.",
    };
  }

  // Bound the entire auth exchange, including any SDK retries.
  const deadline = AbortSignal.timeout(15000);
  const supabase = await createClient({
    fetch: (input, init) =>
      fetch(input, {
        ...init,
        signal: init?.signal
          ? AbortSignal.any([deadline, init.signal])
          : deadline,
      }),
  });
  if (!supabase) return { ...configurationError, email };

  const unavailable = {
    success: false,
    email,
    message: "Could not reach the sign-in service. Please try again shortly.",
  };
  try {
    const { error } = await supabase.auth.signInWithPassword(values.data);
    if (error) {
      if (error.status === 429) {
        return {
          ...unavailable,
          message: "Too many attempts. Please wait before trying again.",
        };
      }
      if (error.code === "email_not_confirmed") {
        return { ...unavailable, message: "Please confirm your email first." };
      }
      if (error.code !== "invalid_credentials") return unavailable;
      return {
        success: false,
        message: "Email or password is incorrect.",
        email,
      };
    }
  } catch {
    return unavailable;
  }

  const requestedDestination = String(formData.get("next") ?? "");
  let home = "/dashboard";
  if (!requestedDestination) {
    try {
      const { data } = await supabase
        .from("user_preferences")
        .select("home_route")
        .abortSignal(AbortSignal.timeout(2500))
        .maybeSingle();
      home = safeRedirectPath(data?.home_route, home);
    } catch {
      // A missing preference must not block an authenticated session.
    }
  }
  redirect(safeRedirectPath(requestedDestination, home) as Route);
}

export async function signUpAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  const values = authSchema.safeParse(Object.fromEntries(formData));
  if (!values.success) {
    return {
      success: false,
      email,
      message: values.error.issues[0]?.message ?? "Check your details.",
    };
  }

  const supabase = await createClient();
  if (!supabase) return { ...configurationError, email };

  // New accounts set up first, then continue to the page they asked for.
  const onboarding = pathWithNext(
    "/onboarding",
    String(formData.get("next") ?? ""),
  );
  const { data, error } = await supabase.auth.signUp({
    ...values.data,
    options: {
      emailRedirectTo: `${getAppUrl()}/auth/callback?next=${encodeURIComponent(onboarding)}`,
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return {
        success: false,
        email,
        message:
          "An account with this email may already exist. Try signing in instead.",
      };
    }

    if (error.code === "signup_disabled") {
      return {
        success: false,
        email,
        message: "New account creation is temporarily unavailable.",
      };
    }

    return {
      success: false,
      email,
      message: "We could not create your account right now. Try again shortly.",
    };
  }

  if (data.session) redirect(onboarding as Route);

  return {
    success: true,
    message:
      "Check your email to confirm your account, then return to sign in.",
  };
}

export async function forgotPasswordAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const result = authSchema.pick({ email: true }).safeParse({ email });
  if (!result.success) {
    return {
      success: false,
      message: "Enter a valid email address.",
      email,
    };
  }

  const supabase = await createClient();
  if (!supabase) return { ...configurationError, email };

  await supabase.auth.resetPasswordForEmail(result.data.email, {
    redirectTo: `${getAppUrl()}/auth/callback?next=${encodeURIComponent(
      pathWithNext("/reset-password", String(formData.get("next") ?? "")),
    )}`,
  });

  return {
    success: true,
    message: "If that email has an account, a reset link is on its way.",
  };
}

export async function resetPasswordAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (password.length < 8 || password.length > 72) {
    return {
      success: false,
      message: "Use a password between 8 and 72 characters.",
    };
  }
  if (password !== confirmation) {
    return { success: false, message: "The passwords do not match." };
  }
  const supabase = await createClient();
  if (!supabase) return configurationError;
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return {
      success: false,
      message: "The reset link is invalid or expired. Request a new one.",
    };
  }
  return {
    success: true,
    message: "Password updated. You can continue where you left off.",
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function signOutOtherSessionsAction(
  _state: AuthState,
): Promise<AuthState> {
  void _state;
  const supabase = await createClient();
  if (!supabase) return configurationError;

  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) {
    return {
      success: false,
      message: "Other sessions could not be signed out. Try again.",
    };
  }

  return {
    success: true,
    message: "Other sessions were signed out. This device stayed connected.",
  };
}

export async function signOutEverywhereAction() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut({ scope: "global" });
  redirect("/login");
}
