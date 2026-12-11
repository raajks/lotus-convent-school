import React, { useEffect, useState } from 'react';
import { Bell, ImagePlus, Link as LinkIcon, Upload, Trash2, Pin } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { GALLERY_CATEGORIES } from '../../../lib/constants';
import { GalleryPhoto, Notice } from '../../../types';

interface ContentGalleryManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function ContentGalleryManager({ onToast }: ContentGalleryManagerProps) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [activeSub, setActiveSub] = useState<'gallery' | 'notices'>('gallery');

  // Notice form
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    category: 'General',
    targetAudience: 'All',
    eventDate: '',
    isPinned: false,
  });

  // Gallery upload / URL state
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState<string>(GALLERY_CATEGORIES[0]);
  const [photoDesc, setPhotoDesc] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    try {
      const [nRes, gRes] = await Promise.all([
        apiRequest<{ notices: Notice[] }>('/admin/notices'),
        apiRequest<{ photos: GalleryPhoto[] }>('/admin/gallery'),
      ]);
      setNotices(nRes.notices);
      setPhotos(gRes.photos);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load content');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/notices', {
        method: 'POST',
        body: JSON.stringify(noticeForm),
      });
      onToast('success', 'Notice published to School Website & ERP.');
      setNoticeForm({
        title: '',
        content: '',
        category: 'General',
        targetAudience: 'All',
        eventDate: '',
        isPinned: false,
      });
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to publish notice');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    try {
      await apiRequest(`/admin/notices/${id}`, { method: 'DELETE' });
      onToast('success', 'Notice deleted.');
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

  const handleDeletePhoto = async (id: string) => {
    try {
      await apiRequest(`/admin/gallery/${id}`, { method: 'DELETE' });
      onToast('success', 'Photo removed from gallery.');
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete photo');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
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
            <span>Campus Photo Gallery Manager ({photos.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSub('notices')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${
              activeSub === 'notices'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Notice Board & Events ({notices.length})</span>
          </button>
        </div>
        <span className="text-xs text-slate-500">
          Changes update the public Lotus Convent School homepage live.
        </span>
      </div>

      {activeSub === 'gallery' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Upload / URL Form */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
            <h3 className="text-base font-extrabold text-[#1E3A8A] mb-1">Add Campus / Event Photo</h3>
            <p className="text-xs text-slate-500 mb-4">
              Upload real photos from your device or paste a Google Maps / web image URL.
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
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Image URL (Google Maps / CDN) *
                  </label>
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
                  placeholder="Brief description shown under the photo..."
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

          {/* Existing Gallery Grid */}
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
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(p._id)}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 shadow"
                    title="Delete photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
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
        /* Notice Board CMS */
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
            <h3 className="text-base font-extrabold text-[#1E3A8A] mb-4">Publish Notice / Event</h3>
            <form onSubmit={handlePublishNotice} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Notice Title *</label>
                <input
                  type="text"
                  required
                  value={noticeForm.title}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                  placeholder="e.g., Republic Day Celebration Schedule"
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
                    <option value="Exam">Exam</option>
                    <option value="Holiday">Holiday</option>
                    <option value="Event">Event</option>
                    <option value="Circular">Circular</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Audience</label>
                  <select
                    value={noticeForm.targetAudience}
                    onChange={(e) => setNoticeForm({ ...noticeForm, targetAudience: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="All">All (Public + Portals)</option>
                    <option value="Students">Students</option>
                    <option value="Parents">Parents</option>
                    <option value="Teachers">Teachers Only</option>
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
                <label className="block text-xs font-bold text-slate-600 mb-1">Notice Details *</label>
                <textarea
                  rows={4}
                  required
                  value={noticeForm.content}
                  onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                  placeholder="Write full circular message..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={noticeForm.isPinned}
                  onChange={(e) => setNoticeForm({ ...noticeForm, isPinned: e.target.checked })}
                  className="w-4 h-4 accent-[#1E3A8A]"
                />
                <span>Pin this notice to top of Website & Portals</span>
              </label>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm"
              >
                {saving ? 'Publishing...' : 'Publish Notice'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {notices.map((n) => (
              <div
                key={n._id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                      {n.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] text-[11px] font-bold">
                      {n.targetAudience}
                    </span>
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
                <button
                  type="button"
                  onClick={() => handleDeleteNotice(n._id)}
                  className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
