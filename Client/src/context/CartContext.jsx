import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BUSINESS_CONFIG, formatINR } from '../config/business.js';

const CART_KEY = 'sr_stitch_works_cart_v1';
const CartContext = createContext(null);

function loadStoredCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadStoredCart);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  function makeLineKey(entry) {
    return [
      entry.productId,
      entry.size || '',
      entry.colour || '',
      entry.stitchingAdded ? 'stitch' : 'plain',
      entry.stitchingStyle || '',
      entry.measurementMode || '',
      entry.measurements || '',
      entry.stitchingNotes || '',
    ].join('|');
  }

  function getProductCartQuantity(productId, excludeKey = '') {
    return items.reduce((sum, item) => {
      if (item.productId === productId && item.key !== excludeKey) {
        return sum + (item.quantity || 1);
      }
      return sum;
    }, 0);
  }

  function getLineMaxQuantity(item) {
    const rawStock = Number(item?.stockQty);
    const maxStock = Number.isFinite(rawStock) && rawStock > 0 ? Math.min(50, rawStock) : 50;
    const otherQty = getProductCartQuantity(item?.productId, item?.key);
    return Math.max(1, maxStock - otherQty);
  }

  function addItem(entry, { openCartDrawer = true } = {}) {
    const key = makeLineKey(entry);
    const rawStock = Number(entry.stockQty);
    const maxStock = Number.isFinite(rawStock) && rawStock > 0 ? Math.min(50, rawStock) : 50;

    setItems((prev) => {
      const totalForProduct = prev.reduce(
        (sum, item) => (item.productId === entry.productId ? sum + (item.quantity || 1) : sum),
        0
      );
      const remaining = Math.max(0, maxStock - totalForProduct);
      if (remaining <= 0) {
        return prev;
      }

      const addQty = Math.min(remaining, Math.max(1, Number(entry.quantity || 1)));
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx
            ? { ...item, stockQty: entry.stockQty ?? item.stockQty, quantity: item.quantity + addQty }
            : item
        );
      }
      return [...prev, { ...entry, key, quantity: addQty }];
    });

    if (openCartDrawer) {
      setDrawerOpen(true);
    }
  }

  function updateQuantity(key, quantity) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item;
        const otherQty = prev.reduce(
          (sum, other) =>
            other.productId === item.productId && other.key !== key
              ? sum + (other.quantity || 1)
              : sum,
          0
        );
        const rawStock = Number(item.stockQty);
        const maxStock = Number.isFinite(rawStock) && rawStock > 0 ? Math.min(50, rawStock) : 50;
        const maxForLine = Math.max(1, maxStock - otherQty);
        const qty = Math.max(1, Math.min(maxForLine, Number(quantity) || 1));
        return { ...item, quantity: qty };
      })
    );
  }

  function removeItem(key) {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }

  function clearCart() {
    setItems([]);
  }

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + (item.quantity || 1), 0),
    [items]
  );

  const estimatedTotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const stitch = item.stitchingAdded ? Number(item.stitchingCharge || 0) : 0;
        return sum + (Number(item.price || 0) + stitch) * (item.quantity || 1);
      }, 0),
    [items]
  );

  function buildCartWhatsAppMessage() {
    const lines = [
      `Vanakkam ${BUSINESS_CONFIG.shopName}!`,
      'I would like to place an order / confirm availability:',
      '',
    ];

    items.forEach((item, index) => {
      const stitch = item.stitchingAdded ? Number(item.stitchingCharge || 0) : 0;
      const unitWithStitch = Number(item.price || 0) + stitch;
      const lineTotal = unitWithStitch * item.quantity;

      lines.push(`${index + 1}. ${item.title} (${item.productCode})`);
      if (item.size) lines.push(`   Size: ${item.size}`);
      if (item.colour) lines.push(`   Colour: ${item.colour}`);
      lines.push(`   Qty: ${item.quantity} × ${formatINR(item.price)}`);

      if (item.stitchingAdded) {
        lines.push(`   + Stitching: Yes (${formatINR(stitch)} each)`);
        if (item.stitchingStyle) lines.push(`   Style: ${item.stitchingStyle}`);
        lines.push(
          `   Sizing: ${
            item.measurementMode === 'sample'
              ? 'I will give a sample garment'
              : item.measurements || 'Measurements to be shared'
          }`
        );
        if (item.stitchingNotes) lines.push(`   Stitching notes: ${item.stitchingNotes}`);
      }
      lines.push(`   Line Total: ${formatINR(lineTotal)}`);
      lines.push('');
    });

    lines.push(`Estimated Total: ${formatINR(estimatedTotal)}`);
    lines.push('');
    lines.push('(I will share any reference photos directly here in this chat.)');
    return lines.join('\n');
  }

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        estimatedTotal,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQuantity,
        getProductCartQuantity,
        getLineMaxQuantity,
        removeItem,
        clearCart,
        buildCartWhatsAppMessage,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
