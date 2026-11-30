'use client';
// src/components/guards/DeviceGuard.tsx
// Checks viewport >= 1024px and WebGL2 availability.
// Shows a clean desktop-first fallback with a copy-link button when unsupported.

import React, { useEffect, useState } from 'react';
import { Monitor, AlertTriangle, Copy, Check } from 'lucide-react';
import { t } from '@/lib/i18n';

interface DeviceGuardProps {
  children: React.ReactNode;
  requireWebGL2?: boolean;
}

export function DeviceGuard({ children, requireWebGL2 = false }: DeviceGuardProps) {
  const [status, setStatus] = useState<'checking' | 'ok' | 'too_small' | 'no_webgl2'>('checking');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const check = () => {
      if (window.innerWidth < 1024) {
        setStatus('too_small');
        return;
      }
      if (requireWebGL2) {
        try {
          const canvas = document.createElement('canvas');
          const gl = canvas.getContext('webgl2');
          if (!gl) {
            setStatus('no_webgl2');
            return;
          }
        } catch {
          setStatus('no_webgl2');
          return;
        }
      }
      setStatus('ok');
    };

    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [requireWebGL2]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  if (status === 'checking') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-50 text-zinc-500 text-sm">
        Memuat RekaRuang...
      </div>
    );
  }

  if (status === 'too_small') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-50 px-6">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <Monitor className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold text-zinc-900 mb-2">
            {t('guard.desktop.title')}
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed mb-6">
            {t('guard.desktop.message')}
          </p>
          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Tautan Disalin' : t('guard.desktop.copyLink')}
          </button>
        </div>
      </div>
    );
  }

  if (status === 'no_webgl2') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-50 px-6">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold text-zinc-900 mb-2">
            {t('guard.webgl2.title')}
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed mb-6">
            {t('guard.webgl2.message')}
          </p>
          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Tautan Disalin' : t('guard.desktop.copyLink')}
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
