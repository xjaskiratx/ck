import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { getFullProducts } from '../data/products';
import {
  getProductPath,
  getProductIdentifier,
  getProductIdFromLocation,
  findProductByIdentifier
} from '../utils/productUrl';

const WISHLIST_STORAGE_KEY = 'ck_wishlist_items';
const DEFAULT_DOCUMENT_TITLE = 'Chaman Knit | Wholesale Fashion – A World of Brands';

function loadStoredWishlist() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [wishlistItems, setWishlistItems] = useState(() => loadStoredWishlist());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProductState] = useState(null);

  const setSelectedProduct = useCallback((product, options = {}) => {
    const { pushHistory = true } = options;
    setSelectedProductState(product);

    if (typeof window === 'undefined') return;

    if (product) {
      const nextPath = getProductPath(product);
      if (pushHistory && window.location.pathname !== nextPath) {
        window.history.pushState(
          { productId: getProductIdentifier(product) },
          '',
          nextPath
        );
      }
      window.scrollTo(0, 0);
    } else if (
      pushHistory &&
      (window.location.pathname !== '/' ||
        window.location.search.includes('product='))
    ) {
      window.history.pushState({}, '', '/');
    }
  }, []);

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
    let active = true;

    const resolveFromUrl = async (replaceCanonical = false) => {
      const identifier = getProductIdFromLocation();
      if (!identifier) {
        if (active) setSelectedProductState(null);
        return;
      }

      try {
        const allProducts = await getFullProducts();
        if (!active) return;
        const matched = findProductByIdentifier(allProducts, identifier);
        if (matched) {
          setSelectedProductState(matched);
          if (replaceCanonical) {
            const canonical = getProductPath(matched);
            if (window.location.pathname !== canonical || window.location.search) {
              window.history.replaceState(
                { productId: getProductIdentifier(matched) },
                '',
                canonical
              );
            }
          }
        }
      } catch {
        // Ignore data load failure
      }
    };

    resolveFromUrl(true);

    const handlePopState = () => {
      resolveFromUrl(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      active = false;
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistItems]);

  const wishlist = useMemo(
    () => new Set(wishlistItems.map((item) => item.id)),
    [wishlistItems]
  );

  const wishlistCount = wishlistItems.length;

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const updateQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const toggleWishlist = (productOrId) => {
    const targetId =
      typeof productOrId === 'object' && productOrId !== null
        ? productOrId.id || productOrId.artNo || productOrId.categoryName || productOrId.title
        : productOrId;
    if (!targetId) return;

    setWishlistItems((prev) => {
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
        wishlistCount,
        toggleWishlist,
        isCartOpen,
        setIsCartOpen,
        selectedProduct,
        setSelectedProduct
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
