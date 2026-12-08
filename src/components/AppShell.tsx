import React, { useState } from 'react';
import {
  BarChart3,
  Building2,
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { NavRoute, UserSession } from '../types';

interface AppShellProps {
  session: UserSession;
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onSignOut: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  children: React.ReactNode;
}

interface NavGroup {
  label: string;
  items: { route: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const ADMIN_GROUPS: NavGroup[] = [
  {
    label: 'Resumen',
    items: [{ route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Gestión',
    items: [
      { route: 'recolectores', label: 'Recolectores', icon: Users },
      { route: 'empresas', label: 'Empresas afiliadas', icon: Building2 },
      { route: 'materiales', label: 'Tipos de material', icon: Package },
      { route: 'recolecciones', label: 'Recolecciones', icon: ClipboardList },
    ],
  },
  {
    label: 'Análisis',
    items: [
      { route: 'indicadores', label: 'Indicadores', icon: BarChart3 },
      { route: 'reportes', label: 'Informes mensuales', icon: FileSpreadsheet },
    ],
  },
];

const COLLECTOR_GROUPS: NavGroup[] = [
  {
    label: 'Mi actividad',
    items: [
      { route: 'resumen', label: 'Resumen mensual', icon: LayoutDashboard },
      { route: 'nueva', label: 'Registrar recolección', icon: Plus },
      { route: 'recolecciones', label: 'Mis recolecciones', icon: ClipboardList },
    ],
  },
];

const ROUTE_TITLES: Record<NavRoute, string> = {
  dashboard: 'Dashboard',
  recolectores: 'Recolectores',
  empresas: 'Empresas afiliadas',
  materiales: 'Tipos de material',
  recolecciones: 'Recolecciones',
  indicadores: 'Indicadores',
  reportes: 'Informes mensuales',
  resumen: 'Resumen mensual',
  nueva: 'Registrar recolección',
};

export function AppShell({
  session,
  activeRoute,
  onNavigate,
  onSignOut,
  onRefresh,
  refreshing,
  primaryAction,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const groups = session.rol === 'ADMINISTRADOR' ? ADMIN_GROUPS : COLLECTOR_GROUPS;
  const pageTitle =
    activeRoute === 'recolecciones' && session.rol === 'RECICLADOR'
      ? 'Mis recolecciones'
      : ROUTE_TITLES[activeRoute];

  const todayFormatted = new Intl.DateTimeFormat('es-BO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const initial = (session.nombre || session.correo || 'V')[0].toUpperCase();

  const handleNavClick = (route: NavRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#f4f7f5]">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0c2923]/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#123b32] text-[#e9f3ea] flex flex-col px-4 py-6 transition-transform duration-150 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-2 pb-7">
          <button
            type="button"
            onClick={() =>
              handleNavClick(session.rol === 'ADMINISTRADOR' ? 'dashboard' : 'resumen')
            }
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-[#1c5948] border border-white/10 text-[#c8ee78] flex items-center justify-center font-display font-extrabold text-xs tracking-tight shrink-0">
              VC
            </span>
            <span className="font-display font-bold text-base text-white whitespace-nowrap">
              VerdeCiclo
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Cerrar menú"
            className="lg:hidden p-1.5 rounded-lg text-[#bdd0c3] hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto space-y-5" aria-label="Navegación principal">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider uppercase text-[#8ead9b]">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNavClick(item.route)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-white/15 text-white'
                          : 'text-[#bdd0c3] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#c8ee78]' : 'text-[#9abea7]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-6 pt-4 border-t border-white/15">
          <div className="px-2 pb-3 text-xs text-[#9eb7a8]">
            {session.mode === 'cloud' ? 'Conectado a Firebase' : 'Modo demostración local'}
          </div>
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white/5">
            <span className="w-8 h-8 rounded-full bg-[#dcebbd] text-[#123b32] flex items-center justify-center font-bold text-xs shrink-0">
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{session.nombre}</p>
              <p className="text-[11px] text-[#98b3a3] truncate">
                {session.rol === 'ADMINISTRADOR' ? 'Administrador' : 'Recolector'}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="p-2 rounded-lg text-[#bed2c5] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#e5ebe7] px-4 sm:px-8 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="lg:hidden p-2 rounded-lg text-[#385046] hover:bg-[#f4f7f5]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-[#778780] truncate">
              <span className="hidden sm:inline">Espacio de trabajo</span>
              <span className="hidden sm:inline text-[#c4d0c9]">/</span>
              <strong className="font-semibold text-[#172a25] truncate">{pageTitle}</strong>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-[#778780] whitespace-nowrap">
              {todayFormatted}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Actualizar datos"
              aria-label="Actualizar datos"
              className="p-2 rounded-lg border border-[#e5ebe7] text-[#385046] hover:bg-[#f4f7f5] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            {primaryAction && (
              <button
                type="button"
                onClick={primaryAction.onClick}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#123b32] text-white text-xs sm:text-sm font-semibold hover:bg-[#194f3e] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#c8ee78] shrink-0" />
                <span>{primaryAction.label}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 py-7">
          {children}
        </main>

        <footer className="border-t border-[#e5ebe7] px-4 sm:px-8 py-4 text-xs text-[#778780] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span>VerdeCiclo · Sistema de Gestión de Reciclaje</span>
          <span>Indicadores calculados a partir de recolecciones registradas.</span>
        </footer>
      </div>
    </div>
  );
}
