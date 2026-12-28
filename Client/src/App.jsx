import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { CustomerAuthProvider } from './context/CustomerAuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { ScrollToTop } from './components/ScrollToTop.jsx';
import { Layout } from './components/Layout.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ShopPage } from './pages/ShopPage.jsx';
import { ProductPage } from './pages/ProductPage.jsx';
import { TailoringPage } from './pages/TailoringPage.jsx';
import { CartPage } from './pages/CartPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { CustomerAuthPage } from './pages/CustomerAuthPage.jsx';
import { AccountPage } from './pages/AccountPage.jsx';
import { TermsPolicyPage } from './pages/TermsPolicyPage.jsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.jsx';
import { AdminLayout } from './pages/admin/AdminLayout.jsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx';
import { AdminProductsPage } from './pages/admin/AdminProductsPage.jsx';
import { AdminCatalogPage } from './pages/admin/AdminCatalogPage.jsx';
import { AdminEnquiriesPage } from './pages/admin/AdminEnquiriesPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <CustomerAuthProvider>
        <CartProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              {/* Public Storefront */}
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/product/:idOrSlug" element={<ProductPage />} />
                <Route path="/tailoring" element={<TailoringPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<CustomerAuthPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/terms" element={<TermsPolicyPage />} />
                <Route path="/privacy" element={<TermsPolicyPage />} />
              </Route>

              {/* Protected Admin Panel */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="catalog" element={<AdminCatalogPage />} />
                <Route path="enquiries" element={<AdminEnquiriesPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </CustomerAuthProvider>
    </AuthProvider>
  );
}
