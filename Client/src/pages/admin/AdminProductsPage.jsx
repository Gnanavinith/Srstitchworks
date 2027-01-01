import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Plus,
  PencilSimple,
  Trash,
  UploadSimple,
  X,
  Copy,
  Images,
  CaretLeft,
  CaretRight,
  CheckCircle,
} from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api.js';
import { convertImageToWebp } from '../../lib/imageConvert.js';
import { optimizeCloudinaryUrl } from '../../config/cloudinaryAssets.js';
import { formatINR, getDiscountInfo } from '../../config/business.js';
import { SEO } from '../../components/SEO.jsx';
import { BulkUploadModal } from '../../components/admin/BulkUploadModal.jsx';

const SIZE_FILTER_OPTIONS = [
  { value: 'all', label: 'All sizes' },
  { value: 'Free Size', label: 'Free Size' },
  { value: 'Unstitched', label: 'Unstitched' },
  { value: 'M', label: 'M' },
  { value: 'L', label: 'L' },
  { value: 'XL', label: 'XL' },
  { value: '2XL', label: '2XL / XXL' },
  { value: '3XL', label: '3XL / XXXL' },
  { value: '4XL', label: '4XL' },
  { value: '5XL', label: '5XL' },
];

const STOCK_FILTER_OPTIONS = [
  { value: 'all', label: 'All stock' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'code_asc', label: 'Code: A to Z' },
];

const EMPTY_FORM = {
  title: '',
  productCode: '',
  category: '',
  description: '',
  fabricDetails: '',
  price: '',
  originalPrice: '',
  images: [],
  sizesText: 'S, M, L, XL',
  coloursText: '',
  stockStatus: 'in_stock',
  stockQty: 10,
  stitchingAvailable: false,
  stitchingCharge: 0,
  stitchingStylesText: '',
  isNewArrival: false,
  isSample: false,
  isActive: true,
};

function makeClientKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `single_${crypto.randomUUID()}`;
  }
  return `single_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function AdminProductsPage() {
  const outletContext = useOutletContext() || {};
  const { refreshAdminNavStats } = outletContext;
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategorySlug = searchParams.get('category') || 'all';
  const activeSize = searchParams.get('size') || 'all';
  const activeStock = searchParams.get('stockStatus') || 'all';
  const activeSort = searchParams.get('sort') || 'newest';
  const activeQuery = searchParams.get('q') || '';
  const activePage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(activeQuery);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [clientUploadKey, setClientUploadKey] = useState('');
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    setSearchInput(activeQuery);
  }, [activeQuery]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiRequest('/categories/admin', { auth: true });
      setCategories(res.categories || []);
    } catch {
      // Categories error surfaces on main load if auth fails
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (activeCategorySlug !== 'all') params.set('category', activeCategorySlug);
      if (activeSize !== 'all') params.set('size', activeSize);
      if (activeStock !== 'all') params.set('stockStatus', activeStock);
      if (activeSort !== 'newest') params.set('sort', activeSort);
      if (activeQuery.trim()) params.set('search', activeQuery.trim());
      params.set('page', String(activePage));
      params.set('limit', '24');

      const prodRes = await apiRequest(`/products/admin?${params.toString()}`, { auth: true });
      setProducts(prodRes.products || []);
      setTotal(prodRes.total ?? (prodRes.products?.length || 0));
      setTotalPages(prodRes.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeCategorySlug, activeSize, activeStock, activeSort, activeQuery, activePage]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  function updateQueryParam(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === 'all' || (k === 'page' && String(v) === '1') || (k === 'sort' && v === 'newest')) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  }

  async function fetchNextCodeForCategory(categoryId) {
    if (!categoryId) return '';
    try {
      const res = await apiRequest(
        `/products/admin/next-codes?category=${encodeURIComponent(categoryId)}&count=1`,
        { auth: true }
      );
      return res.codes?.[0] || '';
    } catch {
      return '';
    }
  }

  const activeCategoryObj = categories.find((c) => c.slug === activeCategorySlug);

  async function openNewModal() {
    const defaultCatId = activeCategoryObj?._id || '';
    setEditingId(null);
    setClientUploadKey(makeClientKey());
    setFormError('');
    setFormSuccess('');
    setManualImageUrl('');
    setForm({
      ...EMPTY_FORM,
      category: defaultCatId,
      productCode: '',
    });
    setModalOpen(true);
    if (defaultCatId) {
      const nextCode = await fetchNextCodeForCategory(defaultCatId);
      if (nextCode) {
        setForm((prev) => (prev.category === defaultCatId && !prev.productCode ? { ...prev, productCode: nextCode } : prev));
      }
    }
  }

  function openEditModal(product) {
    setEditingId(product._id);
    setClientUploadKey('');
    setForm({
      title: product.title || '',
      productCode: product.productCode || '',
      category: product.category?._id || product.category || '',
      description: product.description || '',
      fabricDetails: product.fabricDetails || '',
      price: product.price ?? '',
      originalPrice: product.originalPrice > 0 ? product.originalPrice : '',
      images: product.images || [],
      sizesText: (product.sizes || []).join(', '),
      coloursText: (product.colours || []).join(', '),
      stockStatus: product.stockStatus || 'in_stock',
      stockQty: product.stockQty ?? 10,
      stitchingAvailable: Boolean(product.stitchingAvailable),
      stitchingCharge: product.stitchingCharge ?? 0,
      stitchingStylesText: (product.stitchingStyles || []).join(', '),
      isNewArrival: Boolean(product.isNewArrival),
      isSample: Boolean(product.isSample),
      isActive: product.isActive !== false,
    });
    setFormError('');
    setFormSuccess('');
    setManualImageUrl('');
    setModalOpen(true);
  }

  async function openDuplicateModal(product) {
    const categoryId = product.category?._id || product.category || '';
    setEditingId(null);
    setClientUploadKey(makeClientKey());
    setFormError('');
    setFormSuccess('Duplicated details below (without photos). Review title & photos before saving.');
    setManualImageUrl('');
    setForm({
      title: product.title || '',
      productCode: '',
      category: categoryId,
      description: product.description || '',
      fabricDetails: product.fabricDetails || '',
      price: product.price ?? '',
      originalPrice: product.originalPrice > 0 ? product.originalPrice : '',
      images: [], // Rule: copy details, NOT the images
      sizesText: (product.sizes || []).join(', '),
      coloursText: (product.colours || []).join(', '),
      stockStatus: product.stockStatus || 'in_stock',
      stockQty: product.stockQty ?? 10,
      stitchingAvailable: Boolean(product.stitchingAvailable),
      stitchingCharge: product.stitchingCharge ?? 0,
      stitchingStylesText: (product.stitchingStyles || []).join(', '),
      isNewArrival: Boolean(product.isNewArrival),
      isSample: false,
      isActive: product.isActive !== false,
    });
    setModalOpen(true);
    if (categoryId) {
      const nextCode = await fetchNextCodeForCategory(categoryId);
      if (nextCode) {
        setForm((prev) => ({ ...prev, productCode: nextCode }));
      }
    }
  }

  async function handleModalCategoryChange(nextCategoryId) {
    setForm((prev) => ({ ...prev, category: nextCategoryId }));
    if (!editingId && nextCategoryId) {
      const nextCode = await fetchNextCodeForCategory(nextCategoryId);
      if (nextCode) {
        setForm((prev) => ({ ...prev, productCode: nextCode }));
      }
    }
  }

  async function handleFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setUploading(true);
    setFormError('');
    try {
      const webpFiles = await Promise.all(files.slice(0, 5).map((f) => convertImageToWebp(f)));
      const fd = new FormData();
      webpFiles.forEach((f) => fd.append('images', f));
      const res = await apiRequest('/products/upload', {
        method: 'POST',
        body: fd,
        auth: true,
        isFormData: true,
      });
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...(res.images || [])],
      }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function addManualImage() {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, { url: trimmed, publicId: '', caption: '' }],
    }));
    setManualImageUrl('');
  }

  function removeImage(idx) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  }

  async function submitProduct({ addNext = false } = {}) {
    setSaving(true);
    setFormError('');
    setFormSuccess('');

    const splitCsv = (val) =>
      val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      productCode: form.productCode.trim().toUpperCase(),
      category: form.category,
      description: form.description.trim(),
      fabricDetails: form.fabricDetails.trim(),
      price: Number(form.price),
      originalPrice: form.originalPrice === '' ? 0 : Number(form.originalPrice),
      images: form.images,
      sizes: splitCsv(form.sizesText).length ? splitCsv(form.sizesText) : ['Free Size'],
      colours: splitCsv(form.coloursText),
      stockStatus: form.stockStatus,
      stockQty: Number(form.stockQty || 0),
      stitchingAvailable: Boolean(form.stitchingAvailable),
      stitchingCharge: form.stitchingAvailable ? Number(form.stitchingCharge || 0) : 0,
      stitchingStyles: form.stitchingAvailable ? splitCsv(form.stitchingStylesText) : [],
      isNewArrival: Boolean(form.isNewArrival),
      isSample: Boolean(form.isSample),
      isActive: Boolean(form.isActive),
      ...(!editingId && clientUploadKey ? { clientUploadKey } : {}),
    };

    try {
      if (editingId) {
        await apiRequest(`/products/${editingId}`, { method: 'PUT', body: payload, auth: true });
        setModalOpen(false);
      } else {
        let attemptPayload = { ...payload };
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            await apiRequest('/products', { method: 'POST', body: attemptPayload, auth: true });
            break;
          } catch (err) {
            if (err.status === 409 && attempt === 0 && form.category) {
              const freshCode = await fetchNextCodeForCategory(form.category);
              if (freshCode && freshCode !== attemptPayload.productCode) {
                attemptPayload = { ...attemptPayload, productCode: freshCode };
                setForm((prev) => ({ ...prev, productCode: freshCode }));
                continue;
              }
            }
            throw err;
          }
        }

        if (addNext) {
          const nextCode = await fetchNextCodeForCategory(form.category);
          setClientUploadKey(makeClientKey());
          setManualImageUrl('');
          setForm((prev) => ({
            ...prev,
            title: '',
            productCode: nextCode || '',
            coloursText: '',
            description: '',
            images: [],
            isSample: false,
          }));
          setFormSuccess(
            `Saved "${payload.title}" (${attemptPayload.productCode}). Ready for the next item.`
          );
        } else {
          setModalOpen(false);
        }
      }

      await Promise.all([loadProducts(), loadCategories()]);
      refreshAdminNavStats?.();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleSave(e) {
    e.preventDefault();
    submitProduct({ addNext: false });
  }

  function handleSaveAndAddNext() {
    const formEl = document.getElementById('admin-product-form');
    if (formEl && !formEl.reportValidity()) return;
    submitProduct({ addNext: true });
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.title}" (${product.productCode})?`)) return;
    setError('');
    try {
      await apiRequest(`/products/${product._id}`, { method: 'DELETE', auth: true });
      await Promise.all([loadProducts(), loadCategories()]);
      refreshAdminNavStats?.();
    } catch (err) {
      setError(err.message);
    }
  }

  const pageTitle = activeCategoryObj ? activeCategoryObj.name : 'All Products';

  return (
    <div className="space-y-6">
      <SEO title={`${pageTitle} | Admin`} noIndex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-wine">{pageTitle}</h1>
          <p className="text-sm text-muted mt-1">
            {total} product(s) · Manage boutique garments, pricing, stock, and Cloudinary photos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="btn btn-outline !min-h-11 !px-4 text-sm"
          >
            <Images size={18} />
            <span>Bulk Upload</span>
          </button>
          <button type="button" onClick={openNewModal} className="btn btn-primary !min-h-11 !px-5 text-sm">
            <Plus size={18} />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Filters & Sorting */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateQueryParam({ q: searchInput.trim() });
        }}
        className="grid gap-3 rounded-md bg-white p-4 border border-gold/30 sm:grid-cols-2 lg:grid-cols-6 items-end"
      >
        <label className="field w-full lg:col-span-2">
          <span>Search title or code</span>
          <input
            type="search"
            className="input !min-h-11"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="e.g. SR-NTY-053 or Frock"
          />
        </label>

        <label className="field w-full">
          <span>Category</span>
          <select
            className="input !min-h-11"
            value={activeCategorySlug}
            onChange={(e) => updateQueryParam({ category: e.target.value })}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.slug}>
                {c.name} ({c.productCount ?? 0})
              </option>
            ))}
          </select>
        </label>

        <label className="field w-full">
          <span>Size</span>
          <select
            className="input !min-h-11"
            value={activeSize}
            onChange={(e) => updateQueryParam({ size: e.target.value })}
          >
            {SIZE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field w-full">
          <span>Stock</span>
          <select
            className="input !min-h-11"
            value={activeStock}
            onChange={(e) => updateQueryParam({ stockStatus: e.target.value })}
          >
            {STOCK_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex gap-2 items-end w-full">
          <label className="field flex-1 min-w-0">
            <span>Sort</span>
            <select
              className="input !min-h-11"
              value={activeSort}
              onChange={(e) => updateQueryParam({ sort: e.target.value })}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-primary !min-h-11 !px-4 text-sm shrink-0">
            Go
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-md bg-white p-4 border border-wine/30 text-wine-dark text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 animate-pulse">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="rounded-md bg-white border border-gold/25 overflow-hidden">
              <div className="aspect-[3/4] bg-blush/70" />
              <div className="p-3 space-y-2">
                <div className="h-4 w-4/5 rounded bg-blush" />
                <div className="h-3 w-1/2 rounded bg-blush" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-md bg-white p-8 text-center border border-gold/30 space-y-3">
          <p className="text-muted mx-auto">No products match these filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSearchParams({});
            }}
            className="btn btn-outline !min-h-10 !px-5 text-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {products.map((prod) => {
              const discount = getDiscountInfo(prod.price, prod.originalPrice);
              const rawImg = prod.images?.[0]?.url || '/images/prod-saree-maroon.jpg';
              const thumbUrl = optimizeCloudinaryUrl(rawImg, 640);

              return (
                <article
                  key={prod._id}
                  className="min-w-0 flex flex-col rounded-md bg-white border border-gold/30 overflow-hidden shadow-xs hover:shadow-md transition-shadow"
                >
                  {/* Large uncropped photo */}
                  <div className="relative aspect-[3/4] w-full bg-cream/70 p-1.5 flex items-center justify-center overflow-hidden">
                    <img
                      src={thumbUrl}
                      alt={prod.title}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                    {discount.hasDiscount && discount.percent > 0 && (
                      <span className="absolute top-2 right-2 rounded-full bg-wine px-2 py-0.5 text-[11px] font-semibold text-cream">
                        {discount.percent}% OFF
                      </span>
                    )}
                    {prod.isSample && (
                      <span className="absolute top-2 left-2 rounded-full bg-cream/95 border border-gold/40 px-2 py-0.5 text-[11px] font-medium text-wine">
                        Sample
                      </span>
                    )}
                    {!prod.isActive && (
                      <span className="absolute bottom-2 left-2 rounded-full bg-ink/85 px-2 py-0.5 text-[11px] text-cream">
                        Hidden
                      </span>
                    )}
                  </div>

                  {/* Card Info */}
                  <div className="flex flex-1 min-w-0 flex-col gap-1.5 p-3">
                    <div className="flex items-center justify-between gap-1.5 text-[11px]">
                      <span className="font-mono font-medium text-muted truncate">
                        {prod.productCode}
                      </span>
                      <span className="text-muted truncate">
                        {prod.category?.name || 'Uncategorized'}
                      </span>
                    </div>

                    <h3 className="font-display text-lg leading-tight text-ink line-clamp-2 min-h-[2.4em] break-words">
                      {prod.title}
                    </h3>

                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <strong className="text-base text-wine tabular-nums">
                        {formatINR(prod.price)}
                      </strong>
                      {discount.hasDiscount && (
                        <span className="text-xs text-muted line-through tabular-nums">
                          {formatINR(discount.originalPrice)}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-muted space-y-0.5">
                      <p className="truncate">
                        Size: {(prod.sizes || []).join(', ') || 'Free Size'}
                      </p>
                      <p>
                        Stock:{' '}
                        <span
                          className={
                            prod.stockStatus === 'out_of_stock'
                              ? 'text-wine-dark font-semibold'
                              : prod.stockStatus === 'low_stock'
                              ? 'text-gold-ink font-semibold'
                              : 'text-whatsapp font-medium'
                          }
                        >
                          {prod.stockStatus.replace('_', ' ')} ({prod.stockQty})
                        </span>
                      </p>
                    </div>

                    {/* Card Actions: Edit, Duplicate, Delete */}
                    <div className="mt-auto grid grid-cols-3 gap-1.5 pt-2.5 border-t border-gold/20">
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        title="Edit product"
                        className="inline-flex min-h-9 items-center justify-center gap-1 rounded border border-wine/30 px-1.5 text-[11px] font-medium text-wine hover:bg-blush/50"
                      >
                        <PencilSimple size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDuplicateModal(prod)}
                        title="Duplicate details without images"
                        className="inline-flex min-h-9 items-center justify-center gap-1 rounded border border-gold/50 px-1.5 text-[11px] font-medium text-ink hover:bg-cream"
                      >
                        <Copy size={13} />
                        <span>Copy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(prod)}
                        title="Delete product"
                        className="inline-flex min-h-9 items-center justify-center gap-1 rounded border border-wine/30 px-1.5 text-[11px] font-medium text-wine-dark hover:bg-blush"
                      >
                        <Trash size={13} />
                        <span>Del</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Server-Side Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Admin products pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-white px-4 py-3 border border-gold/30"
            >
              <span className="text-xs text-muted">
                Page <strong className="text-ink">{activePage}</strong> of{' '}
                <strong className="text-ink">{totalPages}</strong> · {total} total products
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activePage <= 1}
                  onClick={() => updateQueryParam({ page: activePage - 1 })}
                  className="btn btn-outline !min-h-9 !px-3 text-xs"
                >
                  <CaretLeft size={14} />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={activePage >= totalPages}
                  onClick={() => updateQueryParam({ page: activePage + 1 })}
                  className="btn btn-outline !min-h-9 !px-3 text-xs"
                >
                  <span>Next</span>
                  <CaretRight size={14} />
                </button>
              </div>
            </nav>
          )}
        </>
      )}

      {/* Bulk Upload Modal (up to 25 photos) */}
      <BulkUploadModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        categories={categories}
        defaultCategoryId={activeCategoryObj?._id || ''}
        onPublished={() => {
          loadProducts();
          loadCategories();
          refreshAdminNavStats?.();
        }}
      />

      {/* Add / Edit / Duplicate Product Modal */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-ink/55 flex items-end sm:items-center justify-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? 'Edit product' : 'Add product'}
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <div className="flex w-full max-w-2xl max-h-[92svh] sm:max-h-[90vh] flex-col overflow-hidden rounded-t-xl sm:rounded-md bg-cream shadow-xl border border-gold/40">
              <div className="flex shrink-0 items-center justify-between gap-4 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-gold/30 bg-cream">
                <h2 className="font-display text-2xl sm:text-3xl text-wine">
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="size-10 grid place-items-center rounded-full hover:bg-blush text-wine"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="admin-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                {formSuccess && (
                  <div className="mb-4 flex items-center gap-2 rounded-md bg-white border border-whatsapp/40 p-3 text-sm text-whatsapp">
                    <CheckCircle size={18} weight="fill" className="shrink-0" />
                    <span>{formSuccess}</span>
                  </div>
                )}

                <form
                  id="admin-product-form"
                  onSubmit={handleSave}
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <label className="field min-w-0 sm:col-span-2">
                    <span>Product Title *</span>
                    <input
                      type="text"
                      required
                      className="input"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                  </label>

                  <label className="field min-w-0">
                    <span>Product Code *</span>
                    <input
                      type="text"
                      required
                      className="input font-mono uppercase"
                      value={form.productCode}
                      onChange={(e) => setForm({ ...form, productCode: e.target.value })}
                      placeholder="SR-SAR-105"
                    />
                  </label>

                  <label className="field min-w-0">
                    <span>Category *</span>
                    <select
                      required
                      className="input"
                      value={form.category}
                      onChange={(e) => handleModalCategoryChange(e.target.value)}
                    >
                      <option value="">Select category</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field min-w-0">
                    <span>Discount / Selling Price (INR) *</span>
                    <input
                      type="number"
                      min="0"
                      required
                      className="input"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                    />
                  </label>

                  <label className="field min-w-0">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span>Original Price / MRP (INR)</span>
                      {(() => {
                        const preview = getDiscountInfo(form.price, form.originalPrice);
                        return preview.hasDiscount ? (
                          <span className="text-xs font-semibold text-wine">
                            {preview.percent}% OFF · Save {formatINR(preview.savings)}
                          </span>
                        ) : null;
                      })()}
                    </span>
                    <input
                      type="number"
                      min="0"
                      className="input"
                      value={form.originalPrice}
                      onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                      placeholder="Optional (leave blank if no discount)"
                    />
                  </label>

                  <label className="field min-w-0">
                    <span>Fabric Details</span>
                    <input
                      type="text"
                      className="input"
                      value={form.fabricDetails}
                      onChange={(e) => setForm({ ...form, fabricDetails: e.target.value })}
                      placeholder="Pure Coimbatore Cotton · 5.5m"
                    />
                  </label>

                  <label className="field min-w-0">
                    <span>Sizes (comma-separated)</span>
                    <input
                      type="text"
                      className="input"
                      value={form.sizesText}
                      onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
                      placeholder="L, XL, 2XL, 3XL, 4XL, 5XL"
                    />
                  </label>

                  <label className="field min-w-0">
                    <span>Colours (comma-separated)</span>
                    <input
                      type="text"
                      className="input"
                      value={form.coloursText}
                      onChange={(e) => setForm({ ...form, coloursText: e.target.value })}
                      placeholder="Deep Wine, Antique Gold"
                    />
                  </label>

                  <label className="field min-w-0">
                    <span>Stock Status</span>
                    <select
                      className="input"
                      value={form.stockStatus}
                      onChange={(e) => setForm({ ...form, stockStatus: e.target.value })}
                    >
                      <option value="in_stock">In Stock</option>
                      <option value="low_stock">Low Stock</option>
                      <option value="out_of_stock">Out of Stock</option>
                    </select>
                  </label>

                  <label className="field min-w-0">
                    <span>Stock Quantity</span>
                    <input
                      type="number"
                      min="0"
                      className="input"
                      value={form.stockQty}
                      onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
                    />
                  </label>

                  <label className="field min-w-0 sm:col-span-2">
                    <span>Description</span>
                    <textarea
                      rows={3}
                      className="input"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </label>

                  {/* Stitching Options */}
                  <div className="min-w-0 sm:col-span-2 rounded-md bg-white p-4 border border-gold/30 space-y-3">
                    <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.stitchingAvailable}
                        onChange={(e) => setForm({ ...form, stitchingAvailable: e.target.checked })}
                        className="size-4 accent-wine"
                      />
                      <span>Offer Stitching Add-on for this product</span>
                    </label>

                    {form.stitchingAvailable && (
                      <div className="grid gap-3 sm:grid-cols-2 pt-1">
                        <label className="field min-w-0">
                          <span>Stitching Charge (INR)</span>
                          <input
                            type="number"
                            min="0"
                            className="input"
                            value={form.stitchingCharge}
                            onChange={(e) => setForm({ ...form, stitchingCharge: e.target.value })}
                          />
                        </label>
                        <label className="field min-w-0">
                          <span>Available Styles (comma-separated)</span>
                          <input
                            type="text"
                            className="input"
                            value={form.stitchingStylesText}
                            onChange={(e) => setForm({ ...form, stitchingStylesText: e.target.value })}
                            placeholder="Straight Cut, Anarkali, Boat Neck"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Images */}
                  <div className="min-w-0 sm:col-span-2 rounded-md bg-white p-4 border border-gold/30 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium">Product Images (max 5 MB, JPG/PNG/WebP)</span>
                      <label className="btn btn-outline !min-h-10 !px-4 text-xs cursor-pointer">
                        <UploadSimple size={15} />
                        <span>{uploading ? 'Uploading...' : 'Upload to Cloudinary'}</span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="hidden"
                          onChange={handleFileUpload}
                          disabled={uploading}
                        />
                      </label>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 min-w-0">
                      <input
                        type="text"
                        className="input min-w-0 flex-1 !min-h-10 text-sm"
                        value={manualImageUrl}
                        onChange={(e) => setManualImageUrl(e.target.value)}
                        placeholder="Or paste image URL (e.g. /images/prod-saree-maroon.jpg)"
                      />
                      <button
                        type="button"
                        onClick={addManualImage}
                        className="btn btn-outline !min-h-10 !px-4 text-xs shrink-0"
                      >
                        Add URL
                      </button>
                    </div>

                    {form.images.length > 0 && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {form.images.map((img, idx) => (
                          <div key={idx} className="relative group">
                            <img
                              src={img.url}
                              alt={`Product ${idx + 1}`}
                              className="size-20 rounded object-contain bg-cream border border-gold/30"
                            />
                            <button
                              type="button"
                              onClick={() => removeImage(idx)}
                              aria-label="Remove image"
                              className="absolute -top-2 -right-2 size-6 rounded-full bg-wine text-cream grid place-items-center text-xs shadow"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Flags */}
                  <div className="min-w-0 sm:col-span-2 flex flex-wrap gap-5 pt-1 text-sm">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isNewArrival}
                        onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                        className="size-4 accent-wine"
                      />
                      <span>New Arrival</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isSample}
                        onChange={(e) => setForm({ ...form, isSample: e.target.checked })}
                        className="size-4 accent-wine"
                      />
                      <span>Mark as Sample Product</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                        className="size-4 accent-wine"
                      />
                      <span>Visible on Storefront</span>
                    </label>
                  </div>
                </form>
              </div>

              <div className="shrink-0 border-t border-gold/30 bg-cream px-4 py-3 sm:px-6 sm:py-4 space-y-2.5">
                {formError && (
                  <div className="rounded-md bg-blush/90 border border-wine/30 p-2.5 text-sm text-wine-dark">
                    {formError}
                  </div>
                )}
                <div className="flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn btn-outline !min-h-11 !px-5 text-sm"
                  >
                    Cancel
                  </button>
                  {!editingId && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveAndAddNext}
                      className="btn btn-outline !min-h-11 !px-5 text-sm"
                    >
                      {saving ? 'Saving...' : 'Save & Add Next'}
                    </button>
                  )}
                  <button
                    type="submit"
                    form="admin-product-form"
                    disabled={saving}
                    className="btn btn-primary !min-h-11 !px-6 text-sm"
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
