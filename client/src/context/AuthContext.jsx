import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AUTH_STORAGE_KEY = 'ck_auth_user';

const AuthContext = createContext();

function loadStoredUser() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.name === 'string' && typeof parsed.phone === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadStoredUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pendingProduct, setPendingProduct] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  // Sync login/logout across browser tabs
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === AUTH_STORAGE_KEY) {
        setUser(loadStoredUser());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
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
    ({ name, phone }) => {
      const nextUser = {
        name: name.trim(),
        phone: phone.trim(),
        verifiedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
      } catch {
        // Ignore storage quota errors
      }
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

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setUser(null);
    setPendingProduct(null);
    setPendingAction(null);
    setIsAuthModalOpen(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isAuthModalOpen,
        pendingProduct: pendingProduct?.product || null,
        openAuthModal,
        closeAuthModal,
        requestProductView,
        requestProtectedAction,
        completeLogin,
        logout,
      }}
    >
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
