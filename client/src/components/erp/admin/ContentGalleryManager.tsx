import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  ImagePlus,
  Link as LinkIcon,
  Megaphone,
  Pencil,
  Pin,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { GALLERY_CATEGORIES } from '../../../lib/constants';
import { GalleryPhoto, Notice } from '../../../types';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';
import { Modal } from '../../common/Modal';

interface ContentGalleryManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function ContentGalleryManager({ onToast }: ContentGalleryManagerProps) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSub, setActiveSub] = useState<'notices' | 'gallery'>('notices');
  const [audienceFilter, setAudienceFilter] = useState<'ALL' | 'All' | 'Teachers' | 'Students' | 'Parents'>('ALL');

  // Notice / Broadcast form (used for Create & Edit)
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    category: 'General',
    targetAudience: 'All',
    priority: 'Normal',
    isBroadcast: true,
    eventDate: '',
    isPinned: false,
  });

  // Gallery upload / URL / Edit state
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState<string>(GALLERY_CATEGORIES[0]);
  const [photoDesc, setPhotoDesc] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [editingPhoto, setEditingPhoto] = useState<GalleryPhoto | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [nRes, gRes] = await Promise.all([
        apiRequest<{ notices: Notice[] }>('/admin/notices'),
        apiRequest<{ photos: GalleryPhoto[] }>('/admin/gallery'),
      ]);
      setNotices(nRes.notices);
      setPhotos(gRes.photos);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resetNoticeForm = () => {
    setEditingNoticeId(null);
    setNoticeForm({
      title: '',
      content: '',
      category: 'General',
      targetAudience: 'All',
      priority: 'Normal',
      isBroadcast: true,
      eventDate: '',
      isPinned: false,
    });
  };

  const startEditNotice = (n: Notice) => {
    setEditingNoticeId(n._id);
    setNoticeForm({
      title: n.title,
      content: n.content,
      category: n.category,
      targetAudience: n.targetAudience,
      priority: n.priority || 'Normal',
      isBroadcast: Boolean(n.isBroadcast),
      eventDate: n.eventDate || '',
      isPinned: n.isPinned,
    });
  };

  const handlePublishOrUpdateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingNoticeId) {
        const res = await apiRequest<{ message: string }>(`/admin/notices/${editingNoticeId}`, {
          method: 'PUT',
          body: JSON.stringify(noticeForm),
        });
        onToast('success', res.message);
      } else {
        const res = await apiRequest<{ message: string }>('/admin/notices', {
          method: 'POST',
          body: JSON.stringify(noticeForm),
        });
        onToast('success', res.message);
      }
      resetNoticeForm();
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save notice');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (id: string) => {
    try {
      const res = await apiRequest<{ message: string }>(`/admin/notices/${id}/pin`, {
        method: 'PATCH',
      });
      onToast('success', res.message);
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update pin');
    }
  };

  const handleDeleteNotice = async (id: string) => {
    if (!window.confirm('Delete this notice / broadcast?')) return;
    try {
      await apiRequest(`/admin/notices/${id}`, { method: 'DELETE' });
      onToast('success', 'Notice deleted.');
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (uploadMode === 'file') {
        if (!imageFile) {
          onToast('error', 'Please choose an image file from your device.');
          setSaving(false);
          return;
        }
        const fd = new FormData();
        fd.append('title', photoTitle);
        fd.append('category', photoCategory);
        fd.append('description', photoDesc);
        fd.append('image', imageFile);

        await apiRequest('/admin/gallery/upload', {
          method: 'POST',
          body: fd,
        });
      } else {
        await apiRequest('/admin/gallery', {
          method: 'POST',
          body: JSON.stringify({
            title: photoTitle,
            category: photoCategory,
            imageUrl,
            description: photoDesc,
          }),
        });
      }
      onToast('success', 'Campus photo added to public gallery!');
      setPhotoTitle('');
      setPhotoDesc('');
      setImageUrl('');
      setImageFile(null);
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to upload photo');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePhotoEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhoto) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>(`/admin/gallery/${editingPhoto._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editingPhoto.title,
          category: editingPhoto.category,
          description: editingPhoto.description || '',
          imageUrl: editingPhoto.imageUrl,
        }),
      });
      onToast('success', res.message);
      setEditingPhoto(null);
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update photo');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePhoto = async (id: string) => {
    if (!window.confirm('Delete this campus gallery photo?')) return;
    try {
      await apiRequest(`/admin/gallery/${id}`, { method: 'DELETE' });
      onToast('success', 'Photo removed from gallery.');
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete photo');
    }
  };

  const filteredNotices = useMemo(() => {
    if (audienceFilter === 'ALL') return notices;
    return notices.filter((n) => n.targetAudience === audienceFilter);
  }, [audienceFilter, notices]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveSub('notices')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${
              activeSub === 'notices'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Megaphone className="w-4 h-4 text-[#F59E0B]" />
            <span>Broadcasts &amp; Notices ({notices.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSub('gallery')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${
              activeSub === 'gallery'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ImagePlus className="w-4 h-4" />
            <span>Campus Photo Gallery ({photos.length})</span>
          </button>
        </div>
        <span className="text-xs text-slate-500">
          Live Broadcasts &amp; Faculty Messages appear immediately on top ERP notification bells.
        </span>
      </div>

      {loading ? (
        <ErpCardGridSkeleton cards={4} cols={2} />
      ) : activeSub === 'gallery' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
            <h3 className="text-base font-extrabold text-[#1E3A8A] mb-1">Add Campus / Event Photo</h3>
            <p className="text-xs text-slate-500 mb-4">
              Upload real photos from your device or paste a web image URL.
            </p>

            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                type="button"
                onClick={() => setUploadMode('file')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border ${
                  uploadMode === 'file'
                    ? 'bg-blue-50 border-[#1E3A8A] text-[#1E3A8A]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Upload File
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('url')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border ${
                  uploadMode === 'url'
                    ? 'bg-blue-50 border-[#1E3A8A] text-[#1E3A8A]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" /> Paste Image URL
              </button>
            </div>

            <form onSubmit={handleAddPhoto} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Photo Title *</label>
                <input
                  type="text"
                  required
                  value={photoTitle}
                  onChange={(e) => setPhotoTitle(e.target.value)}
                  placeholder="e.g., Main Gate & Campus Lawn"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Gallery Category *</label>
                <select
                  value={photoCategory}
                  onChange={(e) => setPhotoCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {uploadMode === 'file' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Select Image File (JPG, PNG, WEBP — Max 5MB) *
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-[#1E3A8A]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Image URL *</label>
                  <input
                    type="url"
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Caption / Description</label>
                <textarea
                  rows={2}
                  value={photoDesc}
                  onChange={(e) => setPhotoDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm"
              >
                {saving ? 'Uploading...' : 'Publish Photo to Website'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4 h-fit">
            {photos.map((p) => (
              <div
                key={p._id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
              >
                <div className="relative h-40 bg-slate-100">
                  <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[#1E3A8A] text-[10px] font-bold">
                    {p.category}
                  </span>
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingPhoto({ ...p })}
                      className="p-1.5 rounded-lg bg-white/95 text-[#1E3A8A] hover:bg-blue-50 shadow"
                      title="Edit photo"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(p._id)}
                      className="p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 shadow"
                      title="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="p-3.5">
                  <h4 className="font-bold text-sm text-slate-900">{p.title}</h4>
                  {p.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Broadcast & Notices CRUD */
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#F59E0B]" />
                <span>{editingNoticeId ? 'Edit Broadcast / Notice' : 'Send Broadcast or Notice'}</span>
              </h3>
              {editingNoticeId && (
                <button
                  type="button"
                  onClick={resetNoticeForm}
                  className="text-xs font-bold text-rose-600 hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handlePublishOrUpdateNotice} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Audience *</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { val: 'All', label: 'Broadcast All (Public+ERP)' },
                    { val: 'Teachers', label: 'Only Teachers (Faculty)' },
                    { val: 'Parents', label: 'Parents Only' },
                    { val: 'Students', label: 'Students Only' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setNoticeForm({ ...noticeForm, targetAudience: opt.val })}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold text-left transition-colors ${
                        noticeForm.targetAudience === opt.val
                          ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Notice / Message Title *</label>
                <input
                  type="text"
                  required
                  value={noticeForm.title}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                  placeholder="e.g., Faculty Meeting / PTM Alert"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                  <select
                    value={noticeForm.category}
                    onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="General">General</option>
                    <option value="Circular">Circular</option>
                    <option value="Exam">Exam</option>
                    <option value="Holiday">Holiday</option>
                    <option value="Event">Event</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Priority</label>
                  <select
                    value={noticeForm.priority}
                    onChange={(e) => setNoticeForm({ ...noticeForm, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Important">Important</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Event / Circular Date</label>
                <input
                  type="date"
                  value={noticeForm.eventDate}
                  onChange={(e) => setNoticeForm({ ...noticeForm, eventDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Message Details *</label>
                <textarea
                  rows={4}
                  required
                  value={noticeForm.content}
                  onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                  placeholder="Write full broadcast message or faculty instruction..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticeForm.isPinned}
                    onChange={(e) => setNoticeForm({ ...noticeForm, isPinned: e.target.checked })}
                    className="w-4 h-4 accent-[#1E3A8A]"
                  />
                  <span>Pin to top of Notice Board &amp; Notification Bell</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticeForm.isBroadcast}
                    onChange={(e) => setNoticeForm({ ...noticeForm, isBroadcast: e.target.checked })}
                    className="w-4 h-4 accent-[#1E3A8A]"
                  />
                  <span>Mark as Real-Time Broadcast Alert</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm"
              >
                {saving ? 'Saving...' : editingNoticeId ? 'Update Notice' : 'Publish Live Message'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm flex flex-wrap gap-2">
              {[
                { key: 'ALL', label: `All (${notices.length})` },
                { key: 'All', label: 'Broadcast All' },
                { key: 'Teachers', label: 'Faculty Only' },
                { key: 'Parents', label: 'Parents' },
                { key: 'Students', label: 'Students' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setAudienceFilter(f.key as typeof audienceFilter)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    audienceFilter === f.key
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredNotices.map((n) => (
              <div
                key={n._id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                      {n.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        n.targetAudience === 'Teachers'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-blue-50 text-[#1E3A8A]'
                      }`}
                    >
                      {n.targetAudience === 'Teachers' ? 'Faculty Only' : n.targetAudience}
                    </span>
                    {n.priority && n.priority !== 'Normal' && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#E11D48] text-[10px] font-extrabold">
                        {n.priority}
                      </span>
                    )}
                    {n.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E11D48]">
                        <Pin className="w-3 h-3" /> Pinned
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-slate-900">{n.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">{n.content}</p>
                  <div className="text-[11px] text-slate-400 mt-2">
                    Date: {n.eventDate || new Date(n.createdAt).toLocaleDateString('en-IN')} • By {n.createdBy}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTogglePin(n._id)}
                    className={`p-2 rounded-lg ${
                      n.isPinned
                        ? 'bg-amber-50 text-amber-700'
                        : 'text-slate-400 hover:bg-amber-50 hover:text-amber-700'
                    }`}
                    title={n.isPinned ? 'Unpin Notice' : 'Pin Notice'}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditNotice(n)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#1E3A8A]"
                    title="Edit Notice"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNotice(n._id)}
                    className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete Notice"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Gallery Photo Modal */}
      <Modal
        open={Boolean(editingPhoto)}
        title="Edit Campus Gallery Photo"
        onClose={() => setEditingPhoto(null)}
        maxWidth="max-w-lg"
      >
        {editingPhoto && (
          <form onSubmit={handleSavePhotoEdit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Photo Title *</label>
              <input
                type="text"
                required
                value={editingPhoto.title}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Category *</label>
              <select
                value={editingPhoto.category}
                onChange={(e) =>
                  setEditingPhoto({
                    ...editingPhoto,
                    category: e.target.value as GalleryPhoto['category'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Description</label>
              <textarea
                rows={2}
                value={editingPhoto.description || ''}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold"
              >
                {saving ? 'Saving...' : 'Update Photo'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
