import React from 'react';
import { Download, Monitor, Smartphone, X } from 'lucide-react';

interface Props {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallPWA: () => void;
  onClose: () => void;
}

export const InstallExportModal: React.FC<Props> = ({
  isInstallable,
  isInstalled,
  isIOS,
  onInstallPWA,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#121826] p-6 space-y-5 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-100">
              Instalar App / Compilar APK y EXE
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Instalación directa como PWA o empaquetado nativo con Capacitor y Electron.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direct PWA Install */}
        <div className="rounded-xl border border-amber-400/35 bg-[#0B0F17] p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Instalación Inmediata (Android / Windows / Mac)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Instala Bestiario Arcano en tu pantalla de inicio o escritorio sin descargas externas.
              </p>
            </div>
            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={onInstallPWA}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Instalar Ahora
              </button>
            )}
          </div>

          {isInstalled && (
            <p className="text-xs text-emerald-400 font-medium">
              La aplicación ya está instalada en este dispositivo.
            </p>
          )}
          {isIOS && !isInstalled && (
            <p className="text-xs text-slate-300">
              En iPhone/iPad Safari: toca <strong>Compartir</strong> y luego{' '}
              <strong>Añadir a pantalla de inicio</strong>.
            </p>
          )}
          {!isInstallable && !isInstalled && !isIOS && (
            <p className="text-xs text-slate-400">
              En Chrome o Edge, también puedes pulsar el icono de instalar en la barra de direcciones para crear el acceso directo de escritorio/móvil.
            </p>
          )}
        </div>

        {/* APK & EXE Configs included in project */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-white/10 bg-[#0B0F17] p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-100">
              <Smartphone className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Android (.APK) — Capacitor
            </div>
            <p className="text-slate-400 leading-relaxed">
              Incluye <code className="text-slate-200">capacitor.config.ts</code> listo para exportar el proyecto y compilar con Android Studio:
            </p>
            <pre className="rounded bg-slate-950 p-2 text-[11px] font-mono text-slate-300 overflow-x-auto">
{`npm run build
npx cap add android
npx cap sync && npx cap open android`}
            </pre>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0B0F17] p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-100">
              <Monitor className="w-4 h-4 text-sky-400" aria-hidden="true" />
              Windows (.EXE) — Electron
            </div>
            <p className="text-slate-400 leading-relaxed">
              Incluye <code className="text-slate-200">electron/main.cjs</code> listo para empaquetar localmente con Electron Builder:
            </p>
            <pre className="rounded bg-slate-950 p-2 text-[11px] font-mono text-slate-300 overflow-x-auto">
{`npm run build
npx electron-builder --win`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
