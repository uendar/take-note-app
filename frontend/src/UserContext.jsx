import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setApiUser } from './api.js';

const UserContext = createContext(null);
const STORAGE_KEY = 'shenime:userId';

export function UserProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [usersError, setUsersError] = useState(null);
  const [userId, setUserId] = useState(() => Number(localStorage.getItem(STORAGE_KEY)) || null);
  const [counts, setCounts] = useState(null);

  // The api helper reads the id from a module variable. Set it while
  // rendering so children that fetch on mount already see the new user.
  setApiUser(userId);

  useEffect(() => {
    api.users().then(
      (list) => {
        setUsers(list);
        // first visit, or a saved id that no longer exists
        setUserId((current) => (list.some((u) => u.id === current) ? current : list[0]?.id ?? null));
      },
      (err) => setUsersError(err),
    );
  }, []);

  useEffect(() => {
    if (userId) localStorage.setItem(STORAGE_KEY, String(userId));
  }, [userId]);

  const refreshCounts = useCallback(() => {
    if (!userId) return;
    api.counts().then(setCounts, () => {
      // the sidebar numbers are not worth an error, the views show their own errors
    });
  }, [userId]);

  useEffect(() => {
    setCounts(null);
    refreshCounts();
  }, [refreshCounts]);

  const value = {
    users,
    usersError,
    userId,
    user: users.find((u) => u.id === userId) ?? null,
    setUserId,
    counts,
    refreshCounts,
  };
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export const useUser = () => useContext(UserContext);
