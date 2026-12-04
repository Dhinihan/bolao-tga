'use client';

import { useEffect, useState } from 'react';

interface RunnerAvatarProps {
  name: string;
  avatarUrl: string | null;
  color: string;
  showPhoto?: boolean;
  sizeClass?: string;
  className?: string;
}

export function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9À-ÿ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function RunnerAvatar({
  name,
  avatarUrl,
  color,
  showPhoto = true,
  sizeClass = 'w-7 h-7',
  className = '',
}: RunnerAvatarProps) {
  const [imgError, setImgError] = useState(false);

  // Nova URL (foto trocada no /admin) merece uma nova tentativa de carregar.
  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (showPhoto && avatarUrl && !imgError) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover select-none ${className}`}
        draggable={false}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-extrabold text-[#120822] select-none ${className}`}
      style={{ background: `linear-gradient(135deg, ${color}, #ffffff)` }}
      aria-label={name}
    >
      <span className="text-[0.65em] leading-none tracking-tight">{getInitials(name)}</span>
    </div>
  );
}
