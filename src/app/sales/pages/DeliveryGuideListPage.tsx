import DataTable from "@/components/DataTable";
import ButtonComponent from "@/components/inputs/addButton";
import { buildApiUrl } from "@/shared/config/api";
import { apiRequest } from "@/shared/helpers/apiRequest";
import { toast } from "@/shared/ui/toast";
import type { ColumnDef } from "@tanstack/react-table";
import { isAxiosError } from "axios";
import { Plus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";

type GuideRow = {
  id: number;
  serie: string;
  numero: number;
  documento: string;
  destinatario: string;
  fechaTraslado: string;
  estado: string;
};

const columns: ColumnDef<GuideRow, unknown>[] = [
  { accessorKey: "documento", header: "Guía" },
  { accessorKey: "fechaTraslado", header: "Fecha de traslado", cell: ({ getValue }) => {
    const value = String(getValue() ?? "");
    return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").reverse().join("/") : value;
  } },
  { accessorKey: "destinatario", header: "Destinatario" },
  { accessorKey: "estado", header: "Estado" },
];

export default function DeliveryGuideListPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<GuideRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const fetchGuides = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const result = await apiRequest<unknown>({ url: buildApiUrl("/gre-remitente") });
      if (isAxiosError<{ mensaje?: string }>(result)) {
        setRows([]);
        setFailed(true);
        toast.error(result.response?.data?.mensaje || "No se pudieron cargar las guías.");
      } else if (Array.isArray(result)) {
        setRows((result as GuideRow[]).map((row) => ({ ...row, documento: `${row.serie}-${String(row.numero).padStart(8, "0")}` })));
      } else {
        setRows([]);
        setFailed(true);
        toast.error("La respuesta del listado no es válida.");
      }
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void fetchGuides(); }, [fetchGuides]);

  return (
    <div className="space-y-4 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Guías de remisión</h1>
          <p className="mt-1 text-sm text-slate-600">Consulta los borradores registrados de tu empresa.</p>
        </div>
      </div>
      <DataTable columns={columns} data={rows} isLoading={loading} initialPageSize={50} persistPageSize={false}
        tableMaxHeight="60vh" searchPlaceholder="Buscar por guía, destinatario o estado..."
        filterKeys={["documento", "destinatario", "estado"]}
        toolbarAction={<div className="flex items-center gap-2">
          <ButtonComponent variant="outlined" onClick={() => void fetchGuides()} disabled={loading} icon={<RefreshCw size={16} />} sx={{ textTransform: "none" }}>Actualizar</ButtonComponent>
          <button type="button" onClick={() => navigate("/sales/delivery-guide/new")} title="Nueva guía" aria-label="Nueva guía" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B23636] text-white shadow-sm transition-colors hover:bg-[#96312a]"><Plus className="h-5 w-5" /></button>
        </div>}
        emptyMessage={failed ? "No se pudo cargar el listado. Intenta actualizar." : "No hay guías guardadas."}
        onRowClick={(row) => navigate(`/sales/delivery-guide/${encodeURIComponent(row.serie)}/${row.numero}`)} />
      <p className="text-xs text-slate-500">Selecciona una guía para consultar sus datos y generar sus archivos preliminares.</p>
    </div>
  );
}
