import React from 'react';
import { RotateCcw, ShieldCheck, ShoppingBasket, Truck, User } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { UserView } from './pages/UserView';
import { AdminView } from './pages/AdminView';
import { MuatView } from './pages/MuatView';
import { UserRole } from './types';
import { Button } from './components/ui/button';
import { cn } from './lib/utils';

const AppShell: React.FC = () => {
  const { role, setRole, notifications, resetDemoData } = useApp();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const roles: Array<{
    id: UserRole;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'USER',
      label: 'User',
      icon: <User className="h-4 w-4" />,
    },
    {
      id: 'ADMIN',
      label: 'Admin',
      icon: <ShieldCheck className="h-4 w-4" />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      id: 'MUAT',
      label: 'Muat Barang',
      icon: <Truck className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Clean Sticky Header */}
      <header className="no-print sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                ROGA <span className="text-primary">Fresh</span>
              </h1>
              <p className="text-[11px] font-bold tracking-wider text-muted-foreground">HVC</p>
            </div>
          </div>

          {/* Segmented Role Switcher + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-border bg-slate-100/80 p-1">
              {roles.map((r) => {
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-all',
                      active
                        ? 'bg-white text-primary shadow-2xs ring-1 ring-emerald-200'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {r.icon}
                    <span>{r.label}</span>
                    {r.badge !== undefined && (
                      <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                        {r.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (window.confirm('Kosongkan semua data orderan & kembalikan awal?')) {
                  resetDemoData();
                }
              }}
              title="Kosongkan Data Orderan"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kosongkan</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {role === 'USER' && <UserView />}
        {role === 'ADMIN' && <AdminView />}
        {role === 'MUAT' && <MuatView />}
      </main>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
