import { useCallback, useEffect, useRef, useState } from "react";
import {
  acknowledgeAcademyChildSocialSafety,
  getMyAcademyChildSocialSafety,
} from "../lib/academyChildSafety";
import { friendlyError } from "../lib/utils";
import { useAcademyAuth } from "./useAcademyAuth";

export function useAcademyChildSafety() {
  const { user } = useAcademyAuth();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acknowledging, setAcknowledging] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    if (!user?.id) {
      setStatus(null);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await getMyAcademyChildSocialSafety();
      if (currentRequestId !== requestId.current) return;
      if (result.error) {
        setStatus(null);
        setError(
          friendlyError(
            result.error,
            "Account safety settings could not be loaded.",
          ),
        );
      } else {
        setStatus(result.data);
      }
    } catch (loadError) {
      if (currentRequestId !== requestId.current) return;
      setStatus(null);
      setError(
        friendlyError(
          loadError,
          "Account safety settings could not be loaded.",
        ),
      );
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    refresh();
    return () => {
      requestId.current += 1;
    };
  }, [refresh]);

  const acknowledge = useCallback(async () => {
    setAcknowledging(true);
    setError("");
    try {
      const result = await acknowledgeAcademyChildSocialSafety();
      if (result.error) {
        setError(
          friendlyError(
            result.error,
            "The safety reminder could not be acknowledged.",
          ),
        );
        return;
      }
      await refresh();
    } catch (acknowledgementError) {
      setError(
        friendlyError(
          acknowledgementError,
          "The safety reminder could not be acknowledged.",
        ),
      );
    } finally {
      setAcknowledging(false);
    }
  }, [refresh]);

  return { status, loading, acknowledging, error, refresh, acknowledge };
}
