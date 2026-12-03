import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';
import { useSavedItems } from './useSavedItems';
import { trackEvent } from '../utils/visitAnalytics';
import { fadePageChange, pageHistoryEvent, replacePageUrl } from '../utils/pageNavigation';
import {
  getProductPath,
  getProductIdentifier,
  getProductIdFromLocation,
} from '../utils/productUrl';

const WISHLIST_STORAGE_KEY = 'ck_wishlist_items';

const CartContext = createContext();

export function CartProvider({ children, resolveProductRoute = true }) {
  const { user, sessionLoading } = useAuth();
  const accountId = user?.id;
  const canUseBuyerTools = !user || !user.role || ['buyer', 'admin'].includes(user.role);
  const buyerId = canUseBuyerTools ? user?.id : undefined;
  const savedCart = useSavedItems('cart', 'ck_guest_cart', buyerId);
  const savedWishlist = useSavedItems('wishlist', WISHLIST_STORAGE_KEY, buyerId);
  const cart = canUseBuyerTools ? savedCart.items : [];
  const wishlistItems = canUseBuyerTools ? savedWishlist.items : [];
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [drawerView, setDrawerView] = useState('cart');
  const openCartDrawer = useCallback((view = 'cart') => {
    if (!canUseBuyerTools) return;
    setDrawerView(view);
    setIsCartOpen(true);
  }, [canUseBuyerTools]);
  const [selectedProduct, setSelectedProductState] = useState(null);
  const [productStatus, setProductStatus] = useState(() => resolveProductRoute && getProductIdFromLocation() ? 'loading' : null);
  const productRequest = useRef(null);

  const loadProduct = useCallback(async (identifier, canonicalize = false) => {
    productRequest.current?.abort();
    setSelectedProductState(null);
    if (!identifier) {
      setProductStatus(null);
      return;
    }
    const controller = new AbortController();
    productRequest.current = controller;
    setProductStatus('loading');
    try {
      const endpoint = identifier.startsWith('/')
        ? `/products/resolve?${new URLSearchParams({ path: identifier })}`
        : `/products/${encodeURIComponent(identifier)}`;
      const product = await api(endpoint, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setSelectedProductState(product);
      setProductStatus(null);
      if (canonicalize && (window.location.pathname !== getProductPath(product) || window.location.search)) {
        replacePageUrl({ ...window.history.state, productId: getProductIdentifier(product) }, getProductPath(product));
      }
    } catch (error) {
      if (!controller.signal.aborted) setProductStatus(error.status === 401 ? 'locked' : error.status === 404 ? 'missing' : 'error');
    }
  }, []);

  const setSelectedProduct = useCallback((product, { pushHistory = true } = {}) => {
    const path = product ? getProductPath(product) : '/';
    const identifier = product ? getProductIdentifier(product) : null;
    if (pushHistory && (window.location.pathname !== path || window.location.search.includes('product='))) {
      fadePageChange(() => {
        const catalogueReturn = /^\/catalogue\/?$/.test(window.location.pathname)
          ? '/catalogue' + window.location.search
          : window.history.state?.catalogueReturn;
        window.history.pushState(product ? { productId: identifier, catalogueReturn } : {}, '', path);
        window.scrollTo({ top: 0, behavior: 'instant' });
        void loadProduct(identifier, Boolean(product));
      });
      return;
    }
    void loadProduct(identifier, Boolean(product && pushHistory));
  }, [loadProduct]);

  // Resolve product from URL on initial load and browser back/forward navigation
  useEffect(() => {
    if (!resolveProductRoute || sessionLoading) return;
    const handlePopState = () => {
      const identifier = getProductIdFromLocation();
      if (identifier && !accountId) {
        productRequest.current?.abort();
        setSelectedProductState(null);
        setProductStatus('locked');
        return;
      }
      void loadProduct(identifier, true);
    };
    handlePopState();
    window.addEventListener(pageHistoryEvent, handlePopState);
    return () => {
      productRequest.current?.abort();
      window.removeEventListener(pageHistoryEvent, handlePopState);
    };
  }, [accountId, loadProduct, resolveProductRoute, sessionLoading]);

  const wishlist = useMemo(
    () => new Set(wishlistItems.map((item) => item.id)),
    [wishlistItems]
  );

  const addToCart = (product) => {
    if (!canUseBuyerTools) return;
    trackEvent('bag_add');
    savedCart.change(product.id, (prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: Math.min(10000, item.quantity + 1) } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    if (!canUseBuyerTools) return;
    savedCart.change(productId, (prev) => prev.filter((item) => item.id !== productId));
  };

  const updateQuantity = (productId, delta) => {
    if (!canUseBuyerTools) return;
    savedCart.change(productId, (prev) =>
      prev
        .map((item) => {
          if (item.id === productId) {
            const newQty = Math.min(10000, item.quantity + delta);
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const toggleWishlist = (productOrId) => {
    if (!canUseBuyerTools) return;
    const targetId =
      typeof productOrId === 'object' && productOrId !== null
        ? productOrId.id || productOrId.artNo || productOrId.categoryName || productOrId.title
        : productOrId;
    if (!targetId) return;
    if (!wishlist.has(targetId)) trackEvent('wishlist_add');

    savedWishlist.change(targetId, (prev) => {
      const exists = prev.some((item) => item.id === targetId);
      if (exists) {
        return prev.filter((item) => item.id !== targetId);
      }
      const itemObj =
        typeof productOrId === 'object' && productOrId !== null
          ? { ...productOrId, id: targetId }
          : { id: targetId, title: String(targetId) };
      return [itemObj, ...prev];
    });
  };

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        addToCart,
        removeFromCart,
        updateQuantity,
        wishlist,
        wishlistItems,
        drawerListLoading: savedWishlist.loading || savedCart.loading,
        drawerListError: savedWishlist.error || savedCart.error,
        retryDrawerList: () => {
          savedWishlist.retry();
          savedCart.retry();
        },
        toggleWishlist,
        isCartOpen: canUseBuyerTools && isCartOpen,
        canUseBuyerTools,
        setIsCartOpen,
        drawerView,
        setDrawerView,
        openCartDrawer,
        selectedProduct,
        setSelectedProduct,
        updateSelectedProduct: setSelectedProductState,
        productStatus,
        retryProduct: () => loadProduct(getProductIdFromLocation(), true),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
