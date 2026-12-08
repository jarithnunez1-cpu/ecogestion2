import { useMemo, useState } from 'react';
import { ArrowUpRight, Building2, ClipboardList, Database, Plus, Users } from 'lucide-react';
import {
  EmpresaAfiliada,
  NavRoute,
  Recoleccion,
  Recolector,
  TipoMaterial,
} from '../types';

interface DashboardViewProps {
  mode: 'cloud' | 'demo';
  recolectores: Recolector[];
  empresas: EmpresaAfiliada[];
  materiales: TipoMaterial[];
  recolecciones: Recoleccion[];
  loading: boolean;
  onNavigate: (route: NavRoute) => void;
  onOpenNewCollector: () => void;
  onOpenNewCompany: () => void;
  onSeedCloud?: () => Promise<void>;
  onResetDemo?: () => void;
}

const formatNum = (val: number) =>
  new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(val);

export function DashboardView({
  mode,
  recolectores,
  empresas,
  materiales,
  recolecciones,
  loading,
  onNavigate,
  onOpenNewCollector,
  onOpenNewCompany,
  onSeedCloud,
  onResetDemo,
}: DashboardViewProps) {
  const [yearFilter, setYearFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [collectorFilter, setCollectorFilter] = useState('');
  const [materialFilter, setMaterialFilter] = useState('');
  const [seeding, setSeeding] = useState(false);

  const collectorMap = useMemo(
    () => new Map(recolectores.map((r) => [r.id, r])),
    [recolectores]
  );
  const companyMap = useMemo(
    () => new Map(empresas.map((e) => [e.id, e])),
    [empresas]
  );
  const materialMap = useMemo(
    () => new Map(materiales.map((m) => [m.id, m])),
    [materiales]
  );

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    const current = new Date().getFullYear();
    years.add(String(current));
    for (const c of recolecciones) {
      if (c.fecha.length >= 4) years.add(c.fecha.slice(0, 4));
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [recolecciones]);

  const filteredCollections = useMemo(() => {
    return recolecciones.filter((c) => {
      if (yearFilter && !c.fecha.startsWith(yearFilter)) return false;
      if (monthFilter && c.fecha.slice(5, 7) !== monthFilter) return false;
      if (companyFilter && c.empresaId !== companyFilter) return false;
      if (collectorFilter && c.recolectorId !== collectorFilter) return false;
      if (materialFilter && c.materialId !== materialFilter) return false;
      return true;
    });
  }, [recolecciones, yearFilter, monthFilter, companyFilter, collectorFilter, materialFilter]);

  const totalKg = useMemo(
    () => filteredCollections.reduce((sum, c) => sum + c.cantidadKg, 0),
    [filteredCollections]
  );

  const activeCollectorsCount = useMemo(
    () => recolectores.filter((r) => r.estado === 'Activo').length,
    [recolectores]
  );

  const activeCompaniesCount = useMemo(
    () => empresas.filter((e) => e.estado === 'Activa').length,
    [empresas]
  );

  const monthlySeries = useMemo(() => {
    const byMonth = new Map<string, number>();
    for (const c of filteredCollections) {
      const ym = c.fecha.slice(0, 7);
      byMonth.set(ym, (byMonth.get(ym) ?? 0) + c.cantidadKg);
    }
    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-10)
      .map(([mes, kg]) => ({ mes, kg }));
  }, [filteredCollections]);

  const maxMonthKg = Math.max(1, ...monthlySeries.map((m) => m.kg));

  const materialBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const c of filteredCollections) {
      totals.set(c.materialId, (totals.get(c.materialId) ?? 0) + c.cantidadKg);
    }
    return materiales
      .map((m) => ({
        id: m.id,
        nombre: m.nombreMaterial,
        meta: m.porcentajeMeta,
        kg: totals.get(m.id) ?? 0,
      }))
      .sort((a, b) => b.kg - a.kg);
  }, [filteredCollections, materiales]);

  const isEmptyDatabase =
    !loading &&
    recolectores.length === 0 &&
    empresas.length === 0 &&
    materiales.length === 0;

  const handleSeed = async () => {
    if (!onSeedCloud) return;
    setSeeding(true);
    try {
      await onSeedCloud();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#23745c]">
            Vista general
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172a25]">
            Dashboard operativo
          </h1>
          <p className="mt-1 text-sm text-[#52665c]">
            Resumen de recolecciones, equipo de recolectores y red de empresas afiliadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenNewCollector}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#dfe8e2] bg-white hover:bg-[#f4f7f5] text-xs sm:text-sm font-semibold text-[#172a25] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#23745c]" />
            <span>Agregar recolector</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewCompany}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#123b32] hover:bg-[#194f3e] text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#c8ee78]" />
            <span>Agregar empresa afiliada</span>
          </button>
        </div>
      </div>

      {/* Onboarding Banner for Empty Cloud DB */}
      {isEmptyDatabase && mode === 'cloud' && onSeedCloud && (
        <div className="bg-white border border-[#dfe8e2] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <Database className="w-5 h-5 text-[#23745c] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#172a25]">
                Tu base de datos en Firebase está lista
              </h2>
              <p className="mt-1 text-sm text-[#52665c]">
                Puedes empezar agregando recolectores y empresas afiliadas manualmente o cargar un conjunto inicial de ejemplo para probar de inmediato.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="px-4 py-2.5 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {seeding ? 'Cargando ejemplo...' : 'Cargar datos de ejemplo'}
          </button>
        </div>
      )}

      {mode === 'demo' && onResetDemo && (
        <div className="bg-[#fbf6e9] border border-[#e7d4a7] rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#6d5928]">
          <span>
            <strong>Modo demostración local:</strong> los recolectores, empresas y recolecciones que agregues se guardan en este navegador.
          </span>
          <button
            type="button"
            onClick={onResetDemo}
            className="text-xs font-semibold text-[#123b32] underline underline-offset-2 whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            Restablecer datos demo
          </button>
        </div>
      )}

      {/* Filter Strip */}
      <div className="bg-white border border-[#e5ebe7] rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <select
          aria-label="Filtrar por año"
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-xs font-medium text-[#172a25]"
        >
          <option value="">Todos los años</option>
          {availableYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por mes"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-xs font-medium text-[#172a25]"
        >
          <option value="">Todos los meses</option>
          {Array.from({ length: 12 }, (_, idx) => {
            const val = String(idx + 1).padStart(2, '0');
            const label = new Date(2024, idx, 1).toLocaleDateString('es-BO', {
              month: 'long',
            });
            return (
              <option key={val} value={val}>
                {label.charAt(0).toUpperCase() + label.slice(1)}
              </option>
            );
          })}
        </select>

        <select
          aria-label="Filtrar por empresa afiliada"
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-xs font-medium text-[#172a25]"
        >
          <option value="">Todas las empresas</option>
          {empresas.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.nombre}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por recolector"
          value={collectorFilter}
          onChange={(e) => setCollectorFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-xs font-medium text-[#172a25]"
        >
          <option value="">Todos los recolectores</option>
          {recolectores.map((rec) => (
            <option key={rec.id} value={rec.id}>
              {rec.nombre}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por material"
          value={materialFilter}
          onChange={(e) => setMaterialFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-xs font-medium text-[#172a25] col-span-2 sm:col-span-1"
        >
          <option value="">Todos los materiales</option>
          {materiales.map((mat) => (
            <option key={mat.id} value={mat.id}>
              {mat.nombreMaterial}
            </option>
          ))}
        </select>
      </div>

      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="bg-white border border-[#e5ebe7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#687a70]">Total reciclado</span>
            <ArrowUpRight className="w-4 h-4 text-[#23745c]" />
          </div>
          <p className="mt-3 text-3xl font-display font-extrabold tracking-tight text-[#172a25] font-mono tabular-nums">
            {formatNum(totalKg)} <span className="text-base font-semibold text-[#52665c]">kg</span>
          </p>
          <p className="mt-1 text-xs text-[#778780]">
            Calculado desde los registros filtrados
          </p>
        </article>

        <article className="bg-white border border-[#e5ebe7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#687a70]">Recolecciones</span>
            <ClipboardList className="w-4 h-4 text-[#23745c]" />
          </div>
          <p className="mt-3 text-3xl font-display font-extrabold tracking-tight text-[#172a25] font-mono tabular-nums">
            {filteredCollections.length}
          </p>
          <p className="mt-1 text-xs text-[#778780]">
            Entregas registradas en el período
          </p>
        </article>

        <article className="bg-white border border-[#e5ebe7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#687a70]">Recolectores</span>
            <Users className="w-4 h-4 text-[#23745c]" />
          </div>
          <p className="mt-3 text-3xl font-display font-extrabold tracking-tight text-[#172a25] font-mono tabular-nums">
            {activeCollectorsCount}{' '}
            <span className="text-sm font-normal text-[#778780]">
              / {recolectores.length}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#778780]">
            Activos del equipo registrado
          </p>
        </article>

        <article className="bg-white border border-[#e5ebe7] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#687a70]">Empresas afiliadas</span>
            <Building2 className="w-4 h-4 text-[#23745c]" />
          </div>
          <p className="mt-3 text-3xl font-display font-extrabold tracking-tight text-[#172a25] font-mono tabular-nums">
            {activeCompaniesCount}{' '}
            <span className="text-sm font-normal text-[#778780]">
              / {empresas.length}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#778780]">
            Puntos aliados activos
          </p>
        </article>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 bg-white border border-[#e5ebe7] rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-bold text-[#172a25]">Volumen mensual</h2>
              <p className="text-xs text-[#687a70] mt-0.5">
                Kilogramos recuperados por mes
              </p>
            </div>
            <span className="text-xs text-[#687a70] font-mono">kg / mes</span>
          </div>

          {monthlySeries.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-[#778780]">
              Los datos mensuales aparecerán al registrar recolecciones.
            </div>
          ) : (
            <div className="h-52 flex items-end gap-3 pt-4 border-b border-[#e5ebe7]">
              {monthlySeries.map((m, idx) => {
                const heightPct = Math.max(6, Math.round((m.kg / maxMonthKg) * 90));
                const isLatest = idx === monthlySeries.length - 1;
                return (
                  <div
                    key={m.mes}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-2 min-w-0"
                  >
                    <span className="text-[10px] font-mono tabular-nums text-[#52665c] truncate">
                      {formatNum(m.kg)}
                    </span>
                    <div
                      title={`${m.mes}: ${formatNum(m.kg)} kg`}
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[38px] rounded-t-lg transition-all ${
                        isLatest ? 'bg-[#123b32]' : 'bg-[#b9d79d]'
                      }`}
                    />
                    <span className="text-[11px] font-mono text-[#778780] pb-1.5">
                      {m.mes.slice(5)}/{m.mes.slice(2, 4)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-[#e5ebe7] rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-bold text-[#172a25]">Participación por material</h2>
              <p className="text-xs text-[#687a70] mt-0.5">
                Proporción frente al total filtrado
              </p>
            </div>
          </div>

          {materialBreakdown.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#778780]">
              Sin materiales registrados todavía.
            </div>
          ) : (
            <div className="space-y-4">
              {materialBreakdown.map((m) => {
                const pct = totalKg > 0 ? (m.kg / totalKg) * 100 : 0;
                return (
                  <div key={m.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-[#172a25]">{m.nombre}</span>
                      <span className="font-mono tabular-nums text-[#52665c]">
                        {formatNum(pct)}% · {formatNum(m.kg)} kg
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#eef2eb] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#23745c]"
                        style={{ width: `${Math.min(100, Math.max(pct > 0 ? 3 : 0, pct))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Collections Table */}
      <div className="bg-white border border-[#e5ebe7] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e5ebe7] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#172a25]">Recolecciones recientes</h2>
          <button
            type="button"
            onClick={() => onNavigate('recolecciones')}
            className="text-xs font-semibold text-[#23745c] hover:text-[#123b32] cursor-pointer"
          >
            Ver todas
          </button>
        </div>

        {filteredCollections.length === 0 ? (
          <div className="py-10 px-6 text-center text-sm text-[#778780]">
            No hay recolecciones para los filtros seleccionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8faf8] border-b border-[#e5ebe7] text-[11px] font-semibold uppercase tracking-wider text-[#687a70]">
                  <th className="py-3 px-5">Fecha</th>
                  <th className="py-3 px-4">Recolector</th>
                  <th className="py-3 px-4">Empresa afiliada</th>
                  <th className="py-3 px-4">Material</th>
                  <th className="py-3 px-5 text-right">Cantidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ee] text-sm">
                {filteredCollections.slice(0, 6).map((c) => {
                  const rec = collectorMap.get(c.recolectorId);
                  const emp = companyMap.get(c.empresaId);
                  const mat = materialMap.get(c.materialId);
                  return (
                    <tr key={c.id} className="hover:bg-[#fafcfb]">
                      <td className="py-3 px-5 font-mono tabular-nums text-xs text-[#52665c]">
                        {c.fecha}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#172a25]">
                        {rec?.nombre ?? c.recolectorCorreo}
                      </td>
                      <td className="py-3 px-4 text-[#52665c]">
                        {emp?.nombre ?? 'Empresa'}
                      </td>
                      <td className="py-3 px-4 text-[#52665c]">
                        {mat?.nombreMaterial ?? 'Material'}
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-[#123b32]">
                        {formatNum(c.cantidadKg)} kg
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
