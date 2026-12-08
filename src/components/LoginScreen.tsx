import { ArrowRight, Building2, Leaf, ShieldCheck, Users } from 'lucide-react';
import { UserRole } from '../types';

interface LoginScreenProps {
  loading: boolean;
  authError: string | null;
  unauthorizedEmail: string | null;
  onGoogleLogin: () => void;
  onDemoLogin: (role: UserRole) => void;
  onSignOut: () => void;
}

export function LoginScreen({
  loading,
  authError,
  unauthorizedEmail,
  onGoogleLogin,
  onDemoLogin,
  onSignOut,
}: LoginScreenProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      <section className="lg:col-span-5 flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <div className="w-12 h-12 rounded-2xl bg-[#123b32] text-[#c8ee78] flex items-center justify-center font-display font-extrabold text-base tracking-tight">
            VC
          </div>

          <p className="mt-8 text-xs font-semibold tracking-[0.14em] uppercase text-[#23745c]">
            Gestión circular
          </p>
          <h1 className="mt-3 text-4xl sm:text-[44px] font-extrabold tracking-tight leading-[1.08] text-[#172a25] text-balance">
            Un ciclo mejor empieza aquí.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[#52665c]">
            Administra recolectores, empresas afiliadas, materiales reciclables e informes mensuales en un solo espacio.
          </p>

          {unauthorizedEmail && (
            <div className="mt-6 rounded-xl border border-[#e7d4a7] bg-[#fbf6e9] p-4 text-sm text-[#6d5928]">
              <p className="font-semibold text-[#53421a]">
                Cuenta sin acceso asignado ({unauthorizedEmail})
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                Un administrador debe registrar este correo en la sección de Recolectores, o puedes ingresar al espacio de demostración interactivo para probar todas las funciones.
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="mt-3 text-xs font-semibold text-[#123b32] underline underline-offset-2 hover:text-[#23745c]"
              >
                Cerrar sesión e intentar con otra cuenta
              </button>
            </div>
          )}

          {authError && (
            <div className="mt-6 rounded-xl border border-[#f2cbc8] bg-[#fff3f2] p-3.5 text-sm text-[#a83d38]">
              {authError}
            </div>
          )}

          <div className="mt-8 space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={onGoogleLogin}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#123b32] text-white font-semibold text-sm flex items-center justify-between hover:bg-[#194f3e] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#c8ee78]" />
                <span>{loading ? 'Verificando acceso...' : 'Continuar con Google (Nube)'}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#c8ee78]" />
            </button>

            <div className="relative py-3 flex items-center">
              <div className="flex-grow border-t border-[#e5ebe7]" />
              <span className="mx-3 text-xs text-[#778780]">o prueba sin cuenta</span>
              <div className="flex-grow border-t border-[#e5ebe7]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onDemoLogin('ADMINISTRADOR')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] hover:bg-[#f1f6f3] text-[#172a25] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Building2 className="w-4 h-4 text-[#23745c] shrink-0" />
                <span>Demo Administrador</span>
              </button>
              <button
                type="button"
                onClick={() => onDemoLogin('RECICLADOR')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] hover:bg-[#f1f6f3] text-[#172a25] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-4 h-4 text-[#23745c] shrink-0" />
                <span>Demo Recolector</span>
              </button>
            </div>
          </div>

          <p className="mt-8 text-xs text-[#778780] leading-relaxed">
            La cuenta en la nube guarda recolectores, empresas afiliadas y recolecciones en Firebase Firestore. El modo demo guarda los cambios localmente en tu navegador.
          </p>
        </div>
      </section>

      <aside className="hidden lg:flex lg:col-span-7 relative overflow-hidden bg-[#123b32] text-white p-16 items-center">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 78% 24%, rgba(57,125,92,0.75) 0%, transparent 50%), linear-gradient(145deg, #174938, #0b2a23 80%)',
          }}
        />
        <div className="absolute right-[-60px] top-[12%] w-[560px] h-[560px] rounded-full border border-white/10 pointer-events-none" />
        <div className="absolute right-[35px] top-[21%] w-[380px] h-[380px] rounded-full border border-white/15 pointer-events-none" />

        <div className="relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#c8ee78]">
            <Leaf className="w-4 h-4" />
            <span>Menos residuos · Más trazabilidad</span>
          </div>
          <h2 className="mt-6 text-6xl xl:text-7xl font-extrabold tracking-tight leading-[0.95] text-balance">
            Cada kilo cuenta.
          </h2>
          <p className="mt-6 text-base text-[#d1e1d6] leading-relaxed max-w-md">
            Registra el equipo de recolectores, vincula las empresas afiliadas y consulta el volumen recuperado por material y período.
          </p>

          <div className="mt-12 pt-8 border-t border-white/15 grid grid-cols-3 gap-6">
            <div>
              <p className="text-2xl font-display font-bold text-[#c8ee78] tabular-nums">
                Equipo
              </p>
              <p className="mt-1 text-xs text-[#b8cec0]">
                Alta y gestión directa de recolectores
              </p>
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-[#c8ee78] tabular-nums">
                Red aliada
              </p>
              <p className="mt-1 text-xs text-[#b8cec0]">
                Control completo de empresas afiliadas
              </p>
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-[#c8ee78] tabular-nums">
                Informes
              </p>
              <p className="mt-1 text-xs text-[#b8cec0]">
                Reportes mensuales exportables en CSV
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
