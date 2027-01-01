import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  SquaresFour,
  Dress,
  Tag,
  ClipboardText,
  SignOut,
  ArrowSquareOut,
  List,
  X,
  CaretDown,
} from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest } from '../../lib/api.js';

const NAV_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: SquaresFour, end: true },
  { to: '/admin/products', label: 'Products', icon: Dress },
  { to: '/admin/catalog', label: 'Categories & Services', icon: Tag },
  { to: '/admin/enquiries', label: 'Enquiries', icon: ClipboardText },
];

export function AdminLayout() {
  const { admin, loading, logout } = useAuth();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newEnquiriesCount, setNewEnquiriesCount] = useState(0);
  const [adminCategories, setAdminCategories] = useState([]);
  const [productsExpanded, setProductsExpanded] = useState(() =>
    location.pathname.startsWith('/admin/products')
  );

  const refreshAdminNavStats = useCallback(() => {
    if (!admin) return;
    Promise.all([
      apiRequest('/enquiries/stats', { auth: true }),
      apiRequest('/categories/admin', { auth: true }),
    ])
      .then(([statsRes, catRes]) => {
        setNewEnquiriesCount(statsRes.stats?.newEnquiries || 0);
        setAdminCategories(catRes.categories || []);
      })
      .catch(() => {});
  }, [admin]);

  useEffect(() => {
    refreshAdminNavStats();
  }, [refreshAdminNavStats, location.pathname]);

  useEffect(() => {
    if (location.pathname.startsWith('/admin/products')) {
      setProductsExpanded(true);
    }
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.classList.add('admin-scroll');
    return () => {
      document.documentElement.classList.remove('admin-scroll');
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3 animate-pulse">
          <div className="h-8 w-48 rounded bg-blush" />
          <div className="h-32 rounded bg-blush" />
        </div>
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  const activeNavItem =
    NAV_LINKS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || NAV_LINKS[0];

  const totalProductsCount = adminCategories.reduce(
    (sum, cat) => sum + Number(cat.productCount || 0),
    0
  );
  const activeCategorySlug =
    location.pathname === '/admin/products'
      ? new URLSearchParams(location.search).get('category') || 'all'
      : '';

  const closeSidebar = () => setSidebarOpen(false);

  const renderSidebarContent = (onNavigate, scope = 'desktop') => (
    <div className="flex h-full flex-col bg-white border-r border-gold/30">
      <div className="flex h-16 items-center justify-between gap-3 px-5 border-b border-gold/25">
        <Link to="/admin" onClick={onNavigate} className="flex items-center gap-2.5 min-w-0">
          <img
            src="/sr-brand-kit/favicon.svg"
            alt=""
            className="size-9 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <span className="font-display text-xl font-semibold text-wine block leading-none truncate">
              SR Stitch Works
            </span>
            <span className="text-[11px] text-muted tracking-wide block mt-0.5">
              Boutique Admin
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={closeSidebar}
          aria-label="Close sidebar"
          className="size-9 grid place-items-center rounded-full text-wine hover:bg-blush/60 lg:hidden"
        >
          <X size={20} />
        </button>
      </div>

      <nav aria-label="Admin sidebar navigation" className="admin-scroll flex-1 overflow-y-auto space-y-1.5 p-4">
        {NAV_LINKS.map((item) => {
          const Icon = item.icon;
          const isProducts = item.to === '/admin/products';
          const isEnquiries = item.to === '/admin/enquiries';

          if (isProducts) {
            const onProductsRoute = location.pathname.startsWith('/admin/products');
            return (
              <div key={item.to} className="space-y-1">
                <button
                  type="button"
                  aria-expanded={productsExpanded}
                  onClick={() => setProductsExpanded((prev) => !prev)}
                  className={`w-full flex items-center justify-between gap-3 rounded-md px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    onProductsRoute
                      ? 'bg-blush/80 text-wine font-semibold'
                      : 'text-ink hover:bg-blush/50 hover:text-wine'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon size={18} className="shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-cream border border-gold/30 px-1.5 text-[11px] font-semibold text-wine">
                      {totalProductsCount}
                    </span>
                    <CaretDown
                      size={14}
                      weight="bold"
                      className={`transition-transform duration-200 ${
                        productsExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                {productsExpanded && (
                  <div className="ml-4 pl-3 border-l border-gold/35 space-y-1">
                    <Link
                      to="/admin/products"
                      onClick={onNavigate}
                      className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                        activeCategorySlug === 'all'
                          ? 'bg-wine text-cream shadow-xs'
                          : 'text-ink hover:bg-blush/50 hover:text-wine'
                      }`}
                    >
                      <span className="truncate">All Products</span>
                      <span
                        className={`inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
                          activeCategorySlug === 'all'
                            ? 'bg-cream text-wine'
                            : 'bg-cream border border-gold/25 text-muted'
                        }`}
                      >
                        {totalProductsCount}
                      </span>
                    </Link>

                    {adminCategories.map((cat) => {
                      const isCatActive = activeCategorySlug === cat.slug;
                      return (
                        <Link
                          key={cat._id}
                          to={`/admin/products?category=${encodeURIComponent(cat.slug)}`}
                          onClick={onNavigate}
                          className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                            isCatActive
                              ? 'bg-wine text-cream shadow-xs'
                              : 'text-ink hover:bg-blush/50 hover:text-wine'
                          }`}
                        >
                          <span className="truncate">{cat.name}</span>
                          <span
                            className={`inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
                              isCatActive
                                ? 'bg-cream text-wine'
                                : 'bg-cream border border-gold/25 text-muted'
                            }`}
                          >
                            {cat.productCount || 0}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `relative flex items-center justify-between gap-3 rounded-md px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-cream'
                    : 'text-ink hover:bg-blush/50 hover:text-wine'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId={`admin-active-pill-${scope}`}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 380, damping: 32 }
                      }
                      className="absolute inset-0 rounded-md bg-wine shadow-xs"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3 min-w-0">
                    <Icon size={18} className="shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isEnquiries && newEnquiriesCount > 0 && (
                    <span
                      className={`relative z-10 inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold transition-colors ${
                        isActive ? 'bg-cream text-wine' : 'bg-gold text-ink'
                      }`}
                    >
                      {newEnquiriesCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-gold/25 p-4 space-y-2">
        <div className="rounded-md bg-cream px-3 py-2.5 border border-gold/20">
          <span className="text-[11px] uppercase tracking-wider text-muted block">Signed in as</span>
          <span className="text-xs font-medium text-ink block truncate mt-0.5">{admin.email}</span>
        </div>

        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-md px-3.5 py-2 text-sm font-medium text-wine hover:bg-blush/50"
        >
          <ArrowSquareOut size={17} />
          <span>View Storefront</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            closeSidebar();
            logout();
          }}
          className="w-full flex items-center gap-2.5 rounded-md px-3.5 py-2 text-sm font-medium text-wine-dark hover:bg-blush/60"
        >
          <SignOut size={17} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-clip bg-cream text-ink flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarContent(undefined, 'desktop')}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
              onClick={closeSidebar}
            />
            <motion.aside
              initial={reduceMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={reduceMotion ? undefined : { x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl"
            >
              {renderSidebarContent(closeSidebar, 'mobile')}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column with Sticky Topbar */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-gold/30 bg-white/95 backdrop-blur-md">
          <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open admin navigation"
                aria-expanded={sidebarOpen}
                onClick={() => setSidebarOpen(true)}
                className="inline-flex size-10 items-center justify-center rounded-md border border-gold/35 text-wine hover:bg-blush/50 lg:hidden"
              >
                <List size={20} />
              </button>

              <div className="min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-ink block leading-none">
                  Admin Panel
                </span>
                <motion.span
                  key={activeNavItem.label}
                  initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-xl font-semibold text-wine truncate block"
                >
                  {activeNavItem.label}
                </motion.span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden md:inline-block rounded-full bg-cream border border-gold/30 px-3 py-1 text-xs font-medium text-muted">
                {admin.email}
              </span>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-3.5 py-1.5 text-xs font-medium text-wine hover:bg-blush/50"
              >
                <ArrowSquareOut size={15} />
                <span className="hidden sm:inline">Storefront</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-full bg-wine px-3.5 py-1.5 text-xs font-medium text-cream hover:bg-wine-dark"
              >
                <SignOut size={15} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full min-w-0 max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
          <motion.div
            key={location.pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <Outlet context={{ refreshAdminNavStats }} />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
