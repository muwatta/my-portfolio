import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { AcademyAuthContext } from "./AcademyAuthContextValue";
import {
  clearOfflineUser,
  getOfflineRecord,
  putOfflineRecord,
  OFFLINE_STORES,
} from "../lib/offlineStore";
import { invalidateAcademyCache } from "../lib/academy";
import { stopAcademyRetryTimers } from "../lib/academySync";

const SESSION_HINT_KEY = "academy-session-hint";
const SESSION_HINT_MAX_AGE = 1000 * 60 * 60 * 12;

function readCachedProfileHint() {
  try {
    const raw = localStorage.getItem(SESSION_HINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.userId || !parsed?.savedAt) return null;
    if (Date.now() - parsed.savedAt > SESSION_HINT_MAX_AGE) {
      localStorage.removeItem(SESSION_HINT_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSessionCache(userId, value) {
  if (!userId) return;
  try {
    localStorage.setItem(
      SESSION_HINT_KEY,
      JSON.stringify({ ...value, userId, savedAt: Date.now() }),
    );
  } catch {
    return;
  }
}

function clearSessionCache() {
  try {
    localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    return;
  }
}

export function AcademyAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(() => {
    const cached = readCachedProfileHint();
    return cached?.profile ?? null;
  });
  const [adminStatus, setAdminStatus] = useState(null);
  const [schoolAdminStatus, setSchoolAdminStatus] = useState(null);
  const [graderStatus, setGraderStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSettled, setProfileSettled] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!mounted) return;
        const userId = data.session?.user?.id ?? null;
        const hint = readCachedProfileHint();
        if (!userId) {
          clearSessionCache();
          invalidateAcademyCache();
          setProfile(null);
          setAdminStatus(null);
          setSchoolAdminStatus(null);
          setGraderStatus(null);
        } else if (hint && hint.userId !== userId) {
          // A different account is taking over this tab. Cached Academy reads
          // belong to the previous user, so drop them before they are served.
          clearSessionCache();
          invalidateAcademyCache();
          setProfile(null);
          setAdminStatus(null);
          setSchoolAdminStatus(null);
          setGraderStatus(null);
          setProfileSettled(false);
          stopAcademyRetryTimers(hint.userId);
          void clearOfflineUser(hint.userId).catch(() => undefined);
        }
        setSession(data.session);
        setProfileSettled(!userId);
        setError(sessionError ?? null);
        setLoading(false);
      })
      .catch((sessionError) => {
        if (mounted) {
          setError(sessionError);
          setProfileSettled(true);
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === "SIGNED_IN") {
        clearSessionCache();
        invalidateAcademyCache();
        setProfile(null);
        setAdminStatus(null);
        setSchoolAdminStatus(null);
        setGraderStatus(null);
      }
      setSession(nextSession);
      setProfileSettled(!nextSession);
      if (!nextSession) {
        setAdminStatus(null);
        setSchoolAdminStatus(null);
        setGraderStatus(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user?.id) {
      setProfileSettled(true);
      return undefined;
    }

    let cancelled = false;
    let cachedProfile = null;
    setProfileLoading(true);
    setProfileSettled(false);
    setAdminStatus(null);
    setSchoolAdminStatus(null);
    setGraderStatus(null);
    let profileHydrationError = null;
    void getOfflineRecord(OFFLINE_STORES.profile, session.user.id, "profile")
      .then((cached) => {
        if (!cancelled && cached) {
          cachedProfile = cached;
          if (!navigator.onLine) {
            setProfile(cached);
            setProfileLoading(false);
          }
        }
      })
      .catch(() => undefined);
    const hydrateProfile = async (profileData) => {
      const base = profileData ?? {};
      if (base.academy_registration_codes?.registration_number) return base;
      try {
        const { data: claimed } = await supabase.rpc(
          "academy_claim_registration_from_metadata",
        );
        if (!claimed) return base;
        return {
          ...base,
          academy_registration_codes: { registration_number: claimed, status: "claimed" },
        };
      } catch (error) {
        profileHydrationError = error;
        return base;
      }
    };
    Promise.all([
      supabase
        .from("academy_profiles")
        .select(
          "id, display_name, role, avatar_url, current_course_id, school_id, state, city, student_level, registration_code_id, academy_registration_codes!academy_profiles_registration_code_id_fkey(registration_number, status), academy_courses!academy_profiles_current_course_id_fkey(id, slug, title), academy_schools!academy_profiles_school_id_fkey(id, name, code, state, city)",
        )
        .eq("id", session.user.id)
        .maybeSingle(),
      supabase.rpc("academy_is_admin"),
      supabase.rpc("academy_is_school_admin"),
      supabase.rpc("academy_can_grade"),
    ])
      .then(async ([
        { data, error: profileError },
        { data: isAdmin, error: adminError },
        { data: isSchoolAdmin, error: schoolAdminError },
        { data: canGrade, error: graderError },
      ]) => {
        const resolved = await hydrateProfile(data);
        if (cancelled) return;
        const nextProfile = resolved ?? cachedProfile ?? null;
        setProfile(nextProfile);
        if (resolved)
          void putOfflineRecord(OFFLINE_STORES.profile, session.user.id, "profile", resolved);
        setAdminStatus(adminError ? null : Boolean(isAdmin));
        setSchoolAdminStatus(
          schoolAdminError ? null : Boolean(isSchoolAdmin),
        );
        setGraderStatus(graderError ? null : Boolean(canGrade));
        if (nextProfile) {
          writeSessionCache(session.user.id, {
            profile: nextProfile,
          });
        }
        setError(
          profileError ??
            adminError ??
            schoolAdminError ??
            graderError ??
            profileHydrationError ??
            null,
        );
        setProfileLoading(false);
        setProfileSettled(true);
      })
      .catch((profileError) => {
        if (!cancelled) {
          setError(profileError);
          setProfileLoading(false);
          setProfileSettled(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [session]);

  const signIn = async (identifier, password, captchaToken) => {
    if (!supabase) {
      throw new Error("Academy authentication is not configured yet.");
    }

    const normalizedIdentifier = String(identifier ?? "").trim();
    if (/^ATE-(?:\d{2}-\d{3}|S-\d{6})$/i.test(normalizedIdentifier)) {
      const { data, error } = await supabase.functions.invoke(
        "academy-registration-login",
        {
          body: {
            registration_number: normalizedIdentifier.toUpperCase(),
            password,
            ...(captchaToken ? { captcha_token: captchaToken } : {}),
          },
        },
      );
      if (error) return { error };
      if (!data?.session?.access_token || !data?.session?.refresh_token) {
        return { error: new Error("We could not sign you in.") };
      }
      return supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
    }

    return supabase.auth.signInWithPassword({
      email: normalizedIdentifier.toLowerCase(),
      password,
      ...(captchaToken ? { options: { captchaToken } } : {}),
    });
  };

  const signUp = (
    email,
    password,
    displayName,
    captchaToken,
    selectedSchool,
  ) => {
    if (!supabase) {
      throw new Error("Academy authentication is not configured yet.");
    }
    return supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/academy/courses`,
        ...(captchaToken ? { captchaToken } : {}),
        data: {
          display_name: displayName,
          first_name: displayName.trim().split(/\s+/)[0] ?? "",
          ...(selectedSchool
            ? {
                school_code: selectedSchool.code,
                state: selectedSchool.state,
                city: selectedSchool.city,
              }
            : {}),
        },
      },
    });
  };

  const resendConfirmation = (email, captchaToken) => {
    if (!supabase) {
      return Promise.resolve({
        error: new Error("Academy authentication is not configured yet."),
      });
    }
    return supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/academy/courses`,
        ...(captchaToken ? { captchaToken } : {}),
      },
    });
  };

  const sendPasswordReset = (email, captchaToken) => {
    if (!supabase) {
      return Promise.resolve({
        error: new Error("Academy authentication is not configured yet."),
      });
    }
    return supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/academy/reset-password`,
      ...(captchaToken ? { captchaToken } : {}),
    });
  };

  const updatePassword = (password) =>
    supabase
      ? supabase.auth.updateUser({ password })
      : Promise.resolve({
          error: new Error("Academy authentication is not configured yet."),
        });

  const signOut = async () => {
    const result = supabase ? await supabase.auth.signOut() : { error: null };
    clearSessionCache();
    invalidateAcademyCache();
    setProfile(null);
    setAdminStatus(null);
    setSchoolAdminStatus(null);
    setGraderStatus(null);
    setProfileSettled(true);
    if (session?.user?.id) {
      try {
        stopAcademyRetryTimers(session.user.id);
        await clearOfflineUser(session.user.id);
      } catch {
        setError(null);
      }
    }
    return result;
  };

  const updateProfile = (updates) => {
    setProfile((current) => (current ? { ...current, ...updates } : current));
  };

  return (
    <AcademyAuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        updateProfile,
        loading,
        profileLoading,
        initializing: loading || (Boolean(session?.user?.id) && !profileSettled),
        error,
        role: profile?.role ?? null,
        isAdmin: adminStatus,
        isSchoolAdmin: schoolAdminStatus,
        isGrader: graderStatus,
        isTeacher: profile?.role === "teacher" && !schoolAdminStatus,
        isStudent: profile?.role === "student",
        signIn,
        signUp,
        resendConfirmation,
        sendPasswordReset,
        updatePassword,
        signOut,
        isConfigured: isSupabaseConfigured,
      }}
    >
      {children}
    </AcademyAuthContext.Provider>
  );
}
