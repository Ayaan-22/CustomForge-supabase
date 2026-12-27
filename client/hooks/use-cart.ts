"use client";
import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient, useMutationState } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useCartStore, type CartStoreItem } from '@/lib/cart-store';
import { CartService, type CartProduct } from '@/services/cart-service';
import { checkCartQuantity } from '@/lib/product-detail';
import { isTransientRequestError, requireSuccess } from '@/lib/query-result';
import type { Product } from '@/lib/types';
import { toast } from 'sonner';
import { cartSpecifications } from '@/lib/cart-presentation';

function productDto(p: CartProduct): Product {
  return {id: p.id, name: p.name || 'Unavailable product', images: p.images || [],
    originalPrice: Number(p.original_price ?? 0), finalPrice: Number(p.final_price ?? p.original_price ?? 0),
    stock: p.stock, availability: p.is_active && (p.stock ?? 0) > 0 ? 'In Stock' : 'Out of Stock',
    brand: p.brand ?? '', category: p.category ?? '', specifications: cartSpecifications(p.specifications),
    sku: '', description: '', ratings: {average: 0, totalReviews: 0}};
}
export function useCart({ inlineErrors = false } = {}) {
  const {user, isAuthenticated, isEmailVerified, isLoading: authLoading} = useAuth();
  const guest = useCartStore();
  const qc = useQueryClient();
  const key = ['cart', user?.id];
  const pending = useMutationState({
    filters: {mutationKey: ['cart'], status: 'pending'},
    select: mutation => (mutation.state.variables as {id?: string})?.id,
  });
  const query = useQuery({
    queryKey: key,
    enabled: isAuthenticated && isEmailVerified,
    queryFn: async () => {
      let response = requireSuccess(await CartService.get());
      const guestItems = useCartStore.getState().items;
      if (guestItems.length) {
        for (const item of guestItems) {
          const saved = response.data?.cart.items.find(i => i.product?.id === item.id);
          requireSuccess(saved ? await CartService.updateItem(item.id, {quantity: Math.max(saved.quantity, item.quantity)})
            : await CartService.add({productId: item.id, quantity: item.quantity}));
        }
        useCartStore.getState().clear();
        response = requireSuccess(await CartService.get());
      }
      return response;
    },
  });
  const mutation = useMutation({
    mutationKey: ['cart'], scope: {id: 'cart-writes'},
    mutationFn: async (action: {type: 'add' | 'update' | 'remove' | 'clear' | 'coupon'; id?: string; product?: Product; quantity?: number; code?: string; inlineError?: boolean}) => {
      if (!isAuthenticated) {
        if (action.type === 'add') guest.add(action.product!, action.quantity!);
        if (action.type === 'update') guest.update(action.id!, action.quantity!);
        if (action.type === 'remove') guest.remove(action.id!);
        if (action.type === 'clear') guest.clear();
        return;
      }
      if (action.type === 'add') {
        // Read after earlier serialized writes have refreshed the account cart.
        const saved = qc.getQueryData<typeof query.data>(key)?.data?.cart.items
          .find(item => item.product?.id === action.id);
        checkCartQuantity(action.product!, action.quantity!, saved?.quantity);
      }
      const result = action.type === 'coupon' ? (action.code ? await CartService.applyCoupon({code: action.code}) : await CartService.removeCoupon())
        : action.type === 'add' ? await CartService.add({productId: action.product!.id, quantity: action.quantity!})
        : action.type === 'update' ? await CartService.updateItem(action.id!, {quantity: action.quantity!})
        : action.type === 'remove' ? await CartService.removeItem(action.id!) : await CartService.clear();
      requireSuccess<unknown>(result);
    },
    onSuccess: () => qc.invalidateQueries({queryKey: ['cart']}),
    onError: (error, action) => {
      if (inlineErrors || action.inlineError) return;
      const id = 'cart-' + (action.id ?? action.type);
      if (action.type === 'add' && isTransientRequestError(error)) {
        toast.error('Couldn’t confirm this item was added. Check your bag before trying again.', {
          id,
          action: {label: 'View bag', onClick: () => window.location.assign('/cart')},
        });
      } else {
        toast.error(error.message, {id});
      }
    },
  });
  const savedItems = query.data?.data?.cart.items;
  const items = useMemo<CartStoreItem[]>(() => {
    if (!isAuthenticated) return guest.items;
    return (savedItems ?? [])
      .filter((item) => !!item.product)
      .map((item) => ({
        id: item.product.id,
        product: productDto(item.product),
        quantity: item.quantity,
      }));
  }, [isAuthenticated, savedItems, guest.items]);
  const subtotal = isAuthenticated ? Number(query.data?.data?.totals.subtotal ?? 0)
    : items.reduce((sum, i) => sum + Number(i.product.finalPrice ?? i.product.originalPrice) * i.quantity, 0);
  const addToCart = (product: Product, quantity = 1, inlineError = false) =>
    mutation.mutateAsync({type: 'add', id: product.id, product, quantity, inlineError});
  const addItem = (product: Product, quantity = 1) => mutation.mutate({type: 'add', id: product.id, product, quantity});
  const remove = (id: string) => mutation.mutate({type: 'remove', id});
  const update = (id: string, quantity: number) => mutation.mutate({type: quantity > 0 ? 'update' : 'remove', id, quantity});
  const clear = () => mutation.mutate({type: 'clear'});
  return {items, subtotal, count: items.reduce((sum, i) => sum + i.quantity, 0),
    addToCart, addItem, removeItem: remove, removeFromCart: remove, updateQty: update, updateQuantity: update,
    clear, clearCart: clear, getTotalPrice: () => subtotal,
    removeAsync: (id: string) => mutation.mutateAsync({type: 'remove', id, inlineError: true}),
    clearAsync: () => mutation.mutateAsync({type: 'clear', inlineError: true}),
    setCoupon: (code?: string, inlineError = false) => mutation.mutateAsync({type: 'coupon', code, inlineError}),
    acceptCheckout: () => { guest.clear(); qc.removeQueries({queryKey: ['cart']}); qc.invalidateQueries({queryKey: ['orders']}); },
    isPending: (id?: string) => id === undefined ? pending.length > 0 : pending.includes(id), isLoading: authLoading || (isAuthenticated && (query.isLoading || (query.isPaused && !query.data))),
    offline: isAuthenticated && query.isPaused && !query.data,
    error: query.error, retry: query.refetch, isRefreshing: query.isFetching, totals: query.data?.data?.totals,
  };
}
