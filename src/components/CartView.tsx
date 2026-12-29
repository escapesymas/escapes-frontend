'use client';

import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import Image from 'next/image';
import { Trash2, Plus, Minus, ShoppingBag, Truck, ArrowLeft, ArrowRight, AlertCircle, RotateCcw, Loader2, Package, ShieldCheck, Lock, Repeat, Gift } from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { tiktokServerContext } from '../lib/tiktok';
import { trackEvent as trackUmami, short } from '../lib/umami';
import { useCart, CartItem, CartProductInput } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Link from '../lib/i18n/Link';
import { MARKETING_TIERS, MAX_CART_DISCOUNT, FREE_SHIPPING_MIN, DELIVERY_ES, DELIVERY_EU, PHONE_REGEX, getImageUrl, formatOrderNumber, apiRequest } from '../lib/constants';
import { PaisEnvio, MENSAJE_DESTINO, paisDeCp, cpCompleto, errorDestino } from '../lib/envio';
import { Product } from '../types';
import CartProgressBar from './CartProgressBar';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import StripePaymentForm from './StripePaymentForm';
import { IS_STAGING } from '../lib/appEnv';
import { getStripeKey } from '../lib/stripeKey';
import OrderSuccessView from './OrderSuccessView';
import EmptyCartView from './EmptyCartView';
import KlarnaPlazos from './KlarnaPlazos';
import { useIdioma, type Valores } from '../lib/i18n';
import { useNombreTraducido, useCategoria } from '../lib/i18n/catalogo';

// Audit 2026-08-15, finding #41: hardcoded pk_live_ was committed.
// Fix: NEVER bake a real publishable key into the bundle. The key MUST come
// from NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY at build time. If it is missing we
// surface a clear runtime error instead of silently falling back to a secret.
// La clave publicable de Stripe sale de lib/stripeKey (la comparten el carrito y «Mis pedidos»).





interface CartViewProps {
  onContinueShopping?: () => void;
  initialStep?: 'cart' | 'checkout';
}

interface SavedAddress {
  id: string;
  alias: string;
  type: 'envio' | 'fiscal';
  address_1: string;
  city: string;
  postcode: string;
  phone: string;
  nif?: string;
}

// Lo que `addToCart` acepta; los pedidos recuperados y las propuestas del chat llegan con otra forma y se convierten aquí.
type CartProductArg = CartProductInput;

/** Línea de un pedido preparado por un asesor, tal como la devuelve la API del chat (precios en céntimos). */
/** Título de una línea del carrito en el idioma de la tienda (solo pinta). */
function TituloLinea({ id, original, className }: { id: number; original: string; className: string }) {
  const nombre = useNombreTraducido(id, original);
  return <h3 className={className}>{nombre}</h3>;
}

interface ProposalItem {
  id: number;
  name: string;
  slug?: string;
  sku?: string;
  price: number;
  sale_price?: number | null;
  image?: string;
  in_stock?: boolean;
  stock?: number;
  brand?: string;
  quantity: number;
}

// Texto del aviso de carrito recuperado/reabierto (se traduce al pintarlo, según el idioma).
function textoRecuperacion(m: { reabierto: boolean; n: number; cupon?: string }, t: (texto: string, valores?: Valores) => string) {
  const base = m.reabierto
    ? (m.n === 1
      ? t('Carrito reabierto · 1 producto añadido. Esta vez te avisaremos si no completas el pago.')
      : t('Carrito reabierto · {n} productos añadidos. Esta vez te avisaremos si no completas el pago.', { n: m.n }))
    : (m.n === 1
      ? t('Carrito recuperado · 1 producto añadido.')
      : t('Carrito recuperado · {n} productos añadidos.', { n: m.n }));
  return m.cupon ? `${base} ${t('Hemos aplicado tu cupón {cupon}.', { cupon: m.cupon })}` : base;
}

