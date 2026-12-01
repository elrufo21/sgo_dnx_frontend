import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import type { ColumnDef } from "@tanstack/react-table";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { esES } from "@mui/x-date-pickers/locales";
import { Search } from "lucide-react";
import DataTable from "@/components/DataTable";
import { TotalsSummary } from "@/components/common/TotalsSummary";
import { HookFormSelect } from "@/components/forms/HookFormSelect";
import { buildApiUrl } from "@/shared/config/api";
import { apiRequest } from "@/shared/helpers/apiRequest";
import { resolveMediaUrl } from "@/shared/helpers/resolveMediaUrl";
import { toast } from "@/shared/ui/toast";
import { useDialogStore } from "@/app/store/dialog.store";

type Movement = {
  id: number;
  movimiento: string;
  descripcion: string;
  importe: number;
  encargado: string;
  rutaImagen: string;
  imagenEscritorio: boolean;
};
type Filters = { criterio: string; texto: string; desde: string; hasta: string };
type MovementType = "Salidas" | "Ingresos";

export default function GeneralCashMovementsPage() {
  const [movementType, setMovementType] = useState<MovementType>("Salidas");
  const [rows, setRows] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);
  const openDialog = useDialogStore((state) => state.openDialog);
  const form = useForm<Filters>({
    defaultValues: {
      criterio: "encargado",
      texto: "",
      desde: dayjs().startOf("month").format("YYYY-MM-DD"),
      hasta: dayjs().endOf("month").format("YYYY-MM-DD"),
    },
  });

  const criterio = useWatch({ control: form.control, name: "criterio" });
  const texto = useWatch({ control: form.control, name: "texto" });
  const desde = useWatch({ control: form.control, name: "desde" });
  const hasta = useWatch({ control: form.control, name: "hasta" });
  const load = useCallback(async (desde: string, hasta: string) => {
    if (!desde || !hasta || desde > hasta) {
      toast.error("Ingresa un rango de fechas válido.");
      return;
    }
    const request = ++latestRequest.current;
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ desde, hasta });
    const response = await apiRequest<{ items?: Movement[] }, unknown, null>({
      url: buildApiUrl(`/GeneralCashMovements?${query}`),
      fallback: null,
    });
    if (request !== latestRequest.current) return;
    if (!response || !Array.isArray(response.items)) {
      setRows([]);
      setError("No se pudo consultar los movimientos. Verifica la conexión y el procedimiento web.");
    } else {
      setRows(response.items);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const now = dayjs();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(now.startOf("month").format("YYYY-MM-DD"), now.endOf("month").format("YYYY-MM-DD"));
    return () => { latestRequest.current += 1; };
  }, [load]);

  const viewImage = useCallback(async (row: Movement) => {
    const notifyUnavailable = () => toast.info("No hay imagen disponible para este movimiento.", {
      id: "imagen-movimiento-no-disponible",
      duration: 2500,
    });
    try {
      let url = row.rutaImagen;
      if (row.imagenEscritorio) {
        const response = await apiRequest<Blob, unknown, null>({
          url: buildApiUrl(`/GeneralCashMovements/${row.id}/imagen`),
          config: { responseType: "blob" },
          fallback: null,
        });
        if (!(response instanceof Blob) || !response.type.startsWith("image/")) {
          notifyUnavailable();
          return;
        }
        url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(response);
        });
      }
      if (!url || /(?:^|[\\/])file\.png$/i.test(url)) {
        notifyUnavailable();
        return;
      }
      const imageUrl = resolveMediaUrl(url);
      const available = await new Promise<boolean>((resolve) => {
        const image = new Image();
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
        image.src = imageUrl;
      });
      if (!available) {
        notifyUnavailable();
        return;
      }
      openDialog({
        title: "Comprobante",
        content: <img src={imageUrl} alt="Comprobante del movimiento" className="max-h-[70vh] w-full object-contain" />,
        maxWidth: "md",
        hideCancelButton: true,
      });
    } catch {
      notifyUnavailable();
    }
  }, [openDialog]);

  const visibleRows = useMemo(() => {
    const query = texto.trim().toLocaleLowerCase();
    return rows.filter((row) => row.movimiento.toUpperCase() === (movementType === "Salidas" ? "SALIDA" : "INGRESO") &&
      (!query || row[criterio === "descripcion" ? "descripcion" : "encargado"].toLocaleLowerCase().includes(query)));
  }, [rows, movementType, criterio, texto]);
  const total = useMemo(() => visibleRows.reduce((sum, row) => sum + row.importe, 0), [visibleRows]);
  const columns = useMemo<ColumnDef<Movement, unknown>[]>(() => [
    { accessorKey: "descripcion", header: "Descripción" },
    { accessorKey: "importe", header: "Importe", cell: ({ row }) => row.original.importe.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), meta: { align: "right" } },
    { accessorKey: "encargado", header: "Encargado" },
    { id: "ver", header: "Ver", cell: ({ row }) => <button type="button" onClick={() => void viewImage(row.original)} className="text-sm font-medium text-blue-600 hover:underline">Ver</button> },
  ], [viewImage]);

  return (
    <div className="space-y-4">
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}

      <FormProvider {...form}>
      <DataTable<Movement>
        columns={columns}
        data={visibleRows}
        isLoading={loading}
        toolbarLayout="filters-inline"
        globalFilterValue={texto}
        onGlobalFilterValueChange={(value) => form.setValue("texto", value)}
        searchPlaceholder={criterio === "encargado" ? "Buscar encargado..." : "Buscar descripción..."}
        manualFiltering
        persistPageSize={false}
        toolbarLeading={
          <div className="flex items-center gap-2">
            <div className="flex gap-1" role="tablist" aria-label="Tipo de movimiento">
              {(["Salidas", "Ingresos"] as const).map((type) => (
                <button key={type} type="button" role="tab" aria-selected={movementType === type}
                  onClick={() => setMovementType(type)}
                  className={`h-11 rounded-xl px-3 text-sm font-semibold transition ${movementType === type ? "bg-slate-800 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"}`}>
                  {type}
                </button>
              ))}
            </div>
            <div className="w-40">
              <HookFormSelect<Filters> name="criterio" label="Filtrar por"
                options={[{ value: "encargado", label: "Encargado" }, { value: "descripcion", label: "Descripción" }]}
                onChange={() => form.setValue("texto", "")} />
            </div>
          </div>
        }
        renderFilters={
          <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es" localeText={esES.components.MuiLocalizationProvider.defaultProps.localeText}>
            <div data-table-date-filter className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
              <label className="flex min-w-[160px] flex-col gap-1 text-xs text-slate-600">
                Fecha inicio
                <DatePicker format="DD/MM/YY" value={desde ? dayjs(desde) : null}
                  onChange={(value) => form.setValue("desde", value?.isValid() ? value.format("YYYY-MM-DD") : "")}
                  slotProps={{ textField: { size: "small", sx: { width: "100%", "& .MuiOutlinedInput-root": { height: 44, borderRadius: "0.5rem", backgroundColor: "#fff" } } } }} />
              </label>
              <label className="flex min-w-[160px] flex-col gap-1 text-xs text-slate-600">
                Fecha fin
                <DatePicker format="DD/MM/YY" value={hasta ? dayjs(hasta) : null}
                  onChange={(value) => form.setValue("hasta", value?.isValid() ? value.format("YYYY-MM-DD") : "")}
                  onAccept={(value) => { const end = value?.isValid() ? value.format("YYYY-MM-DD") : ""; form.setValue("hasta", end); if (end) void load(form.getValues("desde"), end); }}
                  slotProps={{ textField: { size: "small", sx: { width: "100%", "& .MuiOutlinedInput-root": { height: 44, borderRadius: "0.5rem", backgroundColor: "#fff" } } } }} />
              </label>
              <button type="button" onClick={() => void load(form.getValues("desde"), form.getValues("hasta"))} disabled={loading} aria-label="Buscar por fecha" title="Buscar" className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-white transition-colors hover:bg-slate-700 disabled:opacity-50"><Search className="h-4 w-4" /></button>
            </div>
          </LocalizationProvider>
        }
        emptyMessage={error || `No hay ${movementType.toLowerCase()} en el rango seleccionado.`}
        footerContent={<TotalsSummary items={[
          { label: "Ítems", value: error ? "—" : visibleRows.length },
          { label: "Total S/", value: error ? "—" : total.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) },
        ]} />}
      />
      </FormProvider>
    </div>
  );
}
