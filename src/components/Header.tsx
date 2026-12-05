import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { NotificationItem, TabId, ThemeMode } from '../types/finance';

interface HeaderProps {
  firstName: string;
  initials: string;
  theme: ThemeMode;
  activeTab: TabId;
  user: User | null;
  isAdmin: boolean;
  onSignInGoogle: () => void;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onNavigate: (tab: TabId) => void;
}

const CANDLE_BARS = [
  { x: 18, y: 18, h: 22, bull: true },
  { x: 34, y: 24, h: 16, bull: false },
  { x: 52, y: 14, h: 28, bull: true },
  { x: 70, y: 20, h: 18, bull: true },
  { x: 88, y: 26, h: 14, bull: false },
  { x: 112, y: 12, h: 30, bull: true },
  { x: 132, y: 18, h: 20, bull: false },
  { x: 152, y: 10, h: 34, bull: true },
  { x: 174, y: 22, h: 18, bull: false },
  { x: 196, y: 16, h: 26, bull: true },
  { x: 218, y: 20, h: 20, bull: false },
  { x: 242, y: 12, h: 32, bull: true },
  { x: 266, y: 24, h: 16, bull: false },
  { x: 290, y: 15, h: 27, bull: true },
];

export const Header: React.FC<HeaderProps> = ({
  firstName,
  initials,
  theme,
  activeTab,
  user,
  isAdmin,
  onSignInGoogle,
  onToggleTheme,
  notifications,
  onMarkAllRead,
  onNavigate,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [notifOpen]);

  return (
    <header className="sticky top-3 z-30 mx-page-margin md:mx-gutter-xl mt-3 rounded-full header-pill-3d px-3 sm:px-5 py-2.5 flex items-center justify-between gap-gutter-md">
      {/* Clipped atmospheric candlestick glass layer + top specular flare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
      >
        {/* Soft out-of-focus candlestick silhouettes */}
        <svg
          viewBox="0 0 320 56"
          preserveAspectRatio="none"
          className="w-full h-full opacity-40 dark:opacity-55 blur-[4px]"
        >
          {CANDLE_BARS.map((bar) => (
            <rect
              key={bar.x}
              x={bar.x}
              y={bar.y}
              width="7"
              height={bar.h}
              rx="2"
              fill={bar.bull ? '#10B981' : '#EF4444'}
              fillOpacity={bar.bull ? '0.26' : '0.18'}
            />
          ))}
        </svg>

        {/* Luminous top rim light streak + cyan flare */}
        <div
          className="absolute top-0 inset-x-6 h-[1.5px]"
          style={{
            background:
              theme === 'dark'
                ? 'linear-gradient(90deg, transparent 0%, rgba(148, 197, 255, 0.35) 28%, rgba(224, 247, 255, 0.96) 56%, rgba(125, 211, 252, 0.38) 78%, transparent 100%)'
                : 'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.25) 30%, rgba(255, 255, 255, 0.98) 56%, rgba(13, 148, 136, 0.25) 78%, transparent 100%)',
          }}
        />
        <div
          className="absolute -top-6 left-[56%] -translate-x-1/2 w-56 h-12 rounded-full blur-xl"
          style={{
            background:
              theme === 'dark'
                ? 'radial-gradient(circle, rgba(186, 230, 253, 0.36) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(255, 255, 255, 0.65) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Left Brand Cluster */}
      <button
        type="button"
        onClick={() => onNavigate('resumen')}
        className="relative z-10 flex items-center gap-gutter-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary rounded-full cursor-pointer"
      >
        <div className="w-11 h-11 rounded-full header-brand-jewel flex items-center justify-center shrink-0">
          <div className="w-full h-full rounded-full header-brand-core flex items-center justify-center relative overflow-hidden">
            {/* Glass dome reflection */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 inset-x-1 h-5 rounded-full bg-white/15 blur-[1px]"
            />
            <svg viewBox="0 0 24 24" className="w-5 h-5 overflow-visible relative z-10" aria-hidden="true">
              <defs>
                <linearGradient id="brand3dHeader" x1="0" y1="0" x2="0.4" y2="1">
                  <stop offset="0%" stopColor="#A7F3D0" />
                  <stop offset="50%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <filter id="brandGlowHeader" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow
                    dx="0"
                    dy="1"
                    stdDeviation="2"
                    floodColor="#10B981"
                    floodOpacity="0.65"
                  />
                </filter>
              </defs>
              <rect x="4" y="13" width="3.8" height="7" rx="1.3" fill="url(#brand3dHeader)" filter="url(#brandGlowHeader)" />
              <rect x="10.1" y="9" width="3.8" height="11" rx="1.3" fill="url(#brand3dHeader)" filter="url(#brandGlowHeader)" />
              <rect x="16.2" y="4.5" width="3.8" height="15.5" rx="1.3" fill="url(#brand3dHeader)" filter="url(#brandGlowHeader)" />
            </svg>
          </div>
        </div>

        <div className="flex flex-col">
          <span className="font-headline text-headline-md text-light-on-surface dark:text-white leading-tight tracking-tight whitespace-nowrap drop-shadow-xs">
            Ábaco
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-slate-300/90 whitespace-nowrap">
            Inteligencia Financiera · {firstName}
          </span>
        </div>
      </button>

      {/* Right Controls Cluster */}
      <div className="relative z-10 flex items-center gap-gutter-sm" ref={popoverRef}>
        {!user && (
          <button
            type="button"
            onClick={onSignInGoogle}
            aria-label="Iniciar sesión con Google"
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-full header-bezel-pill text-light-primary dark:text-emerald-300 font-label text-label-sm cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              login
            </span>
            <span className="hidden md:inline">Ingresar</span>
          </button>
        )}

        {/* 3D Metallic Shield Admin Pill */}
        <button
          type="button"
          onClick={() => onNavigate(activeTab === 'admin' ? 'resumen' : 'admin')}
          aria-label={activeTab === 'admin' ? 'Volver a la vista pública' : 'Abrir panel de administración'}
          className={`inline-flex items-center gap-2 px-3.5 sm:px-4 h-10 rounded-full font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
            activeTab === 'admin'
              ? 'header-emerald-orb text-white'
              : isAdmin
                ? 'header-bezel-pill text-light-primary dark:text-emerald-300'
                : 'header-bezel-pill text-light-on-surface dark:text-slate-100'
          }`}
        >
          <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" aria-hidden="true">
            <defs>
              <linearGradient id="shieldLeft" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#94A3B8" />
              </linearGradient>
              <linearGradient id="shieldRight" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#64748B" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>
            </defs>
            <path
              d="M10 1.8L3.5 4.4V9.4C3.5 13.7 6.3 17.3 10 18.5V1.8Z"
              fill="url(#shieldLeft)"
            />
            <path
              d="M10 1.8L16.5 4.4V9.4C16.5 13.7 13.7 17.3 10 18.5V1.8Z"
              fill="url(#shieldRight)"
            />
            <path
              d="M10 1.8L3.5 4.4V9.4C3.5 13.7 6.3 17.3 10 18.5C13.7 17.3 16.5 13.7 16.5 9.4V4.4L10 1.8Z"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="0.9"
            />
          </svg>
          <span className="hidden sm:inline">
            {activeTab === 'admin' ? 'Vista pública' : 'Admin'}
          </span>
        </button>

        {/* 3D Sun/Moon Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro 3D' : 'Cambiar a modo oscuro 3D'}
          title={theme === 'dark' ? 'Modo Claro 3D' : 'Modo Oscuro 3D'}
          className="relative inline-flex items-center justify-center w-10 h-10 rounded-full header-bezel-orb cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 overflow-visible" aria-hidden="true">
            <defs>
              <radialGradient id="sunOrb3d" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="55%" stopColor={theme === 'dark' ? '#CBD5E1' : '#F59E0B'} />
                <stop offset="100%" stopColor={theme === 'dark' ? '#475569' : '#B45309'} />
              </radialGradient>
              <linearGradient id="moonCrest3d" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E2E8F0" />
                <stop offset="100%" stopColor="#64748B" />
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="4.2" fill="url(#sunOrb3d)" />
            <g
              stroke={theme === 'dark' ? '#94A3B8' : '#D97706'}
              strokeWidth="1.7"
              strokeLinecap="round"
            >
              <line x1="12" y1="3.5" x2="12" y2="5.5" />
              <line x1="12" y1="18.5" x2="12" y2="20.5" />
              <line x1="3.5" y1="12" x2="5.5" y2="12" />
              <line x1="18.5" y1="12" x2="20.5" y2="12" />
              <line x1="6" y1="6" x2="7.4" y2="7.4" />
              <line x1="16.6" y1="16.6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="16.6" y2="7.4" />
              <line x1="7.4" y1="16.6" x2="6" y2="18" />
            </g>
            <path
              d="M19.8 14.8a3.6 3.6 0 0 1-3.1 4.2 3.4 3.4 0 0 0 4.4-2.1 3.3 3.3 0 0 0-1.3-2.1Z"
              fill="url(#moonCrest3d)"
            />
          </svg>
        </button>

        {/* 3D Metallic Notification Bell + Glossy Ruby Badge */}
        <button
          type="button"
          onClick={() => setNotifOpen((prev) => !prev)}
          aria-label="Notificaciones"
          aria-expanded={notifOpen}
          className="relative inline-flex items-center justify-center w-10 h-10 rounded-full header-bezel-orb cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
            <defs>
              <linearGradient id="bellMetal3d" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={theme === 'dark' ? '#F8FAFC' : '#64748B'} />
                <stop offset="50%" stopColor={theme === 'dark' ? '#94A3B8' : '#334155'} />
                <stop offset="100%" stopColor={theme === 'dark' ? '#475569' : '#0F172A'} />
              </linearGradient>
            </defs>
            <path
              d="M12 3.5a1.2 1.2 0 0 1 1.2 1.2v.6a5.2 5.2 0 0 1 4.2 5.1v3.3l1.3 2a.8.8 0 0 1-.67 1.24H5.97a.8.8 0 0 1-.67-1.24l1.3-2v-3.3a5.2 5.2 0 0 1 4.2-5.1v-.6A1.2 1.2 0 0 1 12 3.5Z"
              fill="url(#bellMetal3d)"
            />
            <path
              d="M9.7 17.8a2.3 2.3 0 0 0 4.6 0H9.7Z"
              fill={theme === 'dark' ? '#CBD5E1' : '#334155'}
            />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-0.5 min-w-5 h-5 px-1 rounded-full header-badge-ruby text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Glossy 3D Emerald Glass Orb Avatar */}
        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          aria-label="Ir al perfil económico"
          title={user?.email ? `Perfil (${user.email})` : 'Ir al perfil económico'}
          className="relative w-10 h-10 rounded-full header-emerald-orb text-white flex items-center justify-center font-headline text-label-lg font-bold tracking-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary overflow-hidden"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 inset-x-1.5 h-3 rounded-full bg-white/35 blur-[0.5px]"
          />
          <span className="relative z-10 drop-shadow-xs">{initials}</span>
        </button>

        {notifOpen && (
          <div
            role="dialog"
            aria-label="Centro de alertas financieras"
            className="absolute right-0 top-14 w-80 sm:w-96 glass-3d rounded-2xl p-gutter-lg flex flex-col gap-gutter-md z-40"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Alertas inteligentes
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap"
                >
                  Marcar leídas
                </button>
              )}
            </div>

            <div className="flex flex-col gap-gutter-sm max-h-72 overflow-y-auto">
              {notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigate(item.targetTab);
                  }}
                  className={`text-left neu-well rounded-xl p-gutter-md border transition-colors cursor-pointer ${
                    item.unread
                      ? 'border-light-primary dark:border-dark-primary'
                      : 'border-light-outline-variant/50 dark:border-dark-outline-variant'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-sm mb-0.5">
                    <span className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {item.title}
                    </span>
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {item.time}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.detail}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
