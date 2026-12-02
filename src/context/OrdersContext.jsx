import { createContext, useCallback, useContext, useMemo } from 'react';
import { usePersistentState } from '../lib/storage.js';
import { isoDate } from '../lib/format.js';

/* Оформленные заказы. Заказ привязан к e-mail, поэтому заказ, сделанный без входа,
   появится в кабинете после регистрации с тем же адресом. */

const OrdersContext = createContext(null);

export const ORDER_STATUS = {
  upcoming: { label: 'Предстоит', badge: 'text-bg-primary', icon: 'bi-calendar2-check' },
  done: { label: 'Завершён', badge: 'text-bg-success', icon: 'bi-check2-circle' },
  cancelled: { label: 'Отменён', badge: 'text-bg-secondary', icon: 'bi-x-circle' },
};

/** Статус считается из даты визита: прошедший визит — завершён. */
export function orderStatus(order, today = isoDate()) {
  if (order.cancelled) return 'cancelled';
  return order.visit.date < today ? 'done' : 'upcoming';
}

const makeNumber = () => `ZC-${Date.now().toString(36).slice(-5).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;

export function OrdersProvider({ children }) {
  const [orders, setOrders] = usePersistentState('zc-orders', []);

  const create = useCallback((data) => {
    const order = { ...data, id: makeNumber(), email: data.email.trim().toLowerCase(), createdAt: new Date().toISOString(), cancelled: false };
    setOrders((list) => [order, ...list]);
    return order;
  }, [setOrders]);

  const cancel = useCallback((id) => {
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, cancelled: true, cancelledAt: new Date().toISOString() } : o)));
  }, [setOrders]);

  const value = useMemo(() => ({
    orders,
    create,
    cancel,
    byEmail: (email) => orders.filter((o) => o.email === String(email || '').toLowerCase()),
  }), [orders, create, cancel]);

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

export const useOrders = () => useContext(OrdersContext);
