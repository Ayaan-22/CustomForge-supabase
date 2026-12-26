"use client";
import { checkCartQuantity } from './product-detail';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Product } from '@/lib/types';
export type CartStoreItem = { id: string; product: Product; quantity: number };
type GuestCart = {
  items: CartStoreItem[];
  add: (product: Product, quantity: number) => void;
  remove: (id: string) => void;
  update: (id: string, quantity: number) => void;
  clear: () => void;
};
// Only anonymous shopping intent is persisted. Authenticated carts live in Query.
export const useCartStore = create<GuestCart>()(persist((set) => ({
  items: [],
  add: (product, quantity) => set(({items}) => {
    const line = items.find(i => i.id === product.id);
    checkCartQuantity(product, quantity, line?.quantity);
    return {items: line
      ? items.map(i => i === line ? {...i, product, quantity: i.quantity + quantity} : i)
      : [...items, {id: product.id, product, quantity}]};
  }),
  remove: id => set(state => ({items: state.items.filter(i => i.id !== id)})),
  update: (id, quantity) => set(({items}) => {
    const line = items.find(i => i.id === id);
    if (line && quantity !== 0) checkCartQuantity(line.product, quantity);
    return {items: items.map(i => i.id === id ? {...i, quantity} : i).filter(i => i.quantity > 0)};
  }),
  clear: () => set({items: []}),
}), {name: 'customforge-guest-cart-v2', storage: createJSONStorage(() => localStorage)}));
