import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getCustomerToken, setCustomerToken } from '../lib/api.js';

const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [unseenCount, setUnseenCount] = useState(0);
  const [loading, setLoading] = useState(() => Boolean(getCustomerToken()));

  useEffect(() => {
    const token = getCustomerToken();
    if (!token) return;

    let active = true;
    apiRequest('/customer/me', { auth: 'customer' })
      .then((res) => {
        if (active) {
          setCustomer(res.customer);
          setUnseenCount(res.unseenNewProductsCount || 0);
        }
      })
      .catch(() => {
        setCustomerToken('');
        if (active) {
          setCustomer(null);
          setUnseenCount(0);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function register(payload) {
    const res = await apiRequest('/customer/register', {
      method: 'POST',
      body: payload,
    });
    setCustomerToken(res.token);
    setCustomer(res.customer);
    setUnseenCount(res.unseenNewProductsCount || 0);
    return res.customer;
  }

  async function login(email, password) {
    const res = await apiRequest('/customer/login', {
      method: 'POST',
      body: { email, password },
    });
    setCustomerToken(res.token);
    setCustomer(res.customer);
    setUnseenCount(res.unseenNewProductsCount || 0);
    return res.customer;
  }

  function logout() {
    setCustomerToken('');
    setCustomer(null);
    setUnseenCount(0);
  }

  async function markRecentProductsSeen() {
    await apiRequest('/customer/recent-products/seen', {
      method: 'POST',
      auth: 'customer',
    });
    setUnseenCount(0);
  }

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        loading,
        unseenCount,
        register,
        login,
        logout,
        markRecentProductsSeen,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error('useCustomerAuth must be used inside CustomerAuthProvider');
  return ctx;
}
