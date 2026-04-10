import { create } from 'zustand';
import type { CartItem } from '@/types/models';

interface CartState {
  items: CartItem[];
  itemCount: number;
  setItems: (items: CartItem[]) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  itemCount: 0,

  setItems: (items) =>
    set({
      items,
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    }),

  clear: () => set({ items: [], itemCount: 0 }),
}));
