import { create } from 'zustand';

interface POSItem {
  product_id: string;
  name: string;
  sku: string;
  quantity: number;
  sale_price: number;
  cost_price: number;
  unit: string;
  unit_box?: string;
  qty_per_box?: number;
  price_box?: number;
  unit_pack?: string;
  qty_per_pack?: number;
  price_pack?: number;
}

interface POSState {
  items: POSItem[];
  paymentMethod: string;
  cashReceived: number;
  discount: number;
  setPaymentMethod: (method: string) => void;
  setCashReceived: (amount: number) => void;
  setDiscount: (amount: number) => void;
  addItem: (item: POSItem) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getTotal: () => number;
}

export const usePOSStore = create<POSState>((set, get) => ({
  items: [],
  paymentMethod: 'Tiền mặt',
  cashReceived: 0,
  discount: 0,
  setPaymentMethod: (method) => set({ paymentMethod: method }),
  setCashReceived: (amount) => set({ cashReceived: amount }),
  setDiscount: (amount) => set({ discount: amount }),
  addItem: (newItem) => {
    set((state) => {
      const existing = state.items.find(i => i.product_id === newItem.product_id);
      if (existing) {
        return {
          items: state.items.map(i => 
            i.product_id === newItem.product_id 
              ? { ...i, quantity: i.quantity + newItem.quantity }
              : i
          )
        };
      }
      return { items: [...state.items, newItem] };
    });
  },
  updateQuantity: (productId, quantity) => {
    set((state) => ({
      items: state.items.map(i => i.product_id === productId ? { ...i, quantity } : i)
    }));
  },
  removeItem: (productId) => {
    set((state) => ({
      items: state.items.filter(i => i.product_id !== productId)
    }));
  },
  clearCart: () => set({ items: [], cashReceived: 0, discount: 0, paymentMethod: 'Tiền mặt' }),
  getSubtotal: () => {
    const { items } = get();
    return items.reduce((sum, item) => sum + (item.quantity * item.sale_price), 0);
  },
  getTotal: () => {
    const { getSubtotal, discount } = get();
    return Math.max(getSubtotal() - discount, 0);
  }
}));
