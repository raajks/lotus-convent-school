import React, { useRef, useState } from 'react';
import { Camera, Trash2, UserCircle } from 'lucide-react';
import { fileToCompressedDataUrl } from '../../lib/imageUtils';

interface ProfileAvatarProps {
  name: string;
  photo?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProfileAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px] rounded-full',
  sm: 'w-9 h-9 text-xs rounded-xl',
  md: 'w-12 h-12 text-base rounded-xl',
  lg: 'w-16 h-16 sm:w-20 sm:h-20 text-2xl sm:text-3xl rounded-2xl',
  xl: 'w-24 h-24 text-3xl rounded-3xl',
};

export function ProfileAvatar({
  name,
  photo,
  size = 'md',
  className = '',
}: ProfileAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = (name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const sizeClass = SIZE_CLASSES[size];

  if (photo && !imgFailed) {
    return (
      <img
        src={photo}
        alt={name || 'Profile'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} object-cover border-2 border-amber-300/70 bg-white shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} bg-amber-400 text-[#0F2152] flex items-center justify-center font-extrabold shadow-sm shrink-0 ${className}`}
    >
      {initials || <UserCircle className="w-5 h-5" />}
    </div>
  );
}

export function ProfilePhotoField({
  label = 'Profile Picture (Optional)',
  name,
  photo,
  onChange,
  onError,
}: {
  label?: string;
  name: string;
  photo: string;
  onChange: (nextPhoto: string) => void;
  onError?: (msg: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      onChange(dataUrl);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Failed to process image');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sm:col-span-2 flex flex-wrap items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
      <ProfileAvatar name={name || 'User'} photo={photo} size="md" />
      <div className="flex-1 min-w-[180px]">
        <div className="text-xs font-bold text-slate-700">{label}</div>
        <div className="text-[11px] text-slate-500">JPG, PNG or WEBP — auto-compressed</div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        className="hidden"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#0F2152]"
        >
          <Camera className="w-3.5 h-3.5 text-[#F59E0B]" />
          <span>{busy ? 'Processing...' : photo ? 'Change Photo' : 'Upload Photo'}</span>
        </button>
        {photo && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove</span>
          </button>
        )}
      </div>
    </div>
  );
}
