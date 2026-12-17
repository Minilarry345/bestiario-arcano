import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [serverReachable, setServerReachable] = useState(true);

  const checkConnectivity = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      return;
    }
    setIsOnline(true);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      setServerReachable(res.ok);
    } catch {
      setServerReachable(false);
    }
  };

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      checkConnectivity();
    };
    const onOffline = () => {
      setIsOnline(false);
      setServerReachable(false);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const interval = window.setInterval(checkConnectivity, 15000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(interval);
    };
  }, []);

  if (isOnline && serverReachable) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/95 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#121826] p-6 text-center space-y-4 shadow-2xl">
        <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/15 border border-rose-400/40 flex items-center justify-center">
          <WifiOff className="w-6 h-6 text-rose-400" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-bold text-slate-100">
          Conexión a Internet Requerida
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Bestiario Arcano se juega conectado a internet. Verifica tu red Wi-Fi o datos móviles para continuar combatiendo en línea.
        </p>
        <button
          type="button"
          onClick={checkConnectivity}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Reintentar Conexión
        </button>
      </div>
    </div>
  );
};
