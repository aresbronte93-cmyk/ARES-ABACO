import React from 'react';
import { TabId, ThemeMode } from '../types/finance';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  theme: ThemeMode;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, theme }) => {
  const isDark = theme === 'dark';

  return (
    <nav aria-label="Navegación principal" className="relative z-20 mt-auto pt-4 pb-6 px-page-margin">
      <div className="max-w-md mx-auto nav-glass rounded-full px-gutter-lg py-gutter-sm grid grid-cols-4 gap-gutter-xs">
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <linearGradient id="navActGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isDark ? '#99F6E4' : '#10B981'} />
              <stop offset="100%" stopColor={isDark ? '#10B981' : '#006A53'} />
            </linearGradient>
            <linearGradient id="navMutGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isDark ? '#E2E8F0' : '#64748B'} />
              <stop offset="100%" stopColor={isDark ? '#64748B' : '#3E4947'} />
            </linearGradient>
            <filter id="navGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation={isDark ? '2' : '1.5'}
                floodColor={isDark ? '#10B981' : '#006A53'}
                floodOpacity={isDark ? '0.6' : '0.35'}
              />
            </filter>
          </defs>
        </svg>

        {/* Resumen */}
        <button
          type="button"
          onClick={() => onSelectTab('resumen')}
          aria-current={activeTab === 'resumen' ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
            activeTab === 'resumen'
              ? 'bg-light-surface-variant dark:bg-dark-primary-container/90 text-light-primary dark:text-emerald-300'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6 overflow-visible" aria-hidden="true">
            {activeTab === 'resumen' ? (
              <>
                <rect x="3" y="3" width="8" height="8" rx="2" fill="url(#navActGrad)" filter="url(#navGlowFilter)" />
                <rect x="13" y="3" width="8" height="8" rx="2" fill="url(#navActGrad)" fillOpacity="0.7" />
                <rect x="3" y="13" width="8" height="8" rx="2" fill="url(#navActGrad)" fillOpacity="0.7" />
                <rect x="13" y="13" width="8" height="8" rx="2" fill="url(#navActGrad)" filter="url(#navGlowFilter)" />
              </>
            ) : (
              <>
                <rect x="3" y="3" width="8" height="8" rx="2" fill="url(#navMutGrad)" fillOpacity={isDark ? '0.35' : '0.25'} stroke="url(#navMutGrad)" strokeWidth="1.4" />
                <rect x="13" y="3" width="8" height="8" rx="2" fill="url(#navMutGrad)" fillOpacity={isDark ? '0.35' : '0.25'} stroke="url(#navMutGrad)" strokeWidth="1.4" />
                <rect x="3" y="13" width="8" height="8" rx="2" fill="url(#navMutGrad)" fillOpacity={isDark ? '0.35' : '0.25'} stroke="url(#navMutGrad)" strokeWidth="1.4" />
                <rect x="13" y="13" width="8" height="8" rx="2" fill="url(#navMutGrad)" fillOpacity={isDark ? '0.35' : '0.25'} stroke="url(#navMutGrad)" strokeWidth="1.4" />
              </>
            )}
          </svg>
          <span className="font-label text-label-sm whitespace-nowrap">Resumen</span>
          {activeTab === 'resumen' && (
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 w-8 h-0.5 rounded-full bg-light-primary dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]"
            />
          )}
        </button>

        {/* Estrategias */}
        <button
          type="button"
          onClick={() => onSelectTab('estrategias')}
          aria-current={activeTab === 'estrategias' ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
            activeTab === 'estrategias'
              ? 'bg-light-surface-variant dark:bg-dark-primary-container/90 text-light-primary dark:text-emerald-300'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6 overflow-visible" aria-hidden="true">
            {activeTab === 'estrategias' ? (
              <>
                <path d="M5 17l5-5 4 4 5-7" fill="none" stroke="url(#navActGrad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" filter="url(#navGlowFilter)" />
                <circle cx="5" cy="17" r="2.2" fill="url(#navActGrad)" filter="url(#navGlowFilter)" />
                <circle cx="19" cy="9" r="2.2" fill="url(#navActGrad)" filter="url(#navGlowFilter)" />
              </>
            ) : (
              <>
                <path d="M5 17l5-5 4 4 5-7" fill="none" stroke="url(#navMutGrad)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="5" cy="17" r="2" fill="url(#navMutGrad)" />
                <circle cx="19" cy="9" r="2" fill="url(#navMutGrad)" />
              </>
            )}
          </svg>
          <span className="font-label text-label-sm whitespace-nowrap">Estrategias</span>
          {activeTab === 'estrategias' && (
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 w-8 h-0.5 rounded-full bg-light-primary dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]"
            />
          )}
        </button>

        {/* Inversiones */}
        <button
          type="button"
          onClick={() => onSelectTab('inversiones')}
          aria-current={activeTab === 'inversiones' ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
            activeTab === 'inversiones'
              ? 'bg-light-surface-variant dark:bg-dark-primary-container/90 text-light-primary dark:text-emerald-300'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6 overflow-visible" aria-hidden="true">
            {activeTab === 'inversiones' ? (
              <>
                <rect x="4" y="13" width="4" height="7" rx="1.5" fill="url(#navActGrad)" filter="url(#navGlowFilter)" />
                <rect x="10" y="9" width="4" height="11" rx="1.5" fill="url(#navActGrad)" filter="url(#navGlowFilter)" />
                <rect x="16" y="4" width="4" height="16" rx="1.5" fill="url(#navActGrad)" filter="url(#navGlowFilter)" />
              </>
            ) : (
              <>
                <rect x="4" y="13" width="4" height="7" rx="1.5" fill="url(#navMutGrad)" fillOpacity="0.45" />
                <rect x="10" y="9" width="4" height="11" rx="1.5" fill="url(#navMutGrad)" fillOpacity="0.7" />
                <rect x="16" y="4" width="4" height="16" rx="1.5" fill="url(#navMutGrad)" />
              </>
            )}
          </svg>
          <span className="font-label text-label-sm whitespace-nowrap">Inversiones</span>
          {activeTab === 'inversiones' && (
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 w-8 h-0.5 rounded-full bg-light-primary dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]"
            />
          )}
        </button>

        {/* Perfil */}
        <button
          type="button"
          onClick={() => onSelectTab('perfil')}
          aria-current={activeTab === 'perfil' ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
            activeTab === 'perfil'
              ? 'bg-light-surface-variant dark:bg-dark-primary-container/90 text-light-primary dark:text-emerald-300'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6 overflow-visible" aria-hidden="true">
            {activeTab === 'perfil' ? (
              <>
                <circle cx="12" cy="8" r="3.8" fill="url(#navActGrad)" filter="url(#navGlowFilter)" />
                <path d="M5 20a7 7 0 0 1 14 0" fill="url(#navActGrad)" fillOpacity="0.7" filter="url(#navGlowFilter)" />
              </>
            ) : (
              <>
                <circle cx="12" cy="8" r="3.8" fill="url(#navMutGrad)" fillOpacity="0.5" stroke="url(#navMutGrad)" strokeWidth="1.5" />
                <path d="M5 20a7 7 0 0 1 14 0" fill="url(#navMutGrad)" fillOpacity="0.3" stroke="url(#navMutGrad)" strokeWidth="1.5" strokeLinecap="round" />
              </>
            )}
          </svg>
          <span className="font-label text-label-sm whitespace-nowrap">Perfil</span>
          {activeTab === 'perfil' && (
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 w-8 h-0.5 rounded-full bg-light-primary dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]"
            />
          )}
        </button>
      </div>
    </nav>
  );
};
