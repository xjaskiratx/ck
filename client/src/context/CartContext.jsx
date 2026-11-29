import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';
import { useSavedItems } from './useSavedItems';
import {
  getProductPath,
  getProductIdentifier,
  getProductIdFromLocation,
} from '../utils/productUrl';

const WISHLIST_STORAGE_KEY = 'ck_wishlist_items';
const DEFAULT_DOCUMENT_TITLE = 'Chaman Knit | Wholesale Fashion – A World of Brands';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user } = useAuth();
  const canUseBuyerTools = !user || !user.role || user.role === 'buyer';
  const buyerId = canUseBuyerTools ? user?.id : undefined;
  const savedCart = useSavedItems('cart', 'ck_guest_cart', buyerId);
  const savedWishlist = useSavedItems('wishlist', WISHLIST_STORAGE_KEY, buyerId);
  const cart = canUseBuyerTools ? savedCart.items : [];
  const wishlistItems = canUseBuyerTools ? savedWishlist.items : [];
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [drawerView, setDrawerView] = useState('wishlist');
  const openCartDrawer = useCallback((view = 'wishlist') => {
    if (!canUseBuyerTools) return;
    setDrawerView(view);
    setIsCartOpen(true);
  }, [canUseBuyerTools]);
  const [selectedProduct, setSelectedProductState] = useState(null);
  const [productStatus, setProductStatus] = useState(() => getProductIdFromLocation() ? 'loading' : null);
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
        window.history.replaceState({ productId: getProductIdentifier(product) }, '', getProductPath(product));
      }
    } catch (error) {
      if (!controller.signal.aborted) setProductStatus(error.status === 404 ? 'missing' : 'error');
    }
  }, []);

  const setSelectedProduct = useCallback((product, { pushHistory = true } = {}) => {
    if (product) {
      const nextPath = getProductPath(product);
      if (pushHistory && window.location.pathname !== nextPath) {
        window.history.pushState(
          { productId: getProductIdentifier(product) },
          '',
          nextPath
        );
      }
    } else if (
      pushHistory &&
      (window.location.pathname !== '/' ||
        window.location.search.includes('product='))
    ) {
      window.history.pushState({}, '', '/');
    }
    void loadProduct(product ? getProductIdentifier(product) : null, Boolean(product && pushHistory));
  }, [loadProduct]);

  // Update document title for the active product
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (selectedProduct) {
      const brand = String(selectedProduct.brand || 'CHAMAN KNIT').toUpperCase();
      const name = selectedProduct.categoryName || selectedProduct.title || 'Product';
      document.title = `${brand} – ${name} | Chaman Knit`;
    } else {
      document.title = DEFAULT_DOCUMENT_TITLE;
    }
  }, [selectedProduct]);

  // Resolve product from URL on initial load and browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => { void loadProduct(getProductIdFromLocation(), true); };
    handlePopState();
    window.addEventListener('popstate', handlePopState);
    return () => {
      productRequest.current?.abort();
      window.removeEventListener('popstate', handlePopState);
    };
  }, [loadProduct]);

  const wishlist = useMemo(
    () => new Set(wishlistItems.map((item) => item.id)),
    [wishlistItems]
  );

  const wishlistCount = wishlistItems.length;

  const addToCart = (product) => {
    if (!canUseBuyerTools) return;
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
  const visibleList = drawerView === 'wishlist' ? savedWishlist : savedCart;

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
        wishlistCount,
        drawerListLoading: visibleList.loading,
        drawerListError: visibleList.error,
        retryDrawerList: visibleList.retry,
        toggleWishlist,
        isCartOpen: canUseBuyerTools && isCartOpen,
        canUseBuyerTools,
        setIsCartOpen,
        drawerView,
        setDrawerView,
        openCartDrawer,
        selectedProduct,
        setSelectedProduct,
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
