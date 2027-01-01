import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  UploadSimple,
  X,
  CheckCircle,
  WarningCircle,
  ArrowClockwise,
  Images,
} from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api.js';
import { convertImageToWebp } from '../../lib/imageConvert.js';
import { formatINR, getDiscountInfo } from '../../config/business.js';

const MAX_BULK_PHOTOS = 25;
const PUBLISH_CONCURRENCY = 2;

function createUploadKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bulk_${crypto.randomUUID()}`;
  }
  return `bulk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Bulk product upload modal supporting up to 25 photos at once with shared batch defaults,
 * server-generated unique product codes, empty required titles, per-item progress, and safe retries.
 */
export function BulkUploadModal({ open, onClose, categories, defaultCategoryId, onPublished }) {
  const [batch, setBatch] = useState({
    category: defaultCategoryId || '',
    sizesText: 'Free Size',
    price: '',
    originalPrice: '',
    fabricDetails: '',
    stockStatus: 'in_stock',
    stockQty: 1,
    isNewArrival: true,
    isActive: true,
  });
  const [rows, setRows] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const [batchError, setBatchError] = useState('');
  const [assigningCodes, setAssigningCodes] = useState(false);
  const rowsRef = useRef([]);

  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !publishing) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, publishing, onClose]);

  useEffect(() => {
    if (open && defaultCategoryId && !batch.category) {
      setBatch((prev) => ({ ...prev, category: defaultCategoryId }));
    }
  }, [open, defaultCategoryId, batch.category]);

  useEffect(() => {
    return () => {
      rowsRef.current.forEach((r) => {
        if (r.previewUrl) URL.revokeObjectURL(r.previewUrl);
      });
    };
  }, []);

  async function assignNextCodes(categoryId, targetRows) {
    if (!categoryId || !targetRows.length) return targetRows;
    setAssigningCodes(true);
    try {
      const res = await apiRequest(
        `/products/admin/next-codes?category=${encodeURIComponent(categoryId)}&count=${targetRows.length}`,
        { auth: true }
      );
      const codes = res.codes || [];
      return targetRows.map((row, idx) =>
        row.status === 'published'
          ? row
          : { ...row, productCode: codes[idx] || row.productCode }
      );
    } catch (err) {
      setBatchError(err.message);
      return targetRows;
    } finally {
      setAssigningCodes(false);
    }
  }

  async function handleSelectPhotos(e) {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (!picked.length) return;

    setBatchError('');
    const remainingSlots = MAX_BULK_PHOTOS - rows.length;
    if (remainingSlots <= 0) {
      setBatchError(`Maximum ${MAX_BULK_PHOTOS} photos allowed per batch.`);
      return;
    }

    const accepted = picked.slice(0, remainingSlots);
    if (picked.length > remainingSlots) {
      setBatchError(`Only the first ${remainingSlots} photo(s) were added (max ${MAX_BULK_PHOTOS}).`);
    }

    const newRows = accepted.map((file) => ({
      id: createUploadKey(),
      clientUploadKey: createUploadKey(),
      file,
      previewUrl: URL.createObjectURL(file),
      title: '', // Rule: never auto-fill from camera filename
      productCode: '',
      coloursText: '',
      description: '',
      uploadedImage: null,
      status: 'pending',
      error: '',
      productId: '',
    }));

    const combined = [...rows, ...newRows];
    if (batch.category) {
      const unallocated = combined.filter((r) => r.status !== 'published');
      const res = await assignNextCodes(batch.category, unallocated);
      const byId = new Map(res.map((r) => [r.id, r]));
      setRows(combined.map((r) => byId.get(r.id) || r));
    } else {
      setRows(combined);
    }
  }

  async function handleCategoryChange(nextCatId) {
    setBatch((prev) => ({ ...prev, category: nextCatId }));
    setBatchError('');
    if (!nextCatId || rows.length === 0) return;

    const editableRows = rows.filter((r) => r.status !== 'published');
    if (!editableRows.length) return;
    const allocated = await assignNextCodes(nextCatId, editableRows);
    const byId = new Map(allocated.map((r) => [r.id, r]));
    setRows((prev) => prev.map((r) => byId.get(r.id) || r));
  }

  function updateRow(id, patch) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function removeRow(id) {
    setRows((prev) => {
      const target = prev.find((r) => r.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((r) => r.id !== id);
    });
  }

  function validateBatch(targetRows) {
    if (!batch.category) return 'Please select a category for the batch.';
    if (batch.price === '' || Number(batch.price) < 0) {
      return 'Please enter a valid selling / discount price.';
    }
    if (batch.originalPrice !== '' && Number(batch.originalPrice) < Number(batch.price)) {
      return 'Original price (MRP) must be greater than or equal to the selling price.';
    }
    if (!targetRows.length) return 'Please select at least one photo to upload.';

    const missingTitle = targetRows.find((r) => r.title.trim().length < 2);
    if (missingTitle) {
      return 'Every photo row must have a product title (at least 2 characters) before publishing.';
    }
    const missingCode = targetRows.find((r) => r.productCode.trim().length < 2);
    if (missingCode) {
      return 'Every photo row must have a unique product code.';
    }
    return '';
  }

  async function publishSingleRow(rowSnapshot) {
    const { id } = rowSnapshot;
    try {
      let uploadedImage = rowSnapshot.uploadedImage;

      if (!uploadedImage) {
        updateRow(id, { status: 'converting', error: '' });
        const webpFile = await convertImageToWebp(rowSnapshot.file);

        updateRow(id, { status: 'uploading', error: '' });
        const fd = new FormData();
        fd.append('images', webpFile);
        const upRes = await apiRequest('/products/upload?folder=products', {
          method: 'POST',
          body: fd,
          auth: true,
          isFormData: true,
        });
        uploadedImage = upRes.images?.[0];
        if (!uploadedImage?.url) {
          throw new Error('Image upload did not return a URL');
        }
        updateRow(id, { uploadedImage });
      }

      updateRow(id, { status: 'saving', error: '' });
      const splitCsv = (val) =>
        String(val || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      const basePayload = {
        title: rowSnapshot.title.trim(),
        category: batch.category,
        description: rowSnapshot.description.trim(),
        fabricDetails: batch.fabricDetails.trim(),
        price: Number(batch.price),
        originalPrice: batch.originalPrice === '' ? 0 : Number(batch.originalPrice),
        images: [uploadedImage],
        sizes: splitCsv(batch.sizesText).length ? splitCsv(batch.sizesText) : ['Free Size'],
        colours: splitCsv(rowSnapshot.coloursText),
        stockStatus: batch.stockStatus,
        stockQty: Number(batch.stockQty || 0),
        stitchingAvailable: false,
        stitchingCharge: 0,
        stitchingStyles: [],
        isNewArrival: Boolean(batch.isNewArrival),
        isSample: false,
        isActive: Boolean(batch.isActive),
        clientUploadKey: rowSnapshot.clientUploadKey,
      };

      let candidateCode = rowSnapshot.productCode.trim().toUpperCase();
      let createdRes = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          createdRes = await apiRequest('/products', {
            method: 'POST',
            body: { ...basePayload, productCode: candidateCode },
            auth: true,
          });
          break;
        } catch (err) {
          if (err.status === 409 && attempt < 2) {
            const nextRes = await apiRequest(
              `/products/admin/next-codes?category=${encodeURIComponent(batch.category)}&count=1`,
              { auth: true }
            );
            const freshCode = nextRes.codes?.[0];
            if (!freshCode || freshCode === candidateCode) throw err;
            candidateCode = freshCode;
            updateRow(id, { productCode: freshCode });
          } else {
            throw err;
          }
        }
      }

      updateRow(id, {
        status: 'published',
        error: '',
        productCode: createdRes?.product?.productCode || candidateCode,
        productId: createdRes?.product?._id || '',
      });
      return true;
    } catch (err) {
      updateRow(id, { status: 'failed', error: err.message || 'Publish failed' });
      return false;
    }
  }

  async function runPublishQueue(onlyFailed = false) {
    const queue = rows.filter((r) => (onlyFailed ? r.status === 'failed' : r.status !== 'published'));
    const validationError = validateBatch(queue);
    if (validationError) {
      setBatchError(validationError);
      return;
    }

    setBatchError('');
    setPublishing(true);

    let cursor = 0;
    let anySuccess = false;

    async function worker() {
      while (cursor < queue.length) {
        const idx = cursor;
        cursor += 1;
        const ok = await publishSingleRow(queue[idx]);
        if (ok) anySuccess = true;
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(PUBLISH_CONCURRENCY, queue.length) }, () => worker())
    );

    setPublishing(false);
    if (anySuccess) {
      onPublished?.();
    }
  }

  if (!open) return null;

  const publishedCount = rows.filter((r) => r.status === 'published').length;
  const failedCount = rows.filter((r) => r.status === 'failed').length;
  const pendingCount = rows.filter((r) => r.status !== 'published').length;
  const discountPreview = getDiscountInfo(batch.price, batch.originalPrice);

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-ink/55 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bulk upload products"
      onClick={(e) => {
        if (e.target === e.currentTarget && !publishing) onClose();
      }}
    >
      <div className="flex w-full max-w-5xl max-h-[94svh] flex-col overflow-hidden rounded-t-xl sm:rounded-md bg-cream shadow-xl border border-gold/40">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 px-4 py-3.5 sm:px-6 border-b border-gold/30 bg-cream">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl text-wine">
              Bulk Upload Products
            </h2>
            <p className="text-xs text-muted">
              Select up to {MAX_BULK_PHOTOS} photos, set shared batch defaults, enter titles, and publish safely.
            </p>
          </div>
          <button
            type="button"
            disabled={publishing}
            onClick={onClose}
            aria-label="Close bulk upload modal"
            className="size-10 grid place-items-center rounded-full hover:bg-blush text-wine disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="admin-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 space-y-5">
          {/* Batch Settings */}
          <div className="rounded-md bg-white p-4 border border-gold/30 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-xl text-wine">1. Batch Defaults</h3>
              <label className="btn btn-outline !min-h-10 !px-4 text-xs cursor-pointer">
                <Images size={16} />
                <span>
                  {rows.length > 0
                    ? `Add Photos (${rows.length}/${MAX_BULK_PHOTOS})`
                    : `Select up to ${MAX_BULK_PHOTOS} Photos`}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  disabled={publishing || rows.length >= MAX_BULK_PHOTOS}
                  onChange={handleSelectPhotos}
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="field min-w-0">
                <span>Category *</span>
                <select
                  className="input !min-h-10 text-sm"
                  value={batch.category}
                  disabled={publishing}
                  onChange={(e) => handleCategoryChange(e.target.value)}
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
                <span>Discount / Selling Price (₹) *</span>
                <input
                  type="number"
                  min="0"
                  disabled={publishing}
                  className="input !min-h-10 text-sm"
                  value={batch.price}
                  onChange={(e) => setBatch({ ...batch, price: e.target.value })}
                  placeholder="e.g. 590"
                />
              </label>

              <label className="field min-w-0">
                <span className="flex items-center justify-between gap-1">
                  <span>Original Price / MRP (₹)</span>
                  {discountPreview.hasDiscount && (
                    <span className="text-[11px] font-semibold text-wine">
                      {discountPreview.percent}% OFF
                    </span>
                  )}
                </span>
                <input
                  type="number"
                  min="0"
                  disabled={publishing}
                  className="input !min-h-10 text-sm"
                  value={batch.originalPrice}
                  onChange={(e) => setBatch({ ...batch, originalPrice: e.target.value })}
                  placeholder="Optional"
                />
              </label>

              <label className="field min-w-0">
                <span>Size(s) (comma-separated)</span>
                <input
                  type="text"
                  disabled={publishing}
                  className="input !min-h-10 text-sm"
                  value={batch.sizesText}
                  onChange={(e) => setBatch({ ...batch, sizesText: e.target.value })}
                  placeholder="Free Size or L, XL, 2XL"
                />
              </label>

              <label className="field min-w-0 sm:col-span-2">
                <span>Fabric Details</span>
                <input
                  type="text"
                  disabled={publishing}
                  className="input !min-h-10 text-sm"
                  value={batch.fabricDetails}
                  onChange={(e) => setBatch({ ...batch, fabricDetails: e.target.value })}
                  placeholder="e.g. 100% Pure Combed Cotton"
                />
              </label>

              <label className="field min-w-0">
                <span>Stock Status</span>
                <select
                  className="input !min-h-10 text-sm"
                  disabled={publishing}
                  value={batch.stockStatus}
                  onChange={(e) => setBatch({ ...batch, stockStatus: e.target.value })}
                >
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </label>

              <label className="field min-w-0">
                <span>Stock Qty per item</span>
                <input
                  type="number"
                  min="0"
                  disabled={publishing}
                  className="input !min-h-10 text-sm"
                  value={batch.stockQty}
                  onChange={(e) => setBatch({ ...batch, stockQty: e.target.value })}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-5 text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={publishing}
                  checked={batch.isNewArrival}
                  onChange={(e) => setBatch({ ...batch, isNewArrival: e.target.checked })}
                  className="size-4 accent-wine"
                />
                <span>Mark all as New Arrivals</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={publishing}
                  checked={batch.isActive}
                  onChange={(e) => setBatch({ ...batch, isActive: e.target.checked })}
                  className="size-4 accent-wine"
                />
                <span>Visible on Storefront</span>
              </label>
              {assigningCodes && (
                <span className="text-wine font-medium">Fetching next unique codes...</span>
              )}
            </div>
          </div>

          {/* Per-Photo Rows */}
          {rows.length === 0 ? (
            <div className="rounded-md border border-dashed border-gold/60 bg-white/70 p-8 text-center space-y-3">
              <UploadSimple size={28} className="mx-auto text-wine" />
              <p className="text-sm text-muted mx-auto">
                Choose up to {MAX_BULK_PHOTOS} photos to review each product row, enter its title, and auto-assign unique category product codes.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xl text-wine">
                  2. Product Rows ({rows.length}/{MAX_BULK_PHOTOS})
                </h3>
                <span className="text-xs text-muted">
                  Published: <strong className="text-wine">{publishedCount}</strong> · Failed:{' '}
                  <strong className="text-wine-dark">{failedCount}</strong>
                </span>
              </div>

              {rows.map((row, idx) => {
                const locked =
                  row.status === 'published' ||
                  row.status === 'converting' ||
                  row.status === 'uploading' ||
                  row.status === 'saving';
                const missingTitle = row.status !== 'published' && row.title.trim().length < 2;

                return (
                  <div
                    key={row.id}
                    className={`rounded-md bg-white p-3.5 border space-y-3 ${
                      row.status === 'published'
                        ? 'border-whatsapp/50 bg-cream/50'
                        : row.status === 'failed'
                        ? 'border-wine bg-blush/20'
                        : 'border-gold/30'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={row.previewUrl}
                        alt={`Upload ${idx + 1}`}
                        className="size-20 shrink-0 rounded-sm object-contain bg-cream border border-gold/25"
                      />

                      <div className="flex-1 min-w-0 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="field min-w-0 sm:col-span-2">
                          <span className="flex items-center justify-between gap-2 text-xs">
                            <span>Product Title * (#{idx + 1})</span>
                            <span className="text-[11px] font-normal text-muted truncate max-w-44">
                              {row.file.name}
                            </span>
                          </span>
                          <input
                            type="text"
                            disabled={locked}
                            className={`input !min-h-10 text-sm ${
                              missingTitle && batchError ? 'border-wine' : ''
                            }`}
                            value={row.title}
                            onChange={(e) => updateRow(row.id, { title: e.target.value })}
                            placeholder="Enter product title (required)"
                          />
                        </label>

                        <label className="field min-w-0">
                          <span className="text-xs">Product Code *</span>
                          <input
                            type="text"
                            disabled={locked}
                            className="input !min-h-10 text-sm font-mono uppercase"
                            value={row.productCode}
                            onChange={(e) =>
                              updateRow(row.id, { productCode: e.target.value.toUpperCase() })
                            }
                            placeholder="Auto-generated"
                          />
                        </label>

                        <label className="field min-w-0">
                          <span className="text-xs">Colours (optional)</span>
                          <input
                            type="text"
                            disabled={locked}
                            className="input !min-h-10 text-sm"
                            value={row.coloursText}
                            onChange={(e) => updateRow(row.id, { coloursText: e.target.value })}
                            placeholder="e.g. Maroon, Gold"
                          />
                        </label>

                        <label className="field min-w-0 sm:col-span-2 lg:col-span-4">
                          <span className="text-xs">Description (optional)</span>
                          <input
                            type="text"
                            disabled={locked}
                            className="input !min-h-10 text-sm"
                            value={row.description}
                            onChange={(e) => updateRow(row.id, { description: e.target.value })}
                            placeholder="Short description..."
                          />
                        </label>
                      </div>

                      {!locked && (
                        <button
                          type="button"
                          onClick={() => removeRow(row.id)}
                          aria-label={`Remove row ${idx + 1}`}
                          className="size-8 shrink-0 grid place-items-center rounded-full text-muted hover:text-wine hover:bg-blush/50"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-gold/20">
                      <span className="text-muted">
                        {batch.price ? formatINR(batch.price) : 'Price not set'}
                        {discountPreview.hasDiscount
                          ? ` (MRP ${formatINR(discountPreview.originalPrice)})`
                          : ''}
                      </span>

                      <div className="flex items-center gap-2">
                        {row.status === 'pending' && (
                          <span className="rounded-full bg-cream px-2.5 py-0.5 text-muted border border-gold/30">
                            Ready
                          </span>
                        )}
                        {(row.status === 'converting' ||
                          row.status === 'uploading' ||
                          row.status === 'saving') && (
                          <span className="rounded-full bg-blush px-2.5 py-0.5 font-medium text-wine">
                            {row.status === 'converting'
                              ? 'Converting WebP...'
                              : row.status === 'uploading'
                              ? 'Uploading photo...'
                              : 'Saving product...'}
                          </span>
                        )}
                        {row.status === 'published' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-whatsapp/10 px-2.5 py-0.5 font-semibold text-whatsapp">
                            <CheckCircle size={14} weight="fill" />
                            Published ({row.productCode})
                          </span>
                        )}
                        {row.status === 'failed' && (
                          <>
                            <span className="inline-flex items-center gap-1 text-wine-dark font-medium">
                              <WarningCircle size={14} weight="fill" />
                              {row.error}
                            </span>
                            {!publishing && (
                              <button
                                type="button"
                                onClick={() => publishSingleRow(row)}
                                className="inline-flex items-center gap-1 rounded-full border border-wine px-2.5 py-0.5 font-medium text-wine hover:bg-blush/50"
                              >
                                <ArrowClockwise size={12} />
                                Retry
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 border-t border-gold/30 bg-cream px-4 py-3 sm:px-6 space-y-2.5">
          {batchError && (
            <div className="rounded-md bg-blush/90 border border-wine/30 p-2.5 text-sm text-wine-dark">
              {batchError}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted">
              {rows.length > 0
                ? `${publishedCount} of ${rows.length} published`
                : 'No photos selected yet'}
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={publishing}
                onClick={onClose}
                className="btn btn-outline !min-h-10 !px-4 text-sm"
              >
                Close
              </button>
              {failedCount > 0 && (
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => runPublishQueue(true)}
                  className="btn btn-outline !min-h-10 !px-4 text-sm"
                >
                  <ArrowClockwise size={16} />
                  <span>Retry Failed ({failedCount})</span>
                </button>
              )}
              <button
                type="button"
                disabled={publishing || pendingCount === 0}
                onClick={() => runPublishQueue(false)}
                className="btn btn-primary !min-h-10 !px-5 text-sm"
              >
                <UploadSimple size={16} />
                <span>
                  {publishing
                    ? 'Publishing...'
                    : `Publish All (${pendingCount})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
