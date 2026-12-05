import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

import { api } from '../utils/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pendingProduct, setPendingProduct] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api('/auth/session', { signal: controller.signal })
      .then(({ user: sessionUser }) => { if (!controller.signal.aborted) setUser(sessionUser); })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setSessionLoading(false); });
    return () => controller.abort();
  }, []);

  const isAuthenticated = Boolean(user);

  const openAuthModal = useCallback(() => {
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setPendingProduct(null);
    setPendingAction(null);
  }, []);

  const requestProductView = useCallback(
    (product, onAuthorized) => {
      if (user) {
        onAuthorized(product);
        return;
      }
      setPendingAction(null);
      setPendingProduct({ product, onAuthorized });
      setIsAuthModalOpen(true);
    },
    [user]
  );

  const requestProtectedAction = useCallback(
    (onAuthorized) => {
      if (user) {
        onAuthorized();
        return;
      }
      setPendingProduct(null);
      setPendingAction(() => onAuthorized);
      setIsAuthModalOpen(true);
    },
    [user]
  );

  const completeLogin = useCallback(
    (nextUser) => {
      setUser(nextUser);
      setIsAuthModalOpen(false);

      if (pendingProduct) {
        const { product, onAuthorized } = pendingProduct;
        setPendingProduct(null);
        if (typeof onAuthorized === 'function') {
          onAuthorized(product);
        }
      } else if (pendingAction) {
        const actionFn = pendingAction;
        setPendingAction(null);
        if (typeof actionFn === 'function') {
          actionFn();
        }
      }
    },
    [pendingProduct, pendingAction]
  );

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
    setPendingProduct(null);
    setPendingAction(null);
    setIsAuthModalOpen(false);
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const pendingProductValue = pendingProduct?.product || null;
  const value = useMemo(() => ({
    user,
    sessionLoading,
    isAuthenticated,
    isAuthModalOpen,
    pendingProduct: pendingProductValue,
    openAuthModal,
    closeAuthModal,
    requestProductView,
    requestProtectedAction,
    completeLogin,
    updateUser,
    logout,
  }), [
    user,
    sessionLoading,
    isAuthenticated,
    isAuthModalOpen,
    pendingProductValue,
    openAuthModal,
    closeAuthModal,
    requestProductView,
    requestProtectedAction,
    completeLogin,
    updateUser,
    logout,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
