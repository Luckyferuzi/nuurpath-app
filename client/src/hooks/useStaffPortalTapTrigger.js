import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { getStaffPortalEntryPath } from '../lib/staffWorkspace.js';

export function useStaffPortalTapTrigger(requiredTaps = 5, windowMs = 3500) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const tapStateRef = useRef({ count: 0, timerId: null });

  useEffect(() => () => {
    if (tapStateRef.current.timerId) {
      window.clearTimeout(tapStateRef.current.timerId);
    }
  }, []);

  return useCallback(() => {
    if (tapStateRef.current.timerId) {
      window.clearTimeout(tapStateRef.current.timerId);
    }

    tapStateRef.current.count += 1;
    if (tapStateRef.current.count >= requiredTaps) {
      tapStateRef.current.count = 0;
      tapStateRef.current.timerId = null;
      navigate(getStaffPortalEntryPath(user, isAuthenticated));
      return;
    }

    tapStateRef.current.timerId = window.setTimeout(() => {
      tapStateRef.current.count = 0;
      tapStateRef.current.timerId = null;
    }, windowMs);
  }, [isAuthenticated, navigate, requiredTaps, user, windowMs]);
}
