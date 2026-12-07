import DataTable from "@/components/DataTable";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { esES } from "@mui/x-date-pickers/locales";
import type { Dayjs } from "dayjs";
import "dayjs/locale/es";
import { buildApiUrl } from "@/shared/config/api";
import { apiRequest } from "@/shared/helpers/apiRequest";
import { toast } from "@/shared/ui/toast";
import type { ColumnDef } from "@tanstack/react-table";
import { isAxiosError } from "axios";
import { Plus, RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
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
  const [dateFrom, setDateFrom] = useState<Dayjs | null>(null);
  const [dateTo, setDateTo] = useState<Dayjs | null>(null);
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const filteredRows = useMemo(() => rows.filter((row) => {
    const date = row.fechaTraslado?.slice(0, 10) ?? "";
    return (!dateRange.from || date >= dateRange.from) && (!dateRange.to || date <= dateRange.to);
  }), [rows, dateRange]);
  const applyDateRange = () => {
    if ((dateFrom && !dateFrom.isValid()) || (dateTo && !dateTo.isValid()) ||
        (dateFrom && dateTo && dateFrom.startOf("day").isAfter(dateTo.startOf("day")))) {
      toast.error("Ingresa un rango de fechas válido.");
      return;
    }
    setDateRange({ from: dateFrom?.format("YYYY-MM-DD") ?? "", to: dateTo?.format("YYYY-MM-DD") ?? "" });
  };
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
      <DataTable columns={columns} data={filteredRows} isLoading={loading} initialPageSize={50} persistPageSize={false}
        toolbarLayout="filters-inline" isolatedSearch tableMaxHeight="60vh" searchPlaceholder="Buscar en la tabla..."
        filterKeys={["documento", "destinatario", "estado"]}
        toolbarAction={<div className="flex items-center gap-2">
          <button type="button" onClick={() => navigate("/sales/delivery-guide/new")} title="Nueva guía" aria-label="Nueva guía" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B23636] text-white shadow-sm transition-colors hover:bg-[#96312a]"><Plus className="h-5 w-5" /></button>
        </div>}
        renderFilters={
          <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es" localeText={esES.components.MuiLocalizationProvider.defaultProps.localeText}>
            <div data-table-date-filter className="flex items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
              <label className="flex min-w-[160px] flex-col gap-1 text-xs text-slate-600">
                Fecha Inicio
                <DatePicker format="DD/MM/YY" value={dateFrom} onChange={setDateFrom} slotProps={{ textField: { size: "small", sx: { width: "100%", "& .MuiOutlinedInput-root": { height: 44, borderRadius: "0.5rem", backgroundColor: "#fff" } } } }} />
              </label>
              <label className="flex min-w-[160px] flex-col gap-1 text-xs text-slate-600">
                Fecha Fin
                <DatePicker format="DD/MM/YY" value={dateTo} onChange={setDateTo} slotProps={{ textField: { size: "small", sx: { width: "100%", "& .MuiOutlinedInput-root": { height: 44, borderRadius: "0.5rem", backgroundColor: "#fff" } } } }} />
              </label>
              <button type="button" onClick={applyDateRange} aria-label="Buscar por fechas" title="Buscar por fechas" className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-slate-800 text-white hover:bg-slate-700"><Search className="h-4 w-4" /></button>
              <button type="button" onClick={() => void fetchGuides()} disabled={loading} aria-label="Actualizar guías" title="Actualizar guías" className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw className="h-4 w-4" /></button>
            </div>
          </LocalizationProvider>
        }
        emptyMessage={failed ? "No se pudo cargar el listado. Intenta actualizar." : "No hay guías guardadas."}
        onRowClick={(row) => navigate(`/sales/delivery-guide/${encodeURIComponent(row.serie)}/${row.numero}`)} />
    </div>
  );
}
