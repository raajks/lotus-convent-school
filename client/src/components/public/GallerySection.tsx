import { useState } from 'react';
import { Camera, Maximize2 } from 'lucide-react';
import { GalleryPhoto } from '../../types';
import { GALLERY_CATEGORIES } from '../../lib/constants';
import { Modal } from '../common/Modal';
import { Reveal, directionalPattern } from '../common/MotionPrimitives';

export function GallerySection({ photos }: { photos: GalleryPhoto[] }) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);

  const categories = ['All', ...GALLERY_CATEGORIES];
  const filtered =
    activeCategory === 'All'
      ? photos
      : photos.filter((p) => p.category === activeCategory);

  return (
    <section id="gallery" className="py-16 lg:py-20 bg-[#F8FAFC] border-t border-slate-200 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal direction="top" className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#E11D48]">
              <Camera className="w-4 h-4" />
              Campus Showcase
            </span>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-extrabold text-[#1E3A8A]">
              Life at Lotus Convent School
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-xl">
              Explore our Bambawar campus building, smart classrooms, labs, cultural celebrations, and sports ground.
            </p>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeCategory === cat
                    ? 'bg-[#1E3A8A] text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-[#1E3A8A]/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </Reveal>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            No photos found in this category yet. Admins can upload new photos from the ERP Portal.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((photo, idx) => (
              <Reveal
                key={photo._id}
                direction={directionalPattern(idx, ['left', 'bottom', 'right'])}
                delay={(idx % 3) * 0.08}
                hoverLift
                className="group cursor-pointer rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm hover:shadow-xl transition-shadow flex flex-col"
              >
                <div onClick={() => setSelectedPhoto(photo)} className="flex flex-col flex-1">
                  <div className="relative h-56 overflow-hidden bg-slate-100">
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4">
                      <span className="text-xs font-bold text-white inline-flex items-center gap-1">
                        <Maximize2 className="w-3.5 h-3.5" /> Preview Photo
                      </span>
                    </div>
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#1E3A8A] text-[11px] font-bold shadow-sm">
                      {photo.category}
                    </span>
                  </div>
                  <div className="p-4 flex-1">
                    <h3 className="font-bold text-slate-900 group-hover:text-[#1E3A8A] transition-colors">
                      {photo.title}
                    </h3>
                    {photo.description && (
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{photo.description}</p>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedPhoto)}
        title={selectedPhoto?.title || 'Campus Photo'}
        onClose={() => setSelectedPhoto(null)}
        maxWidth="max-w-3xl"
      >
        {selectedPhoto && (
          <div className="space-y-4">
            <img
              src={selectedPhoto.imageUrl}
              alt={selectedPhoto.title}
              className="w-full max-h-[65vh] object-contain rounded-xl bg-slate-100"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1E3A8A] text-xs font-bold">
                {selectedPhoto.category}
              </span>
              {selectedPhoto.description && (
                <p className="text-sm text-slate-600 w-full mt-1">{selectedPhoto.description}</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
