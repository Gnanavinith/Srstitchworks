import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, PencilSimple, Trash, X, UploadSimple } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api.js';
import { convertImageToWebp } from '../../lib/imageConvert.js';
import { formatINR } from '../../config/business.js';
import { SEO } from '../../components/SEO.jsx';

export function AdminCatalogPage() {
  const [tab, setTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Category modal state
  const [catModal, setCatModal] = useState(false);
  const [catEditId, setCatEditId] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    image: '',
    displayOrder: 0,
    isActive: true,
  });

  // Service modal state
  const [svcModal, setSvcModal] = useState(false);
  const [svcEditId, setSvcEditId] = useState(null);
  const [svcForm, setSvcForm] = useState({
    name: '',
    description: '',
    basePrice: 0,
    priceNote: '',
    estimatedDays: '5–7 days',
    image: '',
    sampleStylesText: '',
    displayOrder: 0,
    isActive: true,
  });

  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [modalError, setModalError] = useState('');

  async function uploadSingleToCloudinary(file, folder, onSuccess) {
    if (!file) return;
    setUploadingImage(true);
    setModalError('');
    try {
      const webpFile = await convertImageToWebp(file);
      const fd = new FormData();
      fd.append('images', webpFile);
      const res = await apiRequest(`/products/upload?folder=${folder}`, {
        method: 'POST',
        body: fd,
        auth: true,
        isFormData: true,
      });
      const url = res.images?.[0]?.url;
      if (url) onSuccess(url);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setUploadingImage(false);
    }
  }

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [cRes, sRes] = await Promise.all([
        apiRequest('/categories/admin', { auth: true }),
        apiRequest('/services/admin', { auth: true }),
      ]);
      setCategories(cRes.categories || []);
      setServices(sRes.services || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function openCategoryModal(cat = null) {
    setModalError('');
    if (cat) {
      setCatEditId(cat._id);
      setCatForm({
        name: cat.name,
        description: cat.description || '',
        image: cat.image || '',
        displayOrder: cat.displayOrder ?? 0,
        isActive: cat.isActive !== false,
      });
    } else {
      setCatEditId(null);
      setCatForm({ name: '', description: '', image: '', displayOrder: categories.length + 1, isActive: true });
    }
    setCatModal(true);
  }

  async function saveCategory(e) {
    e.preventDefault();
    setSaving(true);
    setModalError('');
    try {
      if (catEditId) {
        await apiRequest(`/categories/${catEditId}`, { method: 'PUT', body: catForm, auth: true });
      } else {
        await apiRequest('/categories', { method: 'POST', body: catForm, auth: true });
      }
      setCatModal(false);
      await loadAll();
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(cat) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setError('');
    try {
      await apiRequest(`/categories/${cat._id}`, { method: 'DELETE', auth: true });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  function openServiceModal(svc = null) {
    setModalError('');
    if (svc) {
      setSvcEditId(svc._id);
      setSvcForm({
        name: svc.name,
        description: svc.description || '',
        basePrice: svc.basePrice ?? 0,
        priceNote: svc.priceNote || '',
        estimatedDays: svc.estimatedDays || '5–7 days',
        image: svc.image || '',
        sampleStylesText: (svc.sampleStyles || []).join(', '),
        displayOrder: svc.displayOrder ?? 0,
        isActive: svc.isActive !== false,
      });
    } else {
      setSvcEditId(null);
      setSvcForm({
        name: '',
        description: '',
        basePrice: 500,
        priceNote: '',
        estimatedDays: '5–7 days',
        image: '',
        sampleStylesText: '',
        displayOrder: services.length + 1,
        isActive: true,
      });
    }
    setSvcModal(true);
  }

  async function saveService(e) {
    e.preventDefault();
    setSaving(true);
    setModalError('');
    const payload = {
      name: svcForm.name.trim(),
      description: svcForm.description.trim(),
      basePrice: Number(svcForm.basePrice || 0),
      priceNote: svcForm.priceNote.trim(),
      estimatedDays: svcForm.estimatedDays.trim(),
      image: svcForm.image.trim(),
      sampleStyles: svcForm.sampleStylesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      displayOrder: Number(svcForm.displayOrder || 0),
      isActive: Boolean(svcForm.isActive),
    };
    try {
      if (svcEditId) {
        await apiRequest(`/services/${svcEditId}`, { method: 'PUT', body: payload, auth: true });
      } else {
        await apiRequest('/services', { method: 'POST', body: payload, auth: true });
      }
      setSvcModal(false);
      await loadAll();
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteService(svc) {
    if (!window.confirm(`Delete tailoring service "${svc.name}"?`)) return;
    setError('');
    try {
      await apiRequest(`/services/${svc._id}`, { method: 'DELETE', auth: true });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <SEO title="Categories & Tailoring Services" noIndex />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-wine">Categories &amp; Tailoring Services</h1>
          <p className="text-sm text-muted mt-1">
            Manage shop categories and custom tailoring options displayed on the website.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (tab === 'categories' ? openCategoryModal() : openServiceModal())}
          className="btn btn-primary !min-h-11 !px-5 text-sm"
        >
          <Plus size={18} />
          <span>{tab === 'categories' ? 'Add Category' : 'Add Tailoring Service'}</span>
        </button>
      </div>

      <div className="chip-row" role="tablist">
        <button
          type="button"
          role="tab"
          aria-pressed={tab === 'categories'}
          onClick={() => setTab('categories')}
          className="chip text-sm font-medium"
        >
          Categories ({categories.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-pressed={tab === 'services'}
          onClick={() => setTab('services')}
          className="chip text-sm font-medium"
        >
          Tailoring Services ({services.length})
        </button>
      </div>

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
      ) : tab === 'categories' ? (
        <div className="grid gap-4">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="rounded-md bg-white p-4 border border-gold/30 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-ink">{cat.name}</span>
                  <span className="tag text-xs py-0.5 px-2.5">{cat.productCount || 0} products</span>
                  {!cat.isActive && (
                    <span className="rounded-full bg-muted/20 px-2 py-0.5 text-xs text-muted">Hidden</span>
                  )}
                </div>
                <p className="text-sm text-muted mt-1">{cat.description || 'No description'}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openCategoryModal(cat)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-wine/30 px-3.5 py-2 text-xs font-medium text-wine hover:bg-blush/50"
                >
                  <PencilSimple size={15} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteCategory(cat)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-wine/30 px-3.5 py-2 text-xs font-medium text-wine-dark hover:bg-blush"
                >
                  <Trash size={15} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4">
          {services.map((svc) => (
            <div
              key={svc._id}
              className="rounded-md bg-white p-4 border border-gold/30 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-ink">{svc.name}</span>
                  <span className="font-semibold text-wine text-sm">Base {formatINR(svc.basePrice)}</span>
                  <span className="tag text-xs py-0.5 px-2.5">{svc.estimatedDays}</span>
                  {!svc.isActive && (
                    <span className="rounded-full bg-muted/20 px-2 py-0.5 text-xs text-muted">Hidden</span>
                  )}
                </div>
                <p className="text-sm text-muted mt-1">{svc.description}</p>
                {svc.priceNote && <p className="text-xs text-gold-ink mt-1">{svc.priceNote}</p>}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openServiceModal(svc)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-wine/30 px-3.5 py-2 text-xs font-medium text-wine hover:bg-blush/50"
                >
                  <PencilSimple size={15} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteService(svc)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-wine/30 px-3.5 py-2 text-xs font-medium text-wine-dark hover:bg-blush"
                >
                  <Trash size={15} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Category Modal */}
      {catModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-ink/55 flex items-end sm:items-center justify-center sm:p-4"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCatModal(false);
            }}
          >
            <div className="admin-scroll w-full max-w-lg max-h-[90svh] overflow-y-auto overscroll-contain rounded-t-xl sm:rounded-md bg-cream p-5 sm:p-6 border border-gold/40 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-gold/30">
              <h2 className="font-display text-2xl text-wine">
                {catEditId ? 'Edit Category' : 'Add Category'}
              </h2>
              <button type="button" onClick={() => setCatModal(false)} className="size-9 grid place-items-center text-wine">
                <X size={20} />
              </button>
            </div>
            {modalError && <p className="mt-3 text-sm text-wine-dark bg-blush p-3 rounded">{modalError}</p>}
            <form onSubmit={saveCategory} className="mt-4 space-y-4">
              <label className="field">
                <span>Category Name *</span>
                <input
                  type="text"
                  required
                  className="input"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Description</span>
                <textarea
                  rows={3}
                  className="input"
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <label className="field">
                  <span>Image URL (or upload to Cloudinary)</span>
                  <input
                    type="text"
                    className="input"
                    value={catForm.image}
                    onChange={(e) => setCatForm({ ...catForm, image: e.target.value })}
                  />
                </label>
                <div className="flex gap-2 items-end">
                  <label className="btn btn-outline !min-h-12 !px-4 text-xs cursor-pointer flex-1">
                    <UploadSimple size={15} />
                    <span>{uploadingImage ? 'Uploading...' : 'Cloudinary Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={(e) =>
                        uploadSingleToCloudinary(e.target.files?.[0], 'categories', (url) =>
                          setCatForm((prev) => ({ ...prev, image: url }))
                        )
                      }
                    />
                  </label>
                  <label className="field w-24">
                    <span>Order</span>
                    <input
                      type="number"
                      className="input"
                      value={catForm.displayOrder}
                      onChange={(e) => setCatForm({ ...catForm, displayOrder: Number(e.target.value) })}
                    />
                  </label>
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={catForm.isActive}
                  onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                  className="size-4 accent-wine"
                />
                <span>Active on storefront</span>
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setCatModal(false)} className="btn btn-outline !min-h-10 !px-5 text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary !min-h-10 !px-5 text-sm">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
            </div>
          </div>,
          document.body
        )}

      {/* Service Modal */}
      {svcModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-ink/55 flex items-end sm:items-center justify-center sm:p-4"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSvcModal(false);
            }}
          >
            <div className="admin-scroll w-full max-w-lg max-h-[90svh] overflow-y-auto overscroll-contain rounded-t-xl sm:rounded-md bg-cream p-5 sm:p-6 border border-gold/40 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-gold/30">
              <h2 className="font-display text-2xl text-wine">
                {svcEditId ? 'Edit Tailoring Service' : 'Add Tailoring Service'}
              </h2>
              <button type="button" onClick={() => setSvcModal(false)} className="size-9 grid place-items-center text-wine">
                <X size={20} />
              </button>
            </div>
            {modalError && <p className="mt-3 text-sm text-wine-dark bg-blush p-3 rounded">{modalError}</p>}
            <form onSubmit={saveService} className="mt-4 space-y-4">
              <label className="field">
                <span>Service Name *</span>
                <input
                  type="text"
                  required
                  className="input"
                  value={svcForm.name}
                  onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="field">
                  <span>Base Price (INR) *</span>
                  <input
                    type="number"
                    min="0"
                    required
                    className="input"
                    value={svcForm.basePrice}
                    onChange={(e) => setSvcForm({ ...svcForm, basePrice: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Turnaround Time</span>
                  <input
                    type="text"
                    className="input"
                    value={svcForm.estimatedDays}
                    onChange={(e) => setSvcForm({ ...svcForm, estimatedDays: e.target.value })}
                    placeholder="5–7 days"
                  />
                </label>
              </div>
              <label className="field">
                <span>Price Note</span>
                <input
                  type="text"
                  className="input"
                  value={svcForm.priceNote}
                  onChange={(e) => setSvcForm({ ...svcForm, priceNote: e.target.value })}
                  placeholder="Starting from ₹650"
                />
              </label>
              <label className="field">
                <span>Description</span>
                <textarea
                  rows={3}
                  className="input"
                  value={svcForm.description}
                  onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Sample Styles (comma-separated)</span>
                <input
                  type="text"
                  className="input"
                  value={svcForm.sampleStylesText}
                  onChange={(e) => setSvcForm({ ...svcForm, sampleStylesText: e.target.value })}
                  placeholder="Straight Cut, Anarkali, Boat Neck"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                <label className="field">
                  <span>Service Image URL</span>
                  <input
                    type="text"
                    className="input"
                    value={svcForm.image}
                    onChange={(e) => setSvcForm({ ...svcForm, image: e.target.value })}
                  />
                </label>
                <label className="btn btn-outline !min-h-12 !px-4 text-xs cursor-pointer">
                  <UploadSimple size={15} />
                  <span>{uploadingImage ? 'Uploading...' : 'Cloudinary Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    disabled={uploadingImage}
                    onChange={(e) =>
                      uploadSingleToCloudinary(e.target.files?.[0], 'services', (url) =>
                        setSvcForm((prev) => ({ ...prev, image: url }))
                      )
                    }
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={svcForm.isActive}
                  onChange={(e) => setSvcForm({ ...svcForm, isActive: e.target.checked })}
                  className="size-4 accent-wine"
                />
                <span>Active on Tailoring page</span>
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setSvcModal(false)} className="btn btn-outline !min-h-10 !px-5 text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary !min-h-10 !px-5 text-sm">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
