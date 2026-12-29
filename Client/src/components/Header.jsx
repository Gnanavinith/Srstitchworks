import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { List, X, MagnifyingGlass, User, ShoppingBag, SignOut } from '@phosphor-icons/react';
import { useCart } from '../context/CartContext.jsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';

const links = [
  ['Sarees', '/shop?category=sarees'],
  ['Chudithar Material', '/shop?category=chudithar-material'],
  ['Blouse Material', '/shop?category=designer-blouse-material'],
  ['Nighties', '/shop?category=nighties'],
  ['Panties', '/shop?category=panties'],
  ['Stitching', '/tailoring'],
  ['Contact', '/contact'],
];

const tickerItems = [
  'Order on WhatsApp (+91 95147 21664)',
  'Custom Boutique Stitching Available',
  'Frog-Model & 3XL–5XL Cotton Nighties',
  'Sarees, Chudithar & Designer Blouse Materials',
  'Coimbatore Ladies Tailoring Studio',
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { itemCount } = useCart();
  const { customer, unseenCount, logout } = useCustomerAuth();

  function submit(e) {
    e.preventDefault();
    setOpen(false);
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
  }

  const searchBox = (className) => (
    <form
      onSubmit={submit}
      role="search"
      className={`${className} items-center gap-2 rounded-full border border-gold/50 bg-white px-4`}
    >
      <MagnifyingGlass size={20} className="text-wine" />
      <input
        type="search"
        aria-label="Search products"
        placeholder="Search sarees, nighties..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="min-h-11 w-full bg-transparent outline-none"
      />
    </form>
  );

  return (
    <header className="sticky top-0 z-40 w-full overflow-x-clip bg-white shadow-sm">
      <div className="topbar-marquee overflow-hidden bg-wine py-1.5 text-xs sm:text-sm font-medium text-cream">
        <div className="topbar-marquee-track motion-reduce:w-full motion-reduce:justify-center">
          {[0, 1].map((dupIndex) => (
            <div
              key={dupIndex}
              aria-hidden={dupIndex === 1 ? 'true' : undefined}
              className={`flex shrink-0 items-center ${dupIndex === 1 ? 'hidden motion-safe:flex' : ''}`}
            >
              {tickerItems.map((text) => (
                <span key={`${dupIndex}-${text}`} className="inline-flex shrink-0 items-center whitespace-nowrap">
                  <span className="px-4">{text}</span>
                  <span aria-hidden="true" className="text-gold">•</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="container-x grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 lg:h-20">
        <div>
          <button
            type="button"
            className="grid size-11 place-items-center lg:hidden"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={24} /> : <List size={24} />}
          </button>
          {searchBox('hidden lg:flex max-w-xs')}
        </div>

        <Link to="/" onClick={() => setOpen(false)} aria-label="SR Stitch Works Home">
          <img
            src="/sr-brand-kit/logo-horizontal.svg"
            alt="SR Stitch Works"
            className="h-11 w-auto lg:h-14"
          />
        </Link>

        <div className="flex items-center justify-end gap-1 text-wine">
          {customer ? (
            <>
              <Link
                to="/account"
                aria-label={`Account (${customer.name})`}
                title={`Signed in as ${customer.name}`}
                className="relative hidden size-11 place-items-center sm:grid"
              >
                <User size={24} />
                {unseenCount > 0 && (
                  <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-gold text-[10px] font-semibold text-ink">
                    {unseenCount}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Logout"
                title="Logout"
                className="hidden size-11 place-items-center text-muted hover:text-wine sm:grid"
              >
                <SignOut size={20} />
              </button>
            </>
          ) : (
            <Link to="/login" aria-label="Sign in" className="hidden size-11 place-items-center sm:grid">
              <User size={24} />
            </Link>
          )}

          <Link
            to="/cart"
            aria-label={`Cart, ${itemCount} items`}
            className="relative grid size-11 place-items-center"
          >
            <ShoppingBag size={24} />
            {itemCount > 0 && (
              <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-wine text-xs text-cream">
                {itemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      <nav
        aria-label="Main navigation"
        className={`${
          open ? 'flex' : 'hidden'
        } max-h-[70svh] flex-col overflow-y-auto border-t border-gold/30 px-4 py-2 lg:flex lg:flex-row lg:justify-center lg:gap-10 lg:py-0`}
      >
        {searchBox('flex lg:hidden mb-2 shrink-0')}
        {links.map(([name, to]) => (
          <Link
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={`nav-link shrink-0 border-b-2 ${
              pathname + search === to ? 'border-gold text-wine' : 'border-transparent'
            }`}
          >
            {name}
          </Link>
        ))}
        {customer ? (
          <>
            <Link to="/account" onClick={() => setOpen(false)} className="nav-link shrink-0 sm:hidden">
              Account ({customer.name.split(' ')[0]})
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                setOpen(false);
              }}
              className="nav-link shrink-0 text-left text-wine sm:hidden"
            >
              Logout
            </button>
          </>
        ) : (
          <Link to="/login" onClick={() => setOpen(false)} className="nav-link shrink-0 sm:hidden">
            Login / Account
          </Link>
        )}
      </nav>
    </header>
  );
}
