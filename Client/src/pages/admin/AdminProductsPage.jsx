import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, PencilSimple, Trash, UploadSimple, X } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api.js';
import { convertImageToWebp } from '../../lib/imageConvert.js';
import { formatINR, getDiscountInfo } from '../../config/business.js';
import { SEO } from '../../components/SEO.jsx';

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

export function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (catFilter !== 'all') params.set('category', catFilter);

      const [prodRes, catRes] = await Promise.all([
        apiRequest(`/products/admin?${params.toString()}`, { auth: true }),
        apiRequest('/categories/admin', { auth: true }),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catFilter]);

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

  function openNewModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category: catFilter !== 'all' ? catFilter : '',
    });
    setFormError('');
    setManualImageUrl('');
    setModalOpen(true);
  }

  function openEditModal(product) {
    setEditingId(product._id);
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
    setManualImageUrl('');
    setModalOpen(true);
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

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');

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
    };

    try {
      if (editingId) {
        await apiRequest(`/products/${editingId}`, { method: 'PUT', body: payload, auth: true });
      } else {
        await apiRequest('/products', { method: 'POST', body: payload, auth: true });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.title}" (${product.productCode})?`)) return;
    try {
      await apiRequest(`/products/${product._id}`, { method: 'DELETE', auth: true });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <SEO title="Manage Products" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-wine">Products</h1>
          <p className="text-sm text-muted mt-1">
            Add boutique garments, fabrics, sizes, stitching charges, and Cloudinary photos.
          </p>
        </div>
        <button type="button" onClick={openNewModal} className="btn btn-primary !min-h-11 !px-5 text-sm">
          <Plus size={18} />
          <span>Add Product</span>
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadData();
        }}
        className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:items-end rounded-md bg-white p-4 border border-gold/30"
      >
        <label className="field w-full sm:flex-1 sm:min-w-52">
          <span>Search title or code</span>
          <input
            type="text"
            className="input !min-h-11"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. SR-SAR-101 or Nighty"
          />
        </label>
        <label className="field w-full sm:w-56">
          <span>Category</span>
          <select
            className="input !min-h-11"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-outline !min-h-11 !px-5 text-sm w-full sm:w-auto">
          Search
        </button>
      </form>

      {error && (
        <div className="rounded-md bg-white p-4 border border-wine/30 text-wine-dark text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-md bg-white border border-gold/25" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-md bg-white p-8 text-center border border-gold/30">
          <p className="text-muted">No products match this filter.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {products.map((prod) => (
            <div
              key={prod._id}
              className="min-w-0 rounded-md bg-white p-4 border border-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
            >
              <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                <img
                  src={prod.images?.[0]?.url || '/images/prod-saree-maroon.jpg'}
                  alt={prod.title}
                  className="size-16 rounded-sm object-cover bg-blush shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="font-medium text-ink break-words line-clamp-2">{prod.title}</span>
                    {prod.isSample && <span className="tag text-xs py-0.5 px-2">Sample</span>}
                    {!prod.isActive && (
                      <span className="rounded-full bg-muted/20 px-2 py-0.5 text-xs text-muted">Hidden</span>
                    )}
                  </div>
                  <p className="text-sm text-muted break-words mt-0.5">
                    {prod.productCode} · {prod.category?.name || 'Uncategorized'} ·{' '}
                    <strong className="text-wine">{formatINR(prod.price)}</strong>
                    {(() => {
                      const d = getDiscountInfo(prod.price, prod.originalPrice);
                      return d.hasDiscount ? (
                        <span className="ml-1.5 text-xs">
                          <span className="line-through text-muted/80">{formatINR(d.originalPrice)}</span>{' '}
                          <span className="font-semibold text-wine">({d.percent}% OFF)</span>
                        </span>
                      ) : null;
                    })()}
                    {prod.stitchingAvailable ? ` (+${formatINR(prod.stitchingCharge)} stitching)` : ''}
                  </p>
                  <p className="text-xs text-muted break-words mt-0.5">
                    Sizes: {(prod.sizes || []).join(', ')} · Stock: {prod.stockStatus.replace('_', ' ')} ({prod.stockQty})
                  </p>
                </div>
              </div>

              <div className="flex w-full sm:w-auto items-center justify-end gap-2 shrink-0 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-gold/20">
                <button
                  type="button"
                  onClick={() => openEditModal(prod)}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-wine/30 px-4 py-2 text-xs font-medium text-wine hover:bg-blush/50"
                >
                  <PencilSimple size={15} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(prod)}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-wine/30 px-4 py-2 text-xs font-medium text-wine-dark hover:bg-blush"
                >
                  <Trash size={15} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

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

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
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
                      className="input"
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
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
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
                              className="size-20 rounded object-cover border border-gold/30"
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
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn btn-outline !min-h-11 !px-5 text-sm"
                  >
                    Cancel
                  </button>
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
