import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { EmpresaAfiliada, Recoleccion, TipoMaterial } from '../types';

interface ReportesViewProps {
  empresas: EmpresaAfiliada[];
  materiales: TipoMaterial[];
  recolecciones: Recoleccion[];
}

const formatNum = (val: number) =>
  new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(val);

export function ReportesView({
  empresas,
  materiales,
  recolecciones,
}: ReportesViewProps) {
  const now = new Date();
  const [empresaId, setEmpresaId] = useState(empresas[0]?.id ?? '');
  const [month, setMonth] = useState(String(now.getMonth() + 1).padStart(2, '0'));
  const [year, setYear] = useState(String(now.getFullYear()));

  const selectedCompany = useMemo(
    () => empresas.find((e) => e.id === empresaId) ?? null,
    [empresas, empresaId]
  );

  const materialMap = useMemo(
    () => new Map(materiales.map((m) => [m.id, m.nombreMaterial])),
    [materiales]
  );

  const reportItems = useMemo(() => {
    if (!empresaId) return [];
    const prefix = `${year}-${month}`;
    const byMaterial = new Map<string, { material: string; count: number; kg: number }>();

    for (const c of recolecciones) {
      if (c.empresaId !== empresaId || !c.fecha.startsWith(prefix)) continue;
      const matName = materialMap.get(c.materialId) ?? 'Otro material';
      const prev = byMaterial.get(c.materialId) ?? {
        material: matName,
        count: 0,
        kg: 0,
      };
      byMaterial.set(c.materialId, {
        material: matName,
        count: prev.count + 1,
        kg: prev.kg + c.cantidadKg,
      });
    }

    return Array.from(byMaterial.values()).sort((a, b) =>
      a.material.localeCompare(b.material, 'es')
    );
  }, [empresaId, year, month, recolecciones, materialMap]);

  const totalKg = useMemo(
    () => reportItems.reduce((sum, item) => sum + item.kg, 0),
    [reportItems]
  );

  const totalCollections = useMemo(
    () => reportItems.reduce((sum, item) => sum + item.count, 0),
    [reportItems]
  );

  const handleDownloadCsv = () => {
    if (!selectedCompany) return;
    const lines = [
      'Material,Recolecciones,Cantidad (kg)',
      ...reportItems.map((r) => `"${r.material}",${r.count},${r.kg}`),
      `TOTAL,${totalCollections},${totalKg}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `informe-${selectedCompany.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${year}-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#23745c]">
            Análisis mensual
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172a25]">
            Informes por empresa afiliada
          </h1>
          <p className="mt-1 text-sm text-[#52665c]">
            Consolidado mensual calculado directamente desde las recolecciones registradas.
          </p>
        </div>

        <button
          type="button"
          disabled={!selectedCompany || reportItems.length === 0}
          onClick={handleDownloadCsv}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-[#c8ee78]" />
          <span>Descargar informe CSV</span>
        </button>
      </div>

      {/* Selector Card */}
      <div className="bg-white border border-[#e5ebe7] rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#385046] mb-1.5">
            Empresa afiliada
          </label>
          <select
            value={empresaId}
            onChange={(e) => setEmpresaId(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25]"
          >
            <option value="">Selecciona una empresa</option>
            {empresas.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#385046] mb-1.5">
            Mes
          </label>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm text-[#172a25]"
          >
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
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#385046] mb-1.5">
            Año
          </label>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[#dfe8e2] bg-[#fbfdfb] text-sm font-mono text-[#172a25]"
          >
            {Array.from({ length: 6 }, (_, idx) => String(now.getFullYear() - idx)).map(
              (y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      {/* Result */}
      <div className="bg-white border border-[#e5ebe7] rounded-2xl overflow-hidden">
        {selectedCompany && (
          <div className="px-6 py-5 border-b border-[#e5ebe7] bg-[#f8faf8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#687a70]">
                {selectedCompany.nombre} · Período {year}-{month}
              </p>
              <p className="mt-1 text-2xl font-display font-extrabold text-[#123b32] font-mono tabular-nums">
                {formatNum(totalKg)} kg
              </p>
            </div>
            <p className="text-xs text-[#52665c] font-mono tabular-nums">
              {totalCollections} recolecciones · {reportItems.length} materiales
            </p>
          </div>
        )}

        {!selectedCompany ? (
          <div className="py-12 px-6 text-center">
            <FileSpreadsheet className="w-8 h-8 text-[#8ead9b] mx-auto mb-3" />
            <p className="text-sm text-[#52665c]">
              Selecciona una empresa afiliada para consultar su informe mensual.
            </p>
          </div>
        ) : reportItems.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-[#778780]">
            No hay recolecciones registradas para {selectedCompany.nombre} en {year}-{month}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8faf8] border-b border-[#e5ebe7] text-[11px] font-semibold uppercase tracking-wider text-[#687a70]">
                  <th className="py-3 px-6">Material</th>
                  <th className="py-3 px-4 text-right">Recolecciones</th>
                  <th className="py-3 px-6 text-right">Cantidad total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ee] text-sm">
                {reportItems.map((item) => (
                  <tr key={item.material} className="hover:bg-[#fafcfb]">
                    <td className="py-3.5 px-6 font-semibold text-[#172a25]">
                      {item.material}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#52665c]">
                      {item.count}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono tabular-nums font-semibold text-[#123b32]">
                      {formatNum(item.kg)} kg
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