export default function CartView({ onContinueShopping, initialStep = 'cart' }: CartViewProps) {
  const cartCtx = useCart();
  const { addToCart, isInitialized, isSynced, cartEmail, setCartEmail } = cartCtx;
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  // Idioma de la tienda: los textos visibles pasan por t(); pedidos, precios y analítica no cambian.
  const { idioma, t } = useIdioma();
  const tc = useCategoria();
  const locale = idioma === 'pt' ? 'pt-PT' : 'es-ES';

  // Pedido preparado por un asesor en el chat. «Solo este pedido»: se paga
  // aparte con sus productos y el carrito del cliente no se toca. «Añadirlo a mi
  // carrito»: se suman al carrito y se paga todo junto.
  const [proposalCart, setProposalCart] = useState<CartItem[] | null>(null);
  const [proposalAgent, setProposalAgent] = useState<string | null>(null);
  const [proposalChoice, setProposalChoice] = useState<{ token: string; agentName: string; items: CartItem[] } | null>(null);
  const cart = proposalCart ?? cartCtx.cart;
  const clearCart = () => (proposalCart ? setProposalCart([]) : cartCtx.clearCart());
  const updateQuantity = (id: number, delta: number) => (proposalCart
    ? setProposalCart((prev) => (prev || []).map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(i.stock ?? 99, i.quantity + delta)) } : i)))
    : cartCtx.updateQuantity(id, delta));
  const removeItem = (id: number) => (proposalCart
    ? setProposalCart((prev) => (prev || []).filter((i) => i.id !== id))
    : cartCtx.removeItem(id));

  // Enlaces que traen productos (pedido del chat o carrito recuperado): mientras
  // se cargan, el checkout no debe mandar a la portada por tener el carrito vacío.
  // El estado sirve para pintar; la ref, para los efectos (sin depender del render).
  // La ref se calcula ya; el estado empieza en false como en el servidor y se
  // activa antes del primer pintado: si no, el HTML del servidor («carrito
  // vacío») no coincidía con el del navegador («{t('Cargando tu pedido…')}») y React
  // daba el error #418 y volvía a pintar la página entera.
  const [linkPending, setLinkPending] = useState(false);
  const linkPendingRef = useRef<boolean | null>(null);
  if (linkPendingRef.current === null) {
    linkPendingRef.current = typeof window !== 'undefined' && (
      /[?&](propuesta|recover)=/.test(window.location.search)
      || (initialStep === 'checkout' && (() => { try { return sessionStorage.getItem('chat_proposal_mode') === 'solo'; } catch { return false; } })())
    );
  }
  useLayoutEffect(() => { if (linkPendingRef.current) setLinkPending(true); }, []);
  const clearLinkPending = () => { linkPendingRef.current = false; setLinkPending(false); };
  const proposalLoadedRef = useRef(false);

  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoType, setPromoType] = useState<string | null>(null);
  const [promoValue, setPromoValue] = useState<number>(0);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoRequiresAuth, setPromoRequiresAuth] = useState(false);
  const [promoSuccessMsg, setPromoSuccessMsg] = useState<string | null>(null);
  const [recoveryMessage, setRecoveryMessage] = useState<{ reabierto: boolean; n: number; cupon?: string } | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  // Cross-selling / Recommendations
  const [recommended, setRecommended] = useState<Product[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Checkout form state
  const [isCheckingOut, setIsCheckingOut] = useState(initialStep === 'checkout');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [shippingData, setShippingData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    address1: user?.billing?.address_1 || '',
    city: user?.billing?.city || '',
    postcode: user?.billing?.postcode || '',
    country: paisDeCp(user?.billing?.postcode),
    phone: user?.billing?.phone || '',
    nif: user?.billing?.nif || '',
  });
  const [dynamicShippingCost, setDynamicShippingCost] = useState<number | null>(null);
  const [isEstimatingShipping, setIsEstimatingShipping] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  // Productos que ya no se pueden cobrar en la cantidad pedida: se muestran
  // con la acción de ajustarlos, para no dejar al cliente en un callejón.
  const [stockIssues, setStockIssues] = useState<{ id: number; title: string; requested: number; available: number }[] | null>(null);
  const [completedOrder, setCompletedOrder] = useState<{ orderId: string; total?: number } | null>(null);
  const [billingDifferent, setBillingDifferent] = useState(false);
  // Correo del visitante en el carrito: se escribe aquí (no solo al pagar) para
  // poder avisar si deja el carrito apartado. Antes solo se avisaba a quien
  // tenía cuenta, y eran 41 de 51 carritos abandonados los que se perdían.
  const [emailCarrito, setEmailCarrito] = useState('');
  useEffect(() => {
    if (!emailCarrito && cartEmail) setEmailCarrito(cartEmail);
  }, [cartEmail, emailCarrito]);
  // Si ya escribió el correo en el carrito, el checkout lo lleva puesto.
  useEffect(() => {
    if (!user && cartEmail && !shippingData.email) {
      setShippingData((prev) => ({ ...prev, email: cartEmail }));
    }
  }, [cartEmail, user, shippingData.email]);
  const [billingData, setBillingData] = useState({
    companyName: (user?.billing as { company?: string } | undefined)?.company || '',
    nif: user?.billing?.nif || '',
    address1: user?.billing?.address_1 || '',
    city: user?.billing?.city || '',
    postcode: user?.billing?.postcode || '',
  });

  // En portugués, el país por defecto del envío es Portugal, si aún no hay código postal.
  // Depende solo del idioma: no pisa un código postal que ya haya escrito el cliente.
  useEffect(() => {
    if (idioma !== 'pt') return;
    setShippingData((prev) => (prev.postcode ? prev : { ...prev, country: 'PT' }));
  }, [idioma]);

  // Stripe payment state
  const initialStripeKey = getStripeKey();
  const [stripePromise, setStripePromise] = useState<ReturnType<typeof loadStripe> | null>(() =>
    initialStripeKey ? loadStripe(initialStripeKey) : null
  );
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [stripePaymentOrderId, setStripePaymentOrderId] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  /** La pasarela (Stripe.js) no se ha podido cargar en este navegador. */
  const [paymentLoadError, setPaymentLoadError] = useState<string | null>(null);

  // Sync profile details and saved address selector if they load later
  useEffect(() => {
  const syncProfile = async () => {
    if (!user) return;
    const saved = Array.isArray(user.billing?.addresses) ? (user.billing.addresses as SavedAddress[]) : [];
    if (saved.length > 0) {
      const firstAddr = saved[0];
      setSelectedAddressId(firstAddr.id);
      setShippingData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        address1: firstAddr.address_1,
        city: firstAddr.city,
        postcode: firstAddr.postcode,
        country: paisDeCp(firstAddr.postcode),
        phone: firstAddr.phone,
        nif: firstAddr.nif || '',
      });
    } else {
      setSelectedAddressId('new');
      setShippingData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        address1: user.billing?.address_1 || '',
        city: user.billing?.city || '',
        postcode: user.billing?.postcode || '',
        country: paisDeCp(user.billing?.postcode),
        phone: user.billing?.phone || '',
        nif: user.billing?.nif || '',
      });
    }
  };
  syncProfile();
}, [user]);

  // Guard: si llegamos a /checkout con carrito vacío, redirigir a /
  useEffect(() => {
    if (initialStep !== 'checkout') return;
    if (!isInitialized || linkPendingRef.current) return;
    if (!cart || cart.length === 0) {
      window.location.href = '/?emptyCart=1';
    }
  }, [initialStep, cart, isInitialized]);

  // Carrito abandonado: si la URL trae ?recover=TOKEN, restaurar productos del snapshot
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const recoverToken = url.searchParams.get('recover');
    if (!recoverToken || !/^[0-9a-f-]{36}$/i.test(recoverToken)) return;
    if (sessionStorage.getItem(`recovered_${recoverToken}`)) return;

    (async () => {
      try {
        const res = await fetch(`/api/cart/recover/${recoverToken}`);
        if (!res.ok) {
          setRecoveryError(res.status === 404 ? 'Carrito no encontrado o enlace expirado' : 'Error al recuperar carrito');
          return;
        }
        const data = await res.json();
        if (!Array.isArray(data.cart) || data.cart.length === 0) {
          setRecoveryError('El carrito no contiene productos');
          return;
        }
        for (const it of data.cart) {
          addToCart({
            id: it.id || it.productId,
            sku: it.sku || '',
            slug: it.slug || '',
            name: it.name || it.title || 'Producto',
            price: typeof it.price === 'number' ? it.price : (parseInt(it.price) || 0) / 100,
            regularPrice: typeof it.regularPrice === 'number' ? it.regularPrice : (typeof it.price === 'number' ? it.price : (parseInt(it.price) || 0) / 100),
            salePrice: null,
            stock: typeof it.stock === 'number' ? it.stock : 999,
            inStock: true,
            brand: it.brand || '',
            category: it.category || '',
            categorySlug: it.categorySlug || '',
            image: it.image || it.src || '',
            title: it.name || it.title || 'Producto',
          } as unknown as CartProductArg, Math.max(1, parseInt(it.quantity) || 1));
        }
        sessionStorage.setItem(`recovered_${recoverToken}`, '1');
        setRecoveryMessage({ reabierto: !!data.already_recovered, n: data.cart.length });
        // Recordatorios con descuento: el correo trae un cupón de un solo uso
        // que se aplica aquí sin que el cliente tenga que escribirlo.
        if (typeof data.coupon_code === 'string' && data.coupon_code) {
          setPromoCodeInput(data.coupon_code);
          applyPromoCode(data.coupon_code);
          setRecoveryMessage((prev) => (prev ? { ...prev, cupon: data.coupon_code } : prev));
        }
        url.searchParams.delete('recover');
        window.history.replaceState({}, '', url.toString());
        clearLinkPending();
      } catch {
        setRecoveryError('Error de conexión al recuperar carrito');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pedido preparado por un asesor en el chat (/checkout?propuesta=token).
  const proposalToCart = (items: ProposalItem[]): CartItem[] => items.map((it) => ({
    id: it.id, title: it.name, name: it.name, slug: it.slug || it.sku || '', sku: it.sku || '',
    price: (it.sale_price ?? it.price) / 100, regularPrice: it.price / 100, image: it.image || '',
    inStock: !!it.in_stock, stock: it.stock, category: it.brand || '', categorySlug: '', quantity: it.quantity,
  }));

  const startProposal = (token: string, agentName: string, items: CartItem[], mode: 'solo' | 'merge') => {
    try {
      // Pedido del asesor abierto por el cliente (una vez por propuesta, no al recargar).
      if (sessionStorage.getItem('chat_proposal') !== token) trackUmami('chat_proposal_open', { mode, items: items.length });
      sessionStorage.setItem('chat_proposal', token);
      sessionStorage.setItem('chat_proposal_mode', mode);
    } catch {}
    setProposalAgent(agentName);
    if (mode === 'solo') {
      setProposalCart(items);
    } else {
      for (const it of items) addToCart(it as unknown as CartProductArg, it.quantity);
    }
    setProposalChoice(null);
    clearLinkPending();
  };

  /** Deja de pagar el pedido del chat aparte y vuelve a su carrito. */
  const exitProposal = () => {
    try { sessionStorage.removeItem('chat_proposal'); sessionStorage.removeItem('chat_proposal_mode'); } catch {}
    setProposalCart(null);
    setProposalAgent(null);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || proposalLoadedRef.current) return;
    const url = new URL(window.location.href);
    let token = url.searchParams.get('propuesta');
    let restoring = false;
    if (!token) {
      // Recarga del checkout pagando «solo este pedido»: se recupera; en la
      // página del carrito se sale de ese modo y se ve el carrito propio.
      let mode: string | null = null;
      try { mode = sessionStorage.getItem('chat_proposal_mode'); token = sessionStorage.getItem('chat_proposal'); } catch {}
      if (mode !== 'solo' || !token) return;
      if (initialStep !== 'checkout') { exitProposal(); return; }
      restoring = true;
    }
    if (!token || !/^[0-9a-f-]{36}$/i.test(token)) return;
    // Se espera a la sesión y al carrito del servidor: si llegaran después,
    // sustituirían los productos.
    if (authLoading || !isInitialized || !isSynced) return;
    proposalLoadedRef.current = true;
    (async () => {
      try {
        const res = await fetch(`/api/chat/proposal/${token}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (restoring) { exitProposal(); clearLinkPending(); return; }
          setRecoveryError(data.error || 'No se pudo cargar el pedido preparado');
          return;
        }
        const items = proposalToCart(data.items || []);
        const agentName = data.agentName || 'tu asesor';
        url.searchParams.delete('propuesta');
        window.history.replaceState({}, '', url.toString());
        // Sin nada en su carrito (o recargando) no hay nada que preguntar.
        if (restoring || cartCtx.cart.length === 0) startProposal(token!, agentName, items, 'solo');
        else setProposalChoice({ token: token!, agentName, items });
      } catch {
        setRecoveryError('Error de conexión al cargar el pedido preparado');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isInitialized, isSynced]);

  // Procesar resultado de pago al montar el carrito (redirect de Klarna/Bizum)
  useEffect(() => {
  if (typeof window === 'undefined') return;
  const redirectResult = sessionStorage.getItem('stripe_redirect_result');
  if (!redirectResult) return;
  sessionStorage.removeItem('stripe_redirect_result');

  const processRedirect = async () => {
    try {
      const { paymentIntentId, redirectStatus, orderId } = JSON.parse(redirectResult);
      if (redirectStatus === 'succeeded' && orderId) {
        await finalizeStripeOrder(orderId, paymentIntentId);
        trackEvent.clearBeginCheckoutEventId();
      } else {
        setOrderError('El pago no se completó. Ha sido cancelado o rechazado por el banco.');
        trackUmami('payment_error', { reason: 'rechazado_o_cancelado_en_el_banco' });
        setShowPaymentModal(false);
      }
    } catch (e) {
      console.error('Error processing redirect result:', e);
    }
  };
  processRedirect();
}, []);

  const finalizeStripeOrder = async (orderId: string, paymentIntentId: string) => {
    try {
      const finalizeRes = await apiRequest('/orders/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          paymentId: paymentIntentId,
          status: 'processing',
          tiktok: tiktokServerContext(),
        })
      });
      if (finalizeRes.ok) {
        setCompletedOrder({ orderId, total: 0 });
        if (proposalCart) { setProposalCart(null); setProposalAgent(null); }
        cartCtx.clearPaidCart();
        trackEvent.clearBeginCheckoutEventId();
        setShowPaymentModal(false);
      } else {
        const errData = await finalizeRes.json();
        setPaymentError(errData.error || 'Error al confirmar el pago en el servidor.');
        setOrderError(errData.error || 'Error al confirmar el pago en el servidor.');
        trackUmami('payment_error', { reason: short(errData.error || 'confirmar_pago_servidor') });
      }
    } catch {
      setPaymentError('Error de red al confirmar el pago.');
      setOrderError('Error de red al confirmar el pago.');
    }
  };

  const stripePaymentOnSuccess = async (paymentIntentId: string) => {
    if (!stripePaymentOrderId) return;
    await finalizeStripeOrder(stripePaymentOrderId, paymentIntentId);
  };

  // Load recommended products
  useEffect(() => {
    const loadRecs = async () => {
      setLoadingRecs(true);
      try {
        const res = await apiRequest('/catalog/products?per_page=6');
        if (res.ok) {
          const data = await res.json();
          // Filter out items already in the cart and select cheap ones
          const products = data.products || data || [];
          const filtered = (Array.isArray(products) ? products : [])
            .filter((p: Product) => !cart.some((item) => item.id === p.id))
            .slice(0, 4);
          setRecommended(filtered);
        }
      } catch (e) {
        console.error('Error fetching recommendations:', e);
      } finally {
        setLoadingRecs(false);
      }
    };
    loadRecs();
  }, [cart]);

  const applyPromoCode = async (code: string) => {
    setPromoError(null);
    setPromoRequiresAuth(false);
    setPromoSuccessMsg(null);
    const upperCode = code.trim().toUpperCase();

    try {
      const res = await apiRequest('/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: upperCode, subtotal }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedPromo(data.code);
        setPromoType(data.type);
        setPromoValue(data.value);
        setPromoSuccessMsg(`Cupón ${data.code} aplicado con éxito.`);
        setPromoRequiresAuth(false);
        // Se guarda con el carrito: no se pierde al recargar y el panel del
        // chat puede ver que el cliente ya tiene un descuento puesto.
        cartCtx.setPromoCode(data.code);
      } else {
        setPromoError(data.error || 'Cupón no válido');
        setPromoRequiresAuth(Boolean(data.requiresAuth));
      }
    } catch {
      setPromoError('Error al validar el cupón. Inténtalo de nuevo.');
      setPromoRequiresAuth(false);
    }
  };

  const removePromoCode = () => {
    setAppliedPromo(null);
    setPromoType(null);
    setPromoValue(0);
    setPromoSuccessMsg(null);
    setPromoError(null);
    setPromoRequiresAuth(false);
    setPromoCodeInput('');
    cartCtx.setPromoCode(null);
  };

  // Al abrir el carrito, el cupón guardado se vuelve a poner. Si ha caducado o
  // ya no vale, se quita (así el panel no enseña un descuento que el cliente
  // no tiene). Sin importe: el mínimo de compra lo mira el presupuesto al pagar.
  useEffect(() => {
    const code = cartCtx.promoCode;
    if (!code || appliedPromo) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiRequest('/coupons/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (data.valid) {
          setAppliedPromo(data.code);
          setPromoType(data.type);
          setPromoValue(data.value);
        } else {
          cartCtx.setPromoCode(null);
        }
      } catch {
        // Si no se puede validar, se deja como está: el presupuesto lo dirá al pagar.
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartCtx.promoCode]);

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Fetch dynamic shipping cost when postcode or subtotal changes
  useEffect(() => {
    if (!isCheckingOut) return;
    
    const estimateShipping = async () => {
      if (!shippingData.postcode) return;
      setIsEstimatingShipping(true);
      try {
        const res = await apiRequest('/shipping-estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            country: shippingData.country,
            zipCode: shippingData.postcode,
            subtotalEur: subtotal
          })
        });
        if (res.ok) {
          const data = await res.json();
          setDynamicShippingCost(typeof data.shippingCost === 'number' ? data.shippingCost : null);
        } else {
          setDynamicShippingCost(null);
        }
      } catch (err) {
        console.warn('Failed to estimate shipping, using default', err);
        setDynamicShippingCost(null);
      } finally {
        setIsEstimatingShipping(false);
      }
    };
    
    // Add a small debounce if typing zipCode
    const timeout = setTimeout(() => {
      estimateShipping();
    }, 500);
    
    return () => clearTimeout(timeout);
  }, [shippingData.postcode, shippingData.country, subtotal, isCheckingOut]);

  // Marketing Tier Logic
  const getTier = (amount: number) => {
    if (amount >= MARKETING_TIERS.ORO.min) return MARKETING_TIERS.ORO;
    if (amount >= MARKETING_TIERS.PLATA.min) return MARKETING_TIERS.PLATA;
    return MARKETING_TIERS.BRONCE;
  };

  const currentTier = getTier(subtotal);
  const tierDiscount = (subtotal * currentTier.discount) / 100;

  // Primer pintado (lo bueno viene de /api/cart/quote): tramo + cupón como mucho MAX_CART_DISCOUNT %.
  let promoDiscount = 0;
  if (appliedPromo && promoType === 'percent') {
    const promoPct = Math.max(0, Math.min(promoValue, MAX_CART_DISCOUNT - currentTier.discount));
    promoDiscount = (subtotal * promoPct) / 100;
  } else if (appliedPromo && promoType === 'fixed') {
    promoDiscount = promoValue / 100; // cents to euros
  }

  const isFreeShippingPromo = appliedPromo && promoType === 'free_shipping';
  const qualifiesForFreeShipping = subtotal >= FREE_SHIPPING_MIN;
  const localFreeShipping = isFreeShippingPromo || qualifiesForFreeShipping || currentTier.shipping === 0 || dynamicShippingCost === 0;

  // Use dynamic shipping cost if available, otherwise fallback to tier logic for initial render
  const baseShippingCost = localFreeShipping ? 0 : (dynamicShippingCost !== null ? dynamicShippingCost : currentTier.shipping);

  // Importes del servidor (/api/cart/quote): el mismo cálculo que cobra el pedido,
  // con el impuesto del código postal (Canarias, Ceuta y Melilla sin IVA). El
  // cálculo local de arriba solo se usa hasta que llega la respuesta.
  const quoteKey = JSON.stringify([cart.map((i) => [i.id, i.quantity]), shippingData.postcode, shippingData.country, appliedPromo, proposalAgent]);
  // `destino`: el servidor dice si el código postal se puede enviar (España peninsular, Baleares y Portugal continental).
  const [serverQuote, setServerQuote] = useState<{ key: string; subtotal: number; discount: number; discountCapped?: boolean; shipping: number; total: number; taxRate: number; taxLabel: string; belowMinimum?: boolean; minimumMessage?: string | null; destino?: { permitido: boolean; mensaje?: string }; promo?: { code: string; valid: boolean; error?: string; note?: string } | null } | null>(null);
  useEffect(() => {
    if (cart.length === 0) return;
    const ctrl = new AbortController();
    const retardo = setTimeout(async () => {
      try {
        const res = await apiRequest('/cart/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            // Precios pactados con el asesor del chat (los aplica el servidor).
            chatProposal: (() => { try { return sessionStorage.getItem('chat_proposal') || undefined; } catch { return undefined; } })(),
            cart: cart.map((i) => ({ id: i.id, quantity: i.quantity })),
            country: shippingData.country,
            postcode: cpCompleto(shippingData.country, shippingData.postcode) ? shippingData.postcode.replace(/\s/g, '') : '',
            promoCode: appliedPromo,
          }),
          signal: ctrl.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setServerQuote({ key: quoteKey, ...data });
          // Cada línea con el precio que se cobra (carritos guardados con el PVP antiguo).
          if (!proposalCart && data.unitPrices) cartCtx.syncPrices(data.unitPrices);
        }
      } catch { /* se queda el cálculo local */ }
    }, 300);
    return () => { clearTimeout(retardo); ctrl.abort(); };
  }, [quoteKey]);
  const quote = serverQuote && serverQuote.key === quoteKey ? serverQuote : null;
  // Destino no admitido: primero lo que se ve en el formulario (CP de Canarias, Ceuta…) y, si no, lo que diga el servidor.
  const destinoError = errorDestino(shippingData.country, shippingData.postcode) ?? (quote?.destino && !quote.destino.permitido ? (quote.destino.mensaje ?? MENSAJE_DESTINO) : null);

  const isFreeShipping = quote ? quote.shipping === 0 : localFreeShipping;
  const shippingCost = quote ? quote.shipping : baseShippingCost;
  const discountAmount = quote ? quote.discount : tierDiscount + promoDiscount;
  // El envío se enseña y se suma ya en el carrito (23/11/2026): antes ponía «se calculará en la pantalla de pago» y el total no lo llevaba, así que el cliente
  // veía los 19,99 € por primera vez en el último paso (carrito mediano de 27 €: 6 de las 7 personas que pulsaron «Tramitar pedido» en noviembre se fueron al momento).
  const total = quote
    ? Math.max(0, quote.total)
    : Math.max(0, subtotal + shippingCost - discountAmount);
  // Sin IVA (Canarias, Ceuta, Melilla): el subtotal se muestra ya sin IVA.
  // Si el destino no admite envío, no se enseña nada de impuestos del destino (IGIC, aduanas, «sin IVA»).
  const taxExempt = !!quote && quote.taxRate === 0;
  // Si el destino no admite envío, no se enseña nada de impuestos del destino (IGIC, aduanas, «sin IVA»).
  const mostrarExencion = taxExempt && !destinoError;
  const shownSubtotal = quote ? quote.subtotal : subtotal;
  const itemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingOrder(true);
    setOrderError(null);

    // El código postal se acepta con espacios alrededor («28001 »): con el teclado
    // del móvil o al pegar es lo más normal, y antes bloqueaba el checkout.
    if (!cpCompleto(shippingData.country, shippingData.postcode)) {
      setOrderError(shippingData.country === 'PT'
        ? 'El código postal de Portugal tiene el formato 1000-001.'
        : 'El código postal debe tener 5 dígitos (ej. 28001).');
      trackUmami('checkout_error', { step: 'formulario', reason: 'codigo_postal' });
      setIsSubmittingOrder(false);
      return;
    }
    // Destino fuera de la zona de envío (Canarias, Ceuta, Melilla, Madeira, Azores…).
    const msgDestino = errorDestino(shippingData.country, shippingData.postcode);
    if (msgDestino) {
      setOrderError(msgDestino);
      trackUmami('checkout_error', { step: 'formulario', reason: 'destino' });
      setIsSubmittingOrder(false);
      return;
    }
    if (!PHONE_REGEX.test(shippingData.phone)) {
      setOrderError('El teléfono no es válido (ej. 600123456).');
      trackUmami('checkout_error', { step: 'formulario', reason: 'telefono' });
      setIsSubmittingOrder(false);
      return;
    }
    if (!user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shippingData.email)) {
      setOrderError('Introduce un email válido para enviarte la confirmación del pedido.');
      trackUmami('checkout_error', { step: 'formulario', reason: 'email' });
      setIsSubmittingOrder(false);
      return;
    }

    try {
      const res = await apiRequest('/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cart: cart.map((item) => ({ id: item.id, quantity: item.quantity })),
          // El token del carrito: el servidor lo cierra al crear el pedido, para
          // que no quede en el panel como «abandonado» (24/12/2026).
          sessionToken: cartCtx.sessionToken || undefined,
          shippingData,
          billingData: billingDifferent ? billingData : null,
          paymentMethod: 'stripe',
          promoCode: appliedPromo,
          chatProposal: (() => { try { return sessionStorage.getItem('chat_proposal') || undefined; } catch { return undefined; } })(),
        }),
      });

      const orderData = await res.json();
      if (!res.ok) {
        // Stock insuficiente: el servidor dice qué productos y de qué cantidad.
        // Antes era un error genérico sin salida: el cliente tenía que quitar el
        // artículo a mano y volver a intentarlo.
        if (res.status === 409 && Array.isArray(orderData.stockErrors)) {
          const errores = orderData.stockErrors as { id: number; requested: number; available: number }[];
          const issues = errores.map((e) => {
            const id = Number(e.id);
            return {
              id,
              title: cart.find((i) => i.id === id)?.title || `Producto ${id}`,
              requested: Number(e.requested) || 0,
              available: Number(e.available) || 0,
            };
          });
          setStockIssues(issues);
          setOrderError('Hay que ajustar el carrito antes de pagar.');
          trackUmami('checkout_error', { step: 'pedido', reason: 'stock_insuficiente' });
          setIsSubmittingOrder(false);
          return;
        }
        throw new Error(orderData.error || 'Error al procesar el pedido');
      }

      const cartTotal = cart.reduce((sum, it) => sum + it.price * it.quantity, 0);
      trackEvent.beginCheckout(
        cart.map((it) => ({ product: it as unknown as Product, quantity: it.quantity })),
        cartTotal
      );

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('eym_payment_start', {
          detail: { orderId: orderData.orderId, total: cartTotal }
        }));
      }

      const piRes = await apiRequest('/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderData.orderId,
          amount: orderData.total,
          currency: 'EUR',
          customerEmail: user?.email || undefined,
          eventId: trackEvent.getBeginCheckoutEventId(),
        })
      });

      const piData = await piRes.json();
      if (!piRes.ok) {
        throw new Error(piData.error || 'Error al iniciar la pasarela de pago');
      }

      const activeKey = getStripeKey(piData.publishableKey);
      if (!activeKey) {
        throw new Error('Stripe no está configurado. Falta NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY en el build.');
      }
      const promesa = loadStripe(activeKey);
      promesa.catch(() => setPaymentLoadError('No se ha podido descargar el formulario de pago.'));
      setStripePromise(promesa);
      setPaymentLoadError(null);
      setClientSecret(piData.clientSecret);
      setStripePaymentOrderId(String(orderData.orderId));
      sessionStorage.removeItem('stripe_pending_order');
      setShowPaymentModal(true);

    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Error de conexión');
      trackUmami('checkout_error', { step: 'pedido', reason: short(err instanceof Error ? err.message : 'conexion') });
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  /** Reintenta la pasarela para el mismo pedido: no se crea un pedido nuevo. */
  const retryPayment = async () => {
    if (!stripePaymentOrderId) return;
    setPaymentLoadError(null);
    setClientSecret(null);
    try {
      const piRes = await apiRequest('/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: Number(stripePaymentOrderId),
          amount: total,
          currency: 'EUR',
          customerEmail: user?.email || undefined,
        })
      });
      const piData = await piRes.json();
      if (!piRes.ok) throw new Error(piData.error || 'Error al iniciar la pasarela de pago');
      const activeKey = getStripeKey(piData.publishableKey);
      if (!activeKey) throw new Error('Stripe no está configurado.');
      const promesa = loadStripe(activeKey);
      promesa.catch(() => setPaymentLoadError('No se ha podido descargar el formulario de pago.'));
      setStripePromise(promesa);
      setClientSecret(piData.clientSecret);
    } catch (err) {
      setPaymentLoadError(err instanceof Error ? err.message : 'Error de conexión');
    }
  };

  if (completedOrder) {
    return (
      <OrderSuccessView
        orderId={completedOrder.orderId}
        total={formatPrice(total)}
        address={shippingData.address1}
        city={shippingData.city}
        onContinueShopping={onContinueShopping}
        onReset={() => setCompletedOrder(null)}
      />
    );
  }

  if (cart.length === 0 && linkPending && !proposalChoice) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center px-4 gap-3">
        {recoveryError ? (
          <>
            <p className="text-foreground font-bold">{t(recoveryError)}</p>
            <p className="text-sm text-muted-foreground">{t('Escríbenos por el chat o a info@escapesymas.com y te lo preparamos de nuevo.')}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground animate-pulse">{t('Cargando tu pedido…')}</p>
        )}
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <EmptyCartView
        onContinueShopping={onContinueShopping}
        recommended={recommended}
        loadingRecs={loadingRecs}
        addToCart={addToCart}
        formatPrice={formatPrice}
      />
    );
  }

  return (
    <div className="animate-fade-in font-sans">
      {proposalAgent && (
        <div className="max-w-2xl mx-auto mb-4 bg-accent/10 border border-accent/40 rounded p-3 flex items-start gap-3 text-sm">
          <ShoppingBag className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-foreground">{t('Pedido preparado por {agente}', { agente: proposalAgent })}</p>
            <p className="text-xs text-text-muted mt-0.5">
              {proposalCart
                ? t('Lo pagas aparte: los productos de tu carrito siguen guardados para otra compra.')
                : t('Lo hemos añadido a tu carrito: pagarás todo junto.')}
            </p>
          </div>
          {proposalCart && (
            <button type="button" onClick={exitProposal} className="text-[10px] font-mono uppercase text-text-muted hover:text-foreground whitespace-nowrap">
              {t('Ver mi carrito')}
            </button>
          )}
        </div>
      )}
      {proposalChoice && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overlay-in">
          <div className="bg-card border border-card-border rounded-lg max-w-md w-full p-6 space-y-4 shadow-2xl modal-in">
            <div>
              <p className="font-mono font-bold uppercase text-foreground">{t('Pedido preparado por {agente}', { agente: proposalChoice.agentName })}</p>
              <p className="text-sm text-text-muted mt-1">
                {(() => { const n = cartCtx.cart.reduce((acc, i) => acc + i.quantity, 0); return t(n === 1 ? 'Ya tienes {n} producto en tu carrito. ¿Cómo quieres hacer este pedido?' : 'Ya tienes {n} productos en tu carrito. ¿Cómo quieres hacer este pedido?', { n }); })()}
              </p>
            </div>
            <ul className="text-xs text-foreground space-y-1 bg-background border border-card-border rounded p-3">
              {proposalChoice.items.map((it) => <li key={it.id}>{it.quantity} × {it.title}</li>)}
            </ul>
            <button type="button"
              onClick={() => startProposal(proposalChoice.token, proposalChoice.agentName, proposalChoice.items, 'solo')}
              className="w-full py-3 rounded bg-accent text-accent-foreground font-mono font-bold uppercase text-xs">
              {t('Pagar solo este pedido')}
              <span className="block normal-case font-sans font-normal text-[11px] opacity-80">{t('Tu carrito se queda como está')}</span>
            </button>
            <button type="button"
              onClick={() => startProposal(proposalChoice.token, proposalChoice.agentName, proposalChoice.items, 'merge')}
              className="w-full py-3 rounded border border-card-border text-foreground font-mono font-bold uppercase text-xs hover:border-accent">
              {t('Añadirlo a mi carrito')}
              <span className="block normal-case font-sans font-normal text-[11px] text-text-muted">{t('Pagas todo junto en un solo pedido')}</span>
            </button>
          </div>
        </div>
      )}
      {isCheckingOut ? (
        // Checkout simulator drawer
        <div data-testid="checkout-form" className="max-w-2xl mx-auto bg-card border border-card-border p-6 md:p-8 rounded shadow-xl">
          <button
            onClick={() => { trackUmami('checkout_back'); setIsCheckingOut(false); }}
            className="text-text-muted hover:text-foreground text-xs font-mono font-bold uppercase tracking-widest transition-colors flex items-center gap-2 mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> {t('Volver al Carrito')}
          </button>

          <h2 className="text-2xl font-mono font-bold uppercase text-foreground mb-6 italic">{t('Detalles de Facturación y Envío')}</h2>

          {/* Selector de Direcciones Guardadas */}
          {user && Array.isArray(user.billing?.addresses) && user.billing.addresses.length > 0 && (
            <div className="mb-6 font-sans">
              <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-2">{t('Dirección de Envío y Facturación')}</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {(user.billing.addresses as SavedAddress[]).map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setShippingData({
                        firstName: user.firstName || '',
                        lastName: user.lastName || '',
                        email: user.email || '',
                        address1: addr.address_1,
                        city: addr.city,
                        postcode: addr.postcode,
                        country: paisDeCp(addr.postcode),
                        phone: addr.phone,
                        nif: addr.nif || '',
                      });
                      setSelectedAddressId(addr.id);
                    }}
                    className={`text-left p-3.5 rounded border flex flex-col justify-between transition-all cursor-pointer ${
                      selectedAddressId === addr.id
                        ? 'border-accent bg-accent/5'
                        : 'border-card-border bg-background hover:bg-card-border/25'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-foreground font-mono text-xs">{addr.alias}</span>
                      <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-tag text-tag-text uppercase border border-tag-border/40">
                        {addr.type === 'envio' ? t('Envío') : t('Fiscal')}
                      </span>
                    </div>
                    <p className="text-text-muted text-xs leading-tight truncate w-full">{addr.address_1}</p>
                    <p className="text-text-muted text-[10px] mt-0.5 font-mono">{addr.city}, {addr.postcode}</p>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setShippingData({
                      firstName: '',
                      lastName: '',
                      email: '',
                      address1: '',
                      city: '',
                      postcode: '',
                      country: 'ES',
                      phone: '',
                      nif: '',
                    });
                    setSelectedAddressId('new');
                  }}
                  className={`text-left p-3.5 rounded border border-dashed flex flex-col items-center justify-center transition-all cursor-pointer min-h-[84px] ${
                    selectedAddressId === 'new'
                      ? 'border-accent bg-accent/5'
                      : 'border-card-border bg-background hover:bg-card-border/25'
                  }`}
                >
                  <span className="font-bold text-foreground font-mono text-xs">{t('+ Otra Dirección')}</span>
                  <span className="text-[9px] text-text-muted mt-1 font-mono">{t('Rellenar datos a mano')}</span>
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleCheckoutSubmit} className="space-y-4">
            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={billingDifferent}
                onChange={(e) => setBillingDifferent(e.target.checked)}
                className="w-4 h-4 accent-accent"
              />
              <span className="font-sans">
                {t('¿La dirección de facturación es diferente a la de envío?')} <span className="text-text-muted">{t('(empresas, autónomos)')}</span>
              </span>
            </label>

            {billingDifferent && (
              <div className="bg-card border border-card-border rounded-md p-4 space-y-4">
                <h3 className="font-mono font-bold text-sm uppercase tracking-wide text-foreground">{t('Datos de facturación')}</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Empresa / Razón social')}</label>
                    <input
                      type="text"
                      value={billingData.companyName}
                      onChange={(e) => setBillingData({ ...billingData, companyName: e.target.value })}
                      placeholder={t('Ej. Mi Moto S.L.')}
                      className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('NIF / CIF')}</label>
                    <input
                      type="text"
                      value={billingData.nif}
                      onChange={(e) => setBillingData({ ...billingData, nif: e.target.value })}
                      placeholder={t('Ej. B12345678')}
                      className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Dirección de facturación')}</label>
                  <input
                    type="text"
                    value={billingData.address1}
                    onChange={(e) => setBillingData({ ...billingData, address1: e.target.value })}
                    placeholder={t('Calle, número, piso...')}
                    className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Ciudad')}</label>
                    <input
                      type="text"
                      value={billingData.city}
                      onChange={(e) => setBillingData({ ...billingData, city: e.target.value })}
                      placeholder={t('Ej. Madrid')}
                      className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Código postal')}</label>
                    <input
                      type="text"
                      value={billingData.postcode}
                      onChange={(e) => setBillingData({ ...billingData, postcode: e.target.value })}
                      placeholder="28001"
                      className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Nombre')}</label>
                <input
                  type="text"
                  required
                  value={shippingData.firstName}
                  onChange={(e) => setShippingData({ ...shippingData, firstName: e.target.value })}
                  placeholder={t('Ej. Juan')}
                  className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Apellidos')}</label>
                <input
                  type="text"
                  required
                  value={shippingData.lastName}
                  onChange={(e) => setShippingData({ ...shippingData, lastName: e.target.value })}
                  placeholder={t('Ej. García')}
                  className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Dirección de Envío')}</label>
              <input
                type="text"
                required
                value={shippingData.address1}
                onChange={(e) => setShippingData({ ...shippingData, address1: e.target.value })}
                placeholder={t('Calle, número, piso, puerta...')}
                className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('País')}</label>
              <select
                value={shippingData.country}
                onChange={(e) => setShippingData({ ...shippingData, country: e.target.value as PaisEnvio })}
                className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground focus:outline-none focus:border-accent"
              >
                <option value="ES">{t('España')}</option>
                <option value="PT">{t('Portugal')}</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Ciudad')}</label>
                <input
                  type="text"
                  required
                  value={shippingData.city}
                  onChange={(e) => setShippingData({ ...shippingData, city: e.target.value })}
                  placeholder={t('Ej. Madrid')}
                  className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('C.P.')}</label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={shippingData.postcode}
                  onChange={(e) => setShippingData({ ...shippingData, postcode: e.target.value.trim() })}
                  placeholder={shippingData.country === 'PT' ? t('Ej. 1000-001') : t('Ej. 28001')}
                  className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
            </div>
            {destinoError && (
              <p role="alert" className="text-red-500 text-xs font-mono font-bold">{t(destinoError)}</p>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('Teléfono')}</label>
                <input
                  type="text"
                  required
                  value={shippingData.phone}
                  onChange={(e) => setShippingData({ ...shippingData, phone: e.target.value })}
                  placeholder={shippingData.country === 'PT' ? t('Ej. 912345678') : t('Ej. 600123456')}
                  className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">{t('NIF / CIF (Factura)')}</label>
                <input
                  type="text"
                  value={shippingData.nif}
                  onChange={(e) => setShippingData({ ...shippingData, nif: e.target.value })}
                  placeholder={t('Ej. 12345678Z')}
                  className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            {!user && (
              <div className="mt-4">
                <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">
                  {t('Email (para la confirmación del pedido)')}
                </label>
                <input
                  type="email"
                  required
                  value={shippingData.email}
                  onChange={(e) => setShippingData({ ...shippingData, email: e.target.value })}
                  placeholder="tu@email.com"
                  className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
            )}

            <div className="border-t border-card-border pt-4 mt-6">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground mb-4">{t('Resumen de Pago')}</h3>
              <div className="bg-background border border-card-border rounded p-4 text-xs font-mono text-text-muted space-y-2">
                <div className="flex justify-between">
                  <span>{t('Subtotal')}{mostrarExencion ? ` (${t('sin IVA')})` : ''}:</span>
                  <span className="text-foreground">{formatPrice(shownSubtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-accent-text">
                    <span>{t('Descuentos acumulados:')}</span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}
                {quote?.discountCapped && (
                  <p className="text-[10px] leading-snug text-text-muted">
                    {t('Descuento limitado: algunos productos ya tienen el precio al mínimo y no admiten más rebaja.')}
                  </p>
                )}
                <div className="flex justify-between">
                  <span>{t('Gastos de Envío:')}</span>
                  <span className="text-foreground">
                    {isEstimatingShipping ? t('Calculando...') : (shippingCost === 0 ? t('GRATIS') : formatPrice(shippingCost))}
                  </span>
                </div>
                {mostrarExencion && (
                  <div className="flex justify-between text-accent-text">
                    <span>{quote?.taxLabel}</span>
                    <span>0,00 €</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-card-border pt-2 text-sm font-bold text-foreground">
                  <span>{t('Total a Pagar')}{taxExempt ? '' : ` (${t('IVA inc.')})`}:</span>
                  <span className="text-accent-text">{formatPrice(total)}</span>
                </div>
                {mostrarExencion && (
                  <p className="text-[10px] leading-snug">
                    {t('Envío fuera del territorio del IVA: el IGIC / IPSI y los gastos de despacho de aduana corren a cargo del destinatario.')}
                  </p>
                )}
                <KlarnaPlazos amount={total} pedido pais={shippingData.country} variant="resumen" className="mt-2 pt-2 border-t border-card-border/60" />
              </div>
            </div>

            {destinoError && (
              <p role="alert" className="text-red-500 text-xs font-mono font-bold mt-2 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {t(destinoError)}
              </p>
            )}
            {orderError && (
              <p className="text-red-500 text-xs font-mono font-bold mt-2 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {t(orderError)}
              </p>
            )}
            {stockIssues && stockIssues.length > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/40 rounded p-3 mt-2 space-y-2">
                {stockIssues.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3">
                    <p className="text-xs font-mono text-foreground flex-1">
                      {s.title}
                      {s.available > 0 ? ` — ${t('solo quedan {n}', { n: s.available })}` : ` — ${t('sin stock')}`}
                    </p>
                    {s.available > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          updateQuantity(s.id, s.available - s.requested);
                          setStockIssues(null);
                          setOrderError(null);
                        }}
                        className="shrink-0 border border-accent text-accent-text hover:bg-accent hover:text-slate-950 transition-colors px-2 py-1 rounded text-[10px] font-mono font-bold uppercase cursor-pointer"
                      >
                        {t('Dejar {n}', { n: s.available })}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          removeItem(s.id);
                          setStockIssues(null);
                          setOrderError(null);
                        }}
                        className="shrink-0 border border-red-500/50 text-red-500 hover:bg-red-500 hover:text-white transition-colors px-2 py-1 rounded text-[10px] font-mono font-bold uppercase cursor-pointer"
                      >
                        {t('Quitar')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!orderError && quote?.belowMinimum && (
              <p className="text-amber-600 text-xs font-mono font-bold mt-2 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {t(quote.minimumMessage || 'El importe mínimo para pagar es de 0,50 €.')}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmittingOrder || !!quote?.belowMinimum || !!destinoError}
              className="w-full bg-accent text-slate-950 font-mono font-bold uppercase tracking-wider py-4 rounded hover:bg-accent-hover transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmittingOrder ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> {t('Procesando...')}
                </>
              ) : (
                <>{t('Confirmar y Pagar {importe}', { importe: formatPrice(total) })}</>
              )}
            </button>
          </form>
        </div>
      ) : (
        // Regular Cart Items View
        <>
          <div className="flex flex-col md:flex-row justify-between items-end gap-3 mb-4">
            <div>
              <h1 className="text-3xl font-mono font-bold text-foreground uppercase italic flex items-center gap-3">
                {t('Carrito de Compra')}{' '}
                <span className="text-text-muted text-sm not-italic font-normal">
                  {t('({n} productos)', { n: itemsCount })}
                </span>
              </h1>
            </div>
            <button
              onClick={onContinueShopping}
              className="text-text-muted hover:text-accent-text text-xs font-mono font-bold uppercase tracking-widest transition-colors flex items-center gap-2 mb-1 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> {t('Seguir comprando')}
            </button>
          </div>

          <CartProgressBar subtotal={subtotal} discountCapped={!!quote?.discountCapped} />

          {recoveryMessage && (
            <div data-testid="recovery-banner" className="bg-green-500/10 border border-green-500/30 p-4 rounded-sm mb-6 flex items-start gap-3 font-sans">
              <RotateCcw className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-green-500 font-mono font-bold text-xs uppercase tracking-wide">{t('Carrito Recuperado')}</h4>
                <p className="text-text-muted text-xs mt-1 leading-normal">{textoRecuperacion(recoveryMessage, t)}</p>
              </div>
              <button
                type="button"
                onClick={() => setRecoveryMessage(null)}
                className="ml-auto text-text-muted hover:text-accent-text text-xs"
                aria-label={t('Cerrar mensaje')}
              >
                ×
              </button>
            </div>
          )}

          {recoveryError && (
            <div data-testid="recovery-banner-error" className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-sm mb-6 flex items-start gap-3 font-sans">
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-amber-500 font-mono font-bold text-xs uppercase tracking-wide">{t('No se pudo recuperar')}</h4>
                <p className="text-text-muted text-xs mt-1 leading-normal">{t(recoveryError)}</p>
              </div>
              <button
                type="button"
                onClick={() => setRecoveryError(null)}
                className="ml-auto text-text-muted hover:text-accent-text text-xs"
                aria-label={t('Cerrar mensaje')}
              >
                ×
              </button>
            </div>
          )}

          {orderError && (
            <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-sm mb-6 flex items-start gap-3 font-sans">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-red-500 font-mono font-bold text-xs uppercase tracking-wide">{t('Error en el Pago')}</h4>
                <p className="text-text-muted text-xs mt-1 leading-normal">{t(orderError)}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Cart Items List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-card border border-card-border rounded overflow-hidden">
                <div className="divide-y divide-card-border">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="p-5 flex flex-col sm:flex-row gap-5 hover:bg-slate-950/20 transition-colors"
                    >
                      <div className="w-20 h-20 bg-white rounded overflow-hidden flex-shrink-0 p-1.5 border border-card-border flex items-center justify-center">
                        <img
                          src={getImageUrl(item.image)}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-grow flex flex-col justify-between">
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <TituloLinea
                              id={item.id}
                              original={item.title}
                              className="text-foreground font-mono font-bold uppercase text-sm leading-snug line-clamp-2"
                            />
                            <p className="text-text-muted text-[10px] font-mono mt-0.5">{tc(item.category)}</p>
                          </div>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-text-muted hover:text-red-500 transition-colors p-1.5 shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between mt-4">
                          <div className="flex items-center bg-background border border-card-border rounded">
                            <button
                              onClick={() => updateQuantity(item.id, -1)}
                              disabled={item.quantity <= 1}
                              className="px-2.5 py-1 text-text-muted hover:text-accent transition-colors disabled:opacity-30 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-mono font-bold text-foreground">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, 1)}
                              className="px-2.5 py-1 text-text-muted hover:text-accent transition-colors cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-right">
                            <p className="text-base font-mono font-bold text-accent-text">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trust Section */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-card border border-card-border p-3 rounded flex items-start gap-3">
                  <div className="bg-background p-2 rounded border border-card-border shrink-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-foreground">
                      {t('Garantía de 3 años')}
                    </h4>
                    <p className="text-[9px] text-text-muted leading-tight mt-0.5">
                      {t('Garantía legal para particulares.')}
                    </p>
                  </div>
                </div>
                <div className="bg-card border border-card-border p-3 rounded flex items-start gap-3">
                  <div className="bg-background p-2 rounded border border-card-border shrink-0">
                    <Truck className="w-4 h-4 text-accent" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-foreground">
                      {t('Entrega en {plazo}', { plazo: t(DELIVERY_ES.replace(' laborables', '')) })}
                    </h4>
                    <p className="text-[9px] text-text-muted leading-tight mt-0.5">
                      {t('Días laborables en España peninsular y Baleares; {plazo} a Portugal.', { plazo: t(DELIVERY_EU) })}
                    </p>
                    <p className="text-[9px] text-text-muted leading-tight mt-0.5">
                      {t('Solo enviamos a España peninsular, Baleares y Portugal continental.')}
                    </p>
                  </div>
                </div>
                <div className="bg-card border border-card-border p-3 rounded flex items-start gap-3">
                  <div className="bg-background p-2 rounded border border-card-border shrink-0">
                    <Repeat className="w-4 h-4 text-blue-500" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-foreground">
                      {t('Devolución 14 días')}
                    </h4>
                    <p className="text-[9px] text-text-muted leading-tight mt-0.5">
                      {t('Sin preguntas. Reembolso íntegro.')}
                    </p>
                  </div>
                </div>
                <div className="bg-card border border-card-border p-3 rounded flex items-start gap-3">
                  <div className="bg-background p-2 rounded border border-card-border shrink-0">
                    <Lock className="w-4 h-4 text-amber-500" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-foreground">
                      {t('Pago seguro SSL')}
                    </h4>
                    <p className="text-[9px] text-text-muted leading-tight mt-0.5">
                      {t('Cifrado 256-bit vía Stripe.')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Correo para poder avisar si el carrito se queda parado. Sin él el
                  carrito se pierde: el aviso de abandono solo llega si hay email. */}
              {!user && (
                <div className="bg-card border border-card-border rounded p-4">
                  <label className="block text-[10px] font-mono font-bold text-text-muted uppercase mb-1">
                    {t('Tu correo')}
                  </label>
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={emailCarrito}
                    onChange={(e) => setEmailCarrito(e.target.value.trim())}
                    onBlur={() => setCartEmail(emailCarrito)}
                    placeholder="tu@email.com"
                    className="w-full bg-background border border-card-border rounded px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none focus:border-accent"
                  />
                  <p className="text-[10px] font-mono text-text-muted mt-2 leading-snug">
                    {t('Te guardamos el carrito y te escribimos si vuelve a haber stock. Además te enviamos el 5 % de bienvenida (código BIENVENIDA5).')}
                  </p>
                </div>
              )}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-card-border p-6 rounded sticky top-[calc(var(--header-h)_+_1rem)] shadow-md">
                <h3 className="text-foreground font-mono font-bold uppercase mb-6 tracking-wider text-base italic">
                  {t('Resumen')}
                </h3>

                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-text-muted text-xs font-bold uppercase tracking-wider">
                    <span>{t('Subtotal')}</span>
                    <span className="text-foreground font-mono">{formatPrice(shownSubtotal)}</span>
                  </div>

                  {/* Con la respuesta del servidor, el descuento real (tramo + cupón, con su tope). */}
                  {quote ? (
                    discountAmount > 0 && (
                      <div className="flex justify-between text-accent-text text-xs font-bold uppercase">
                        <span>{t('Descuento')} {currentTier.discount > 0 ? currentTier.label : ''}{appliedPromo ? ` ${currentTier.discount > 0 ? '+ ' : ''}${t('cupón')}` : ''}</span>
                        <span className="font-mono">-{formatPrice(discountAmount)}</span>
                      </div>
                    )
                  ) : tierDiscount > 0 && (
                    <div className="flex justify-between text-accent-text text-xs font-bold uppercase">
                      <span>{t('Descuento')} {currentTier.label}</span>
                      <span className="font-mono">-{formatPrice(tierDiscount)}</span>
                    </div>
                  )}

                  {quote?.discountCapped && (
                    <p className="text-[10px] leading-snug text-text-muted normal-case">
                      {t('Descuento limitado: algunos productos ya tienen el precio al mínimo y no admiten más rebaja.')}
                    </p>
                  )}

                  {!quote && promoDiscount > 0 && (
                    <div className="flex justify-between text-emerald-500 text-xs font-bold uppercase">
                      <span>{t('Cupón {codigo}', { codigo: appliedPromo ?? '' })}</span>
                      <span className="font-mono">-{formatPrice(promoDiscount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-text-muted text-xs font-bold uppercase tracking-wider items-center gap-2">
                    <span>{t('Envío')}</span>
                    <span
                      className={
                        isFreeShipping
                          ? 'text-emerald-500 font-bold italic'
                          : 'text-foreground font-mono'
                      }
                    >
                      {isFreeShipping ? t('GRATIS') : formatPrice(shippingCost)}
                    </span>
                  </div>
                  {!isFreeShipping && (
                    <p className="text-[10px] leading-snug text-text-muted normal-case -mt-1">
                      {t('Envío gratis a partir de {importe}.', { importe: formatPrice(FREE_SHIPPING_MIN) })}
                    </p>
                  )}

                  {/* Promo Code Section */}
                  <div className="border-t border-card-border pt-4 mt-2">
                    <span className="text-foreground font-mono font-bold text-[10px] uppercase tracking-wide block mb-2">
                      {t('¿Tienes un cupón de descuento?')}
                    </span>
                    {appliedPromo ? (
                      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded p-3 flex items-center justify-between">
                        <div>
                          <span className="text-emerald-500 font-mono font-bold text-xs block uppercase">
                            {t('Cupón {codigo}', { codigo: appliedPromo })}
                          </span>
                          <span className="text-text-muted text-[10px]">
                            {promoType === 'percent' ? t('{n}% de descuento adicional', { n: promoValue }) : promoType === 'free_shipping' ? t('Envío Gratuito') : t('{importe} de descuento', { importe: formatPrice(promoValue / 100) })}
                          </span>
                          {quote?.promo && quote.promo.code === appliedPromo && !quote.promo.valid && (
                            <span className="text-amber-600 text-[10px] font-mono font-semibold block mt-1">
                              {quote.promo.error || 'El cupón no se aplica a este pedido.'}
                            </span>
                          )}
                          {quote?.promo && quote.promo.code === appliedPromo && quote.promo.valid && quote.promo.note && (
                            <span className="text-amber-600 text-[10px] font-mono font-semibold block mt-1">
                              {quote.promo.note}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={removePromoCode}
                          className="text-red-500 hover:text-red-400 font-bold uppercase text-[10px] tracking-wide cursor-pointer"
                        >
                          {t('Quitar')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder={t('Introduce tu cupón')}
                            value={promoCodeInput}
                            onChange={(e) => {
                              setPromoCodeInput(e.target.value);
                              if (promoError) setPromoError(null);
                              if (promoRequiresAuth) setPromoRequiresAuth(false);
                            }}
                            className="bg-background border border-card-border rounded py-2 px-3 text-xs text-foreground placeholder-text-muted focus:outline-none focus:border-accent flex-1 uppercase font-mono font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => applyPromoCode(promoCodeInput)}
                            className="bg-accent text-slate-950 font-mono font-bold uppercase py-2 px-4 rounded text-xs transition-colors hover:bg-accent-hover cursor-pointer"
                          >
                            {t('Aplicar')}
                          </button>
                        </div>
                        {promoError && (
                          <div className="mt-1.5 space-y-1">
                            <p className="text-red-500 text-[10px] font-mono font-semibold flex items-center gap-1">
                              <AlertCircle className="w-3 h-3 shrink-0" /> {t(promoError)}
                            </p>
                            {promoRequiresAuth && (
                              <Link
                                href="/login?tab=register&from=/checkout"
                                className="inline-flex items-center gap-1 text-[11px] font-mono text-accent font-bold hover:underline mt-1"
                              >
                                <Gift className="w-3.5 h-3.5" />
                                <span>{t('Crear cuenta gratis para aplicar 5% DTO →')}</span>
                              </Link>
                            )}
                          </div>
                        )}
                        {!isAuthenticated && !appliedPromo && !promoError && (
                          <div className="mt-2.5 p-2.5 rounded bg-accent/10 border border-accent/30 flex items-center justify-between gap-2 text-[10px] font-mono">
                            <div className="flex items-center gap-1.5 text-foreground min-w-0">
                              <Gift className="w-3.5 h-3.5 text-accent shrink-0" />
                              <span className="truncate">{t('¿Primera compra? Usa')} <strong>BIENVENIDA5</strong> {t('al registrarte.')}</span>
                            </div>
                            <Link href="/login?tab=register&from=/checkout" className="text-accent font-bold hover:underline shrink-0">
                              {t('Crear cuenta →')}
                            </Link>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="border-t border-dashed border-card-border pt-6 mb-6">
                  <div className="flex justify-between items-end">
                    <span className="text-text-muted font-mono font-bold uppercase text-[10px] italic">
                      {t('Total')}
                    </span>
                    <div className="text-right">
                      <span className="text-3xl font-mono font-bold text-foreground block leading-none">
                        {formatPrice(total)}
                      </span>
                      <span className="text-text-muted text-[8px] uppercase tracking-widest font-bold mt-1.5 block">
                        {isFreeShipping ? t('IVA Incluido · Envío gratis') : t('IVA Incluido · Envío incluido')}
                      </span>
                    </div>
                  </div>
                </div>

                <KlarnaPlazos amount={total} pedido pais={shippingData.country} variant="resumen" className="mb-5" />

                <button
                  onClick={() => {
                    trackUmami('checkout_start', {
                      value: subtotal,
                      items: itemsCount,
                    });
                    setIsCheckingOut(true);
                  }}
                  className="w-full bg-accent text-slate-950 font-mono font-bold uppercase tracking-widest py-4 rounded hover:bg-accent-hover transition-colors flex items-center justify-center gap-2 cursor-pointer group"
                >
                  {t('Tramitar Pedido')}{' '}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Stripe Payment Modal */}
      {showPaymentModal && clientSecret && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4 overlay-in">
          <div className="bg-card border border-card-border p-6 rounded shadow-xl max-w-md w-full relative overflow-hidden backdrop-blur-md modal-in">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-card-border mb-6">
              <div className="flex items-center gap-2">
                <div className="bg-accent/10 p-1.5 rounded-sm border border-accent/20">
                  <ShieldCheck className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <h3 className="font-mono font-bold text-sm uppercase tracking-wide text-foreground">{t('Pago Seguro')}</h3>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-accent-text bg-accent/5 px-2.5 py-1 rounded border border-accent/10">
                #{formatOrderNumber(stripePaymentOrderId)}
              </span>
            </div>

            {/* Error Alert */}
            {paymentError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded text-red-500 text-xs font-mono flex items-start gap-2 animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{t('Error en la transacción')}</p>
                  <p className="text-[10px] text-red-400/90">{t(paymentError)}</p>
                </div>
              </div>
            )}

            {/* Stripe Elements */}
            <Elements stripe={stripePromise} options={{ clientSecret, locale: idioma === 'pt' ? 'pt' : 'es' }}>
              <StripePaymentForm
                orderId={stripePaymentOrderId}
                clientSecret={clientSecret}
                onSuccess={stripePaymentOnSuccess}
                onError={(m) => { setPaymentError(m); trackUmami('payment_error', { reason: short(m) }); }}
                onCancel={() => { trackUmami('payment_cancel'); setShowPaymentModal(false); }}
                onRetry={retryPayment}
                loadError={paymentLoadError}
              />
            </Elements>


          </div>
        </div>
      )}
    </div>
  );
}
