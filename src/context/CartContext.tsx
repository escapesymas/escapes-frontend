'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { apiRequest } from '../lib/constants';
import { useT } from '../lib/i18n';
import type { Product } from '../types';

/** Lo mínimo para añadir al carrito: un producto completo o una variante. */
export type CartProductInput = Partial<Product> & { id: number; price: number };

export interface CartItem {
  id: number;
  title: string;
  name?: string;
  slug: string;
  price: number;
  regularPrice?: number;
  sku: string;
  image: string;
  inStock: boolean;
  stock?: number;
  category: string;
  categorySlug?: string;
  description?: string;
  shortDescription?: string;
  quantity: number;
}

interface CartContextValue {
  cart: CartItem[];
  cartCount: number;
  addToCart: (product: CartProductInput, quantity?: number) => void;
  updateQuantity: (id: number, delta: number) => void;
  removeItem: (id: number) => void;
  clearCart: () => void;
  /**
   * Tras un pago: vacía el carrito, salvo que se haya pagado solo un pedido
   * preparado en el chat (entonces el carrito del cliente no se toca).
   */
  clearPaidCart: () => void;
  restoreCart: (items: CartItem[]) => void;
  restoreLastRemoved: () => void;
  syncPrices: (unitPrices: Record<string, number>) => void;
  /**
   * Correo del visitante para poder avisarle si deja el carrito apartado.
   * Para los que tienen cuenta manda el del JWT; este solo se usa en el aviso.
   */
  cartEmail: string;
  setCartEmail: (email: string) => void;
  /**
   * Cupón que el cliente tiene aplicado en el carrito. Se guarda con el
   * carrito (en el navegador y en el servidor) para que no se pierda al
   * recargar y para que el panel del chat pueda verlo.
   */
  promoCode: string | null;
  setPromoCode: (code: string | null) => void;
  isInitialized: boolean;
  /** El carrito del servidor ya se ha cargado para la sesión actual (no lo va a sustituir). */
  isSynced: boolean;
  /** Identificador del carrito en el servidor (para poder cerrarlo al comprar). */
  sessionToken: string | null;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const t = useT();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [cartEmail, setCartEmailState] = useState('');
  const [promoCode, setPromoCodeState] = useState<string | null>(null);
  const [lastRemovedItem, setLastRemovedItem] = useState<CartItem | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasFetchedDB, setHasFetchedDB] = useState(false);

  function generateUUID(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  // Initialize session token & load cart from local storage first
  useEffect(() => {
    let token = localStorage.getItem('escapes_cart_session_token');

    if (!token) {
      token = 'token_' + generateUUID();
      localStorage.setItem('escapes_cart_session_token', token);
    }

    setSessionToken(token);

    const saved = localStorage.getItem('escapesymas_cart');
    if (saved) {
      try {
        setCart(JSON.parse(saved));
      } catch (e) {
        console.error('Error parsing local cart:', e);
      }
    }
    const savedEmail = localStorage.getItem('escapesymas_cart_email');
    if (savedEmail) setCartEmailState(savedEmail);
    const savedPromo = localStorage.getItem('escapesymas_cart_promo');
    if (savedPromo) setPromoCodeState(savedPromo);
    setIsInitialized(true);
  }, []);

  // El correo del carrito se guarda en el navegador y se manda al backend con
  // cada sincronización: es lo que permite avisar al visitante que ha dejado
  // el carrito apartado (antes solo se avisaba a quien tenía cuenta).
  const setCartEmail = (email: string) => {
    const value = email.trim();
    setCartEmailState(value);
    try {
      if (value) localStorage.setItem('escapesymas_cart_email', value);
      else localStorage.removeItem('escapesymas_cart_email');
    } catch {}
  };

  // El cupón aplicado se guarda con el carrito: así no se pierde al recargar
  // y el panel (chat) puede saber si el cliente ya tiene un descuento puesto.
  const setPromoCode = (code: string | null) => {
    const value = (code || '').trim().toUpperCase();
    setPromoCodeState(value || null);
    try {
      if (value) localStorage.setItem('escapesymas_cart_promo', value);
      else localStorage.removeItem('escapesymas_cart_promo');
    } catch {}
  };

  // Cross-context cleanup: when the auth session changes (login OR logout),
  // drop whatever cart we had so a new user on a shared device doesn't
  // inherit the previous session. See audit 2026-08-15, findings #11/#12.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handler = () => {
      setCart([]);
      try { localStorage.removeItem('escapesymas_cart'); } catch {}
    };
    window.addEventListener('escapes:user-changed', handler);
    return () => window.removeEventListener('escapes:user-changed', handler);
  }, []);

  // Fetch cart from PostgreSQL when user logs in.
  // IMPORTANT: we never merge local (guest) cart with the server cart. On a
  // shared device a previous guest session would otherwise leak its items
  // into the next user's account. See audit 2026-08-15, finding #11.
  useEffect(() => {
    if (!sessionToken || !isInitialized) return;
    let cancelled = false;
    setHasFetchedDB(false);

    const fetchDBCart = async () => {
      try {
        if (user) {
          // Logged-in user: server is the source of truth, replace local.
          // El backend identifica al usuario por la cookie de sesión.
          const res = await apiRequest(`/cart?sessionToken=${encodeURIComponent(sessionToken)}`);
          if (!cancelled && res.ok) {
            const data = await res.json();
            if (data.items && Array.isArray(data.items)) {
              setCart(data.items);
            }
            // El cupón del servidor manda (el del navegador puede ser de otra sesión).
            if (data.promoCode) setPromoCode(data.promoCode);
          }
        }
        // Guests keep their localStorage cart as-is.
      } catch (e) {
        console.error('Failed to sync PostgreSQL cart on mount:', e);
      } finally {
        if (!cancelled) setHasFetchedDB(true);
      }
    };

    fetchDBCart();
    return () => { cancelled = true; };
  }, [user, sessionToken, isInitialized]);

  // Push cart updates to PostgreSQL and local storage
  useEffect(() => {
    if (!isInitialized || !sessionToken || !hasFetchedDB) return;

    localStorage.setItem('escapesymas_cart', JSON.stringify(cart));

    const syncToDB = async () => {
      try {
        await apiRequest('/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionToken, items: cart, guestEmail: cartEmail || undefined, promoCode: promoCode || null }),
        });
      } catch (e) {
        console.error('Failed to sync cart to database:', e);
      }
    };

    const timeout = setTimeout(syncToDB, 250);
    return () => clearTimeout(timeout);
  }, [cart, sessionToken, user, isInitialized, hasFetchedDB, cartEmail, promoCode]);

  // 10-Minute Inactivity Timer for Abandoned Cart Push Notification
  useEffect(() => {
    if (!isInitialized || cart.length === 0) return;

    let timer: NodeJS.Timeout;
    let hasNotified = false;

    const sendInactivityNotice = async () => {
      if (hasNotified) return;
      hasNotified = true;
      try {
        await apiRequest('/auth?action=inactivity-notification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user?.id ? String(user.id) : null, sessionToken })
        });
      } catch (e) {
        console.error('Error enviando notificación de inactividad:', e);
      }
    };

    const resetTimer = () => {
      hasNotified = false;
      if (timer) clearTimeout(timer);
      // 10 minutos = 600,000 ms
      timer = setTimeout(sendInactivityNotice, 10 * 60 * 1000);
    };

    resetTimer();

    const activityEvents = ['mousemove', 'keydown', 'scroll', 'click', 'touchstart'];
    activityEvents.forEach(evt => window.addEventListener(evt, resetTimer, { passive: true }));

    return () => {
      if (timer) clearTimeout(timer);
      activityEvents.forEach(evt => window.removeEventListener(evt, resetTimer));
    };
  }, [cart, user, sessionToken, isInitialized]);

  const addToCart = (product: CartProductInput, quantity: number = 1) => {
    const itemTitle = product.name || product.title || 'Producto';
    const itemImage = product.image || (product.images && product.images[0]?.src) || '';
    const itemCategory = product.category || '';

    const updated = setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      const newQty = existing ? existing.quantity + quantity : quantity;

      if (product.stock != null && newQty > product.stock) {
        return prev;
      }

      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: Math.min(newQty, product.stock ?? newQty) } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          title: itemTitle,
          slug: product.slug || '',
          // Precio que paga el cliente (con su descuento), no el PVP: el mismo que la ficha.
          price: product.salePrice != null && product.salePrice > 0 && product.salePrice < product.price
            ? product.salePrice
            : product.price,
          regularPrice: product.regularPrice || product.price,
          sku: product.sku || '',
          image: itemImage,
          inStock: product.inStock !== undefined ? product.inStock : true,
          stock: product.stock,
          category: itemCategory,
          categorySlug: product.categorySlug || '',
          description: product.description || '',
          shortDescription: product.shortDescription || '',
          quantity,
        },
      ];
    });

    showToast({ message: t('Añadido al carrito: {producto}', { producto: itemTitle }), type: 'success' });

    if (typeof window !== 'undefined') {
      const finalPrice = product.salePrice != null && product.salePrice > 0 && product.salePrice < product.price
        ? product.salePrice
        : product.price;
      window.dispatchEvent(new CustomEvent('eym_add_to_cart', {
        detail: {
          product: {
            id: product.id,
            name: itemTitle,
            price: finalPrice,
          },
          quantity,
        }
      }));
    }
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      )
    );
  };

  const removeItem = (id: number) => {
    const removed = cart.find((item) => item.id === id);
    setCart((prev) => prev.filter((item) => item.id !== id));
    if (removed) {
      setLastRemovedItem(removed);
      showToast({
        message: t('Producto eliminado'),
        type: 'info',
        duration: 5000,
        action: { label: t('Deshacer'), onClick: () => {
          setCart((prev) => [...prev, removed]);
          setLastRemovedItem(null);
        }},
      });
    }
  };

  const clearCart = () => {
    setCart([]);
    // Sin productos no hay carrito: el cupón se va con él.
    setPromoCode(null);
  };

  const clearPaidCart = () => {
    let onlyProposal = false;
    try {
      onlyProposal = sessionStorage.getItem('chat_proposal_mode') === 'solo';
      sessionStorage.removeItem('chat_proposal');
      sessionStorage.removeItem('chat_proposal_mode');
    } catch {}
    if (!onlyProposal) {
      setCart([]);
      setPromoCode(null);
      // El carrito del navegador se borra aquí mismo: si se deja, al volver a la
      // tienda el cliente ve otra vez lo que ya compró y el servidor lo vuelve
      // a apuntar como carrito abandonado (24/12/2026).
      try { localStorage.removeItem('escapesymas_cart'); } catch {}
    }
  };

  const restoreCart = (items: CartItem[]) => {
    setCart(items);
  };

  const restoreLastRemoved = () => {
    if (!lastRemovedItem) return;
    setCart((prev) => [...prev, lastRemovedItem]);
    setLastRemovedItem(null);
    showToast({ message: t('Restaurado: {producto}', { producto: lastRemovedItem.title }), type: 'success' });
  };

  /** Corrige los precios con los que cobra el servidor (/api/cart/quote). */
  const syncPrices = (unitPrices: Record<string, number>) => {
    setCart((prev) => {
      const changed = prev.some((it) => unitPrices[it.id] != null && Math.abs(unitPrices[it.id] - it.price) >= 0.005);
      if (!changed) return prev;
      return prev.map((it) => (unitPrices[it.id] != null ? { ...it, price: unitPrices[it.id] } : it));
    });
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        clearPaidCart,
        restoreCart,
        restoreLastRemoved,
        syncPrices,
        cartEmail,
        setCartEmail,
        promoCode,
        setPromoCode,
        isInitialized,
        isSynced: hasFetchedDB,
        sessionToken,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>');
  return ctx;
}
