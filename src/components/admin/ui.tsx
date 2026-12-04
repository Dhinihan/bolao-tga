'use client';

import { Check, Copy } from 'lucide-react';
import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from 'react';

type Variant = 'primary' | 'gold' | 'ghost' | 'danger' | 'success';

const VARIANT_CLASS: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-[#8b3dff] to-[#d64bff] text-white shadow-[0_6px_18px_rgba(214,75,255,0.35)] hover:brightness-110',
  gold: 'bg-gradient-to-r from-[#ffcd5c] to-[#ffb52e] text-[#1a0d33] shadow-[0_6px_18px_rgba(255,181,46,0.35)] hover:brightness-105',
  ghost: 'bg-white/6 text-[#e9dcff] border border-white/12 hover:bg-white/12',
  danger: 'bg-[#ff2e6e]/15 text-[#ff9bb8] border border-[#ff2e6e]/45 hover:bg-[#ff2e6e]/25',
  success: 'bg-[#5ee6a8]/15 text-[#a7f3d0] border border-[#5ee6a8]/45 hover:bg-[#5ee6a8]/25',
};

export function Button({
  variant = 'ghost',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: 'sm' | 'md';
  children: ReactNode;
}) {
  const sizeClass = size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3.5 py-2 text-[13px]';
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-bold transition disabled:opacity-45 disabled:cursor-not-allowed ${sizeClass} ${VARIANT_CLASS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={`rounded-2xl border border-[#c9a8ff]/15 bg-[#1a0d33]/70 backdrop-blur-sm shadow-[0_10px_30px_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
      <span>
        <span className="block text-[14px] font-bold text-white">{label}</span>
        {hint && <span className="block text-[12px] text-white/55">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-[#5ee6a8]' : 'bg-white/15'
        } disabled:opacity-50`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </button>
    </label>
  );
}

export function absoluteUrl(path: string): string {
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export function CopyButton({
  text,
  label,
  size = 'md',
  variant = 'ghost',
}: {
  text: string;
  label: string;
  size?: 'sm' | 'md';
  variant?: Variant;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
  };

  return (
    <Button size={size} variant={copied ? 'success' : variant} onClick={copy}>
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copiado!' : label}
    </Button>
  );
}

/** Botão de ação destrutiva com confirmação em 2 cliques (desarma sozinho após 4 s). */
export function ConfirmButton({
  onConfirm,
  label,
  confirmLabel,
  disabled,
  size = 'md',
  icon,
}: {
  onConfirm: () => void;
  label: string;
  confirmLabel: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  icon?: ReactNode;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(t);
  }, [armed]);

  return (
    <Button
      size={size}
      variant="danger"
      disabled={disabled}
      className={armed ? '!bg-[#ff2e6e] !text-white animate-pulse' : ''}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {icon}
      {armed ? confirmLabel : label}
    </Button>
  );
}
