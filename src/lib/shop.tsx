'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type CartItem = {
  productId: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  image: string | null;
  price: number;
  qty: number;
  stock: number;
  backorders: boolean;
  variantId?: number | null;
  variantName?: string | null;
};

type ShopCtx = {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, 'qty'> & { qty?: number }) => { ok: boolean; message?: string };
  setQty: (key: string, qty: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  favorites: number[];
  toggleFavorite: (id: number) => void;
  compare: number[];
  toggleCompare: (id: number) => void;
  clearCompare: () => void;
  recent: string[];
  pushRecent: (slug: string) => void;
  cartKey: (i: CartItem) => string;
  ready: boolean;
};

const ShopContext = createContext<ShopCtx | null>(null);

const keyOf = (i: CartItem) => `${i.productId}::${i.variantId ?? 0}`;

function load<T>(storageKey: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(storageKey: string, value: unknown) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    /* quota */
  }
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [compare, setCompare] = useState<number[]>([]);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    setItems(load<CartItem[]>('ccit_cart', []));
    setFavorites(load<number[]>('ccit_favs', []));
    setCompare(load<number[]>('ccit_compare', []));
    setRecent(load<string[]>('ccit_recent', []));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) save('ccit_cart', items);
  }, [items, ready]);
  useEffect(() => {
    if (ready) save('ccit_favs', favorites);
  }, [favorites, ready]);
  useEffect(() => {
    if (ready) save('ccit_compare', compare);
  }, [compare, ready]);
  useEffect(() => {
    if (ready) save('ccit_recent', recent);
  }, [recent, ready]);

  const cartKey = useCallback(keyOf, []);

  const addItem = useCallback<ShopCtx['addItem']>(
    (incoming) => {
      const qty = incoming.qty ?? 1;
      let result: { ok: boolean; message?: string } = { ok: true };
      setItems((prev) => {
        const key = keyOf(incoming as CartItem);
        const existing = prev.find((i) => keyOf(i) === key);
        const baseQty = existing?.qty ?? 0;
        const max = incoming.backorders ? Infinity : incoming.stock;
        if (baseQty + qty > max) {
          result = { ok: false, message: 'max' };
          return prev;
        }
        if (existing) {
          return prev.map((i) => (keyOf(i) === key ? { ...i, qty: baseQty + qty } : i));
        }
        return [...prev, { ...incoming, qty }];
      });
      return result;
    },
    []
  );

  const setQty = useCallback<ShopCtx['setQty']>((key, qty) => {
    setItems((prev) =>
      prev.map((i) => {
        if (keyOf(i) !== key) return i;
        const max = i.backorders ? Infinity : i.stock;
        return { ...i, qty: Math.max(1, Math.min(qty, max || 1)) };
      })
    );
  }, []);

  const removeItem = useCallback<ShopCtx['removeItem']>((key) => {
    setItems((prev) => prev.filter((i) => keyOf(i) !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const toggleFavorite = useCallback((id: number) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const toggleCompare = useCallback((id: number) => {
    setCompare((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 4 ? prev : [...prev, id]
    );
  }, []);

  const clearCompare = useCallback(() => setCompare([]), []);

  const pushRecent = useCallback((slug: string) => {
    setRecent((prev) => [slug, ...prev.filter((s) => s !== slug)].slice(0, 8));
  }, []);

  const count = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);
  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.qty, 0), [items]);

  const value = useMemo<ShopCtx>(
    () => ({
      items,
      count,
      subtotal,
      addItem,
      setQty,
      removeItem,
      clearCart,
      favorites,
      toggleFavorite,
      compare,
      toggleCompare,
      clearCompare,
      recent,
      pushRecent,
      cartKey,
      ready,
    }),
    [
      items,
      count,
      subtotal,
      addItem,
      setQty,
      removeItem,
      clearCart,
      favorites,
      toggleFavorite,
      compare,
      toggleCompare,
      clearCompare,
      recent,
      pushRecent,
      cartKey,
      ready,
    ]
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopCtx {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used within ShopProvider');
  return ctx;
}
