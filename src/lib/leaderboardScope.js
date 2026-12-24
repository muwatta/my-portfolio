import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import {
  getAcademyWeeklyLeaderboard,
  getAcademyWeeklyLeaderboardAudit,
  invalidateAcademyCache,
} from "./academy";
import { fetchWithOfflineFallback } from "./academyOffline";
import {
  OFFLINE_STORES,
  deleteOfflineRecord,
} from "./offlineStore";

const effectiveScopeKeys = new Map();

export const scopeLabels = {
  school: "Your school",
  region: "Your region",
  global: "All schools",
};

export async function getLeaderboardScope() {
  if (!supabase) return { data: null, error: null, configured: false };
  const { data, error } = await supabase.rpc("get_my_leaderboard_scope");
  return { data, error, configured: true };
}

export async function getLeaderboard({
  userId,
  isStaff = false,
}) {
  let scopeResult = { data: null, error: null, configured: Boolean(supabase) };
  if (supabase) {
    scopeResult = await getLeaderboardScope();
  }
  if (scopeResult.error) {
    return {
      data: [],
      scope: null,
      offline: false,
      error: scopeResult.error,
      configured: true,
    };
  }
  const scope = scopeResult.data ?? {
    mode: "school",
    label: "Your school",
    name: "School",
  };
  const scopeKey = `${scope.mode}:${scope.name}`;
  const previousScopeKey = effectiveScopeKeys.get(userId);
  if (previousScopeKey && previousScopeKey !== scopeKey) {
    invalidateAcademyCache("leaderboard:");
    await deleteOfflineRecord(
      OFFLINE_STORES.leaderboard,
      userId,
      `weekly:${previousScopeKey}`,
    ).catch(() => {});
  }
  effectiveScopeKeys.set(userId, scopeKey);
  const result = await fetchWithOfflineFallback({
    userId,
    store: OFFLINE_STORES.leaderboard,
    id: `weekly:${scopeKey}`,
    fetcher: () =>
      isStaff
        ? getAcademyWeeklyLeaderboardAudit(userId)
        : getAcademyWeeklyLeaderboard(userId),
  });
  return { ...result, scope, scopeKey };
}

export function useLeaderboard({ userId, isStaff = false }) {
  const [rows, setRows] = useState([]);
  const [scope, setScope] = useState(null);
  const [offline, setOffline] = useState(false);
  const [state, setState] = useState("loading");

  const refresh = useCallback(async () => {
    const result = await getLeaderboard({ userId, isStaff });
    setOffline(Boolean(result.offline));
    setRows(result.data ?? []);
    setScope(result.scope);
    setState(result.error ? "error" : result.configured ? "ready" : "unconfigured");
  }, [isStaff, userId]);

  useEffect(() => {
    let mounted = true;
    let intervalId;
    refresh();
    const onFocus = () => {
      if (mounted) refresh();
    };
    window.addEventListener("focus", onFocus);
    intervalId = window.setInterval(() => {
      if (navigator.onLine) refresh();
    }, 30000);
    return () => {
      mounted = false;
      window.removeEventListener("focus", onFocus);
      window.clearInterval(intervalId);
    };
  }, [refresh]);

  return { rows, scope, offline, state, refresh };
}
