import DataTable from "@/components/DataTable";
import { formatDateTime } from "@/shared/helpers/formatDate";
import { getLocalDateISO } from "@/shared/helpers/localDate";
import { toast } from "@/shared/ui/toast";
import { useCashFlowStore } from "@/app/cashFlow/store/cashFlow.store";
import type { CashFlow } from "@/app/cashFlow/types/cashFlow";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { esES } from "@mui/x-date-pickers/locales";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/es";
import { PlusIcon, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";

const formatAmount = (value: number) =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const getCurrentMonthRange = () => {
  const today = new Date();
  return {
    fechaInicio: getLocalDateISO(new Date(today.getFullYear(), today.getMonth(), 1)),
    fechaFin: getLocalDateISO(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
  };
};

const CashFlowList = () => {
  const { flows, totalRows, fetchFlows, loading, error } = useCashFlowStore();
  const navigate = useNavigate();
  const location = useLocation();
  const columnHelper = createColumnHelper<CashFlow>();
  const defaultRange = useMemo(() => getCurrentMonthRange(), []);
  const initialFilters = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [fechaInicio, setFechaInicio] = useState(() => initialFilters.get("fechaInicio") || defaultRange.fechaInicio);
  const [fechaFin, setFechaFin] = useState(() => initialFilters.get("fechaFin") || defaultRange.fechaFin);
  const [requestedRange, setRequestedRange] = useState(() => ({ fechaInicio, fechaFin }));
  const [pagination, setPagination] = useState({ page: 1, pageSize: 50 });
  const [search, setSearch] = useState(() => initialFilters.get("buscar") || "");

  useEffect(() => {
    const filters = new URLSearchParams(location.search);
    filters.set("fechaInicio", fechaInicio);
    filters.set("fechaFin", fechaFin);
    if (search.trim()) filters.set("buscar", search);
    else filters.delete("buscar");
    const nextSearch = filters.toString();
    if (nextSearch !== location.search.slice(1))
      navigate(`${location.pathname}?${nextSearch}`, { replace: true });
  }, [fechaFin, fechaInicio, location.pathname, location.search, navigate, search]);

  const buscar = useCallback((nextFechaInicio = fechaInicio, nextFechaFin = fechaFin) => {
    if (!nextFechaInicio || !nextFechaFin) {
      toast.error("Selecciona fecha inicio y fecha fin.");
      return;
    }
    if (nextFechaInicio > nextFechaFin) {
      toast.error("La fecha inicio no puede ser mayor que la fecha fin.");
      return;
    }
    setPagination((previous) => ({ ...previous, page: 1 }));
    setRequestedRange({ fechaInicio: nextFechaInicio, fechaFin: nextFechaFin });
  }, [fechaFin, fechaInicio]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchFlows({ ...requestedRange, ...pagination, buscar: search });
    }, search.trim() ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchFlows, requestedRange, pagination, search]);

  const columns = [
    columnHelper.display({
      id: "ver",
      header: "Ver",
      cell: ({ row }) => {
        const caja = row.original;
        return (
          <button
            type="button"
            onClick={() => {
              navigate(`/cash_flow_control/view/${caja.id}${location.search}`);
            }}
            title="Ver caja"
            aria-label="Ver caja"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Ver
          </button>
        );
      },
    }),
    columnHelper.accessor("fechaApertura", {
      header: "Fecha Apertura",
      cell: (info) => formatDateTime(info.getValue()) || "-",
    }),
    columnHelper.accessor("fechaCierre", {
      header: "Fecha Cierre",
      cell: (info) => formatDateTime(info.getValue()) || "-",
    }),
    columnHelper.accessor("montoInicial", {
      header: "Monto inic.",
      cell: (info) => formatAmount(info.getValue()),
      meta: { tdClassName: "text-right" },
    }),
    columnHelper.accessor("ingresos", {
      header: "Ingresos",
      cell: (info) => formatAmount(info.getValue()),
      meta: { tdClassName: "text-right" },
    }),
    columnHelper.accessor("salidas", {
      header: "Salidas",
      cell: (info) => formatAmount(info.getValue()),
      meta: { tdClassName: "text-right" },
    }),
    columnHelper.accessor("diferencia", {
      header: "Diferencia",
      cell: (info) => formatAmount(info.getValue()),
      meta: { tdClassName: "text-right" },
    }),
    columnHelper.accessor("encargado", { header: "Encargado" }),
    columnHelper.accessor("estado", {
      header: "Estado",
      cell: (info) => {
        const activa = info.getValue().trim().toUpperCase() === "ACTIVO";
        return (
          <span
            className={`rounded border px-2 py-1 text-xs font-medium ${activa ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-600"}`}
          >
            {activa ? "ABIERTA" : info.getValue() || "-"}
          </span>
        );
      },
    }),
  ] as unknown as ColumnDef<CashFlow, unknown>[];

  return (
    <div className="h-[calc(100dvh-var(--app-shell-header-h)-var(--app-shell-main-py)-var(--app-shell-main-py))] min-h-[28rem] p-3 sm:p-4">
      <DataTable
        columns={columns}
        data={flows}
        isLoading={loading}
        emptyMessage={error ?? "No hay cajas registradas"}
        searchPlaceholder="Buscar caja, encargado o estado..."
        filterKeys={["id", "encargado", "estado"]}
        globalFilterValue={search}
        onGlobalFilterValueChange={(value) => {
          setSearch(value);
          setPagination((previous) => ({ ...previous, page: 1 }));
        }}
        manualFiltering
        totalRows={totalRows}
        initialPageSize={50}
        fillAvailableHeight
        persistPageSize={false}
        paginationPage={pagination.page}
        paginationPageSize={pagination.pageSize}
        onPaginationChange={(page, pageSize) => setPagination({ page, pageSize })}
        toolbarLayout="filters-inline"
        inlineSearchFill
        inlineSearchMaxWidth="36rem"
        renderFilters={
          <LocalizationProvider
            dateAdapter={AdapterDayjs}
            adapterLocale="es"
            localeText={
              esES.components.MuiLocalizationProvider.defaultProps.localeText
            }
          >
            <div data-table-date-filter className="flex w-full flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 desktop:w-auto">
              <label className="flex min-w-[160px] flex-col gap-1 text-xs text-slate-600">
                Fecha Inicio
                <DatePicker
                  format="DD/MM/YY"
                  value={fechaInicio ? dayjs(fechaInicio) : null}
                  onChange={(value: Dayjs | null) =>
                    setFechaInicio(value?.format("YYYY-MM-DD") ?? "")
                  }
                  slotProps={{
                    textField: {
                      size: "small",
                      sx: {
                        width: "100%",
                        "& .MuiOutlinedInput-root": {
                          height: 44,
                          borderRadius: "0.5rem",
                          backgroundColor: "#ffffff",
                        },
                      },
                    },
                  }}
                />
              </label>
              <label className="flex min-w-[160px] flex-col gap-1 text-xs text-slate-600">
                Fecha Fin
                <DatePicker
                  format="DD/MM/YY"
                  value={fechaFin ? dayjs(fechaFin) : null}
                  onChange={(value: Dayjs | null) => {
                    const nextFechaFin = value?.format("YYYY-MM-DD") ?? "";
                    setFechaFin(nextFechaFin);
                    buscar(fechaInicio, nextFechaFin);
                  }}
                  slotProps={{
                    textField: {
                      size: "small",
                      sx: {
                        width: "100%",
                        "& .MuiOutlinedInput-root": {
                          height: 44,
                          borderRadius: "0.5rem",
                          backgroundColor: "#ffffff",
                        },
                      },
                    },
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => buscar()}
                disabled={loading}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
                aria-label="Buscar por fecha"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </LocalizationProvider>
        }
        toolbarAction={
          <button
            type="button"
            onClick={() => navigate(`/cash_flow_control/create${location.search}`)}
            title="Abrir caja"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#B23636] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#96312a]"
          >
            <PlusIcon className="h-5 w-5" />
            Abrir caja
          </button>
        }
      />
    </div>
  );
};

export default CashFlowList;
