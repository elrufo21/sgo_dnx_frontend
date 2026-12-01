import { downloadBrowserFile } from "@/shared/helpers/downloadBrowserFile";
import DataTable from "@/components/DataTable";
import { BlockingSpinner } from "@/components/common/BlockingSpinner";
import { BackArrowButton } from "@/components/common/BackArrowButton";
import { TotalsSummary } from "@/components/common/TotalsSummary";
import { buildApiUrl } from "@/shared/config/api";
import { apiRequest } from "@/shared/helpers/apiRequest";
import { formatDate } from "@/shared/helpers/formatDate";
import { toast } from "@/shared/ui/toast";
import { useAuthStore } from "@/app/auth/store/auth.store";
import { hasPermission } from "@/shared/security/permissions";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import { Workbook } from "exceljs";
import { FileSpreadsheet, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

type InvoiceDispatchRow = {
  docuId: number;
  notaId: number | null;
  comprobante: string;
  fechaEmision: string;
  cliente: string;
  documentoCliente: string;
  total: number;
  estado: string;
  estadoSunat: string;
  codigoSunat: string;
  mensajeSunat: string;
};

const columnHelper = createColumnHelper<InvoiceDispatchRow>();
const PAGE_SIZE = 200;

const safeText = (value: unknown, fallback = "") => {
  const text = String(value ?? "").trim();
  return text || fallback;
};

const safeNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const parseArrayResponse = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  const record = payload as Record<string, unknown>;
  const candidate = Object.values(record).find(Array.isArray);
  return Array.isArray(candidate) ? candidate : [];
};

const mapInvoice = (item: unknown): InvoiceDispatchRow => {
  const row = (item ?? {}) as Record<string, unknown>;
  const serie = safeText(row.serie ?? row.docuSerie ?? row.DocuSerie);
  const numero = safeText(row.numero ?? row.docuNumero ?? row.DocuNumero);
  const comprobante =
    safeText(row.nroComprobante ?? row.NroComprobante) ||
    (serie && numero ? `${serie}-${numero}` : "-");
  const ruc = safeText(row.clienteRuc ?? row.ClienteRuc);
  const dni = safeText(row.clienteDni ?? row.ClienteDni);

  return {
    docuId: safeNumber(row.docuId ?? row.DocuId),
    notaId:
      row.notaId === null || row.NotaId === null
        ? null
        : safeNumber(row.notaId ?? row.NotaId) || null,
    comprobante,
    fechaEmision: safeText(row.fechaEmision ?? row.FechaEmision, "-"),
    cliente: safeText(row.clienteRazon ?? row.ClienteRazon, "-"),
    documentoCliente: ruc || dni || "-",
    total: safeNumber(row.total ?? row.Total),
    estado: safeText(row.docuEstado ?? row.DocuEstado, "-"),
    estadoSunat: safeText(row.estadoSunat ?? row.EstadoSunat, "PENDIENTE"),
    codigoSunat: safeText(row.codigoSunat ?? row.CodigoSunat),
    mensajeSunat: safeText(row.mensajeSunat ?? row.MensajeSunat),
  };
};

const formatMoney = (value: number) =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const estadoBadgeClass = (value: string) => {
  const normalized = value.toUpperCase();
  if (normalized.includes("RECHAZ")) return "border-red-200 bg-red-100 text-red-700";
  if (normalized.includes("PEND")) return "border-amber-200 bg-amber-100 text-amber-700";
  if (normalized.includes("ENVI") || normalized.includes("ACEPT")) {
    return "border-emerald-200 bg-emerald-100 text-emerald-700";
  }
  return "border-slate-200 bg-slate-100 text-slate-700";
};

export default function InvoiceDispatchPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const estadoSunat = "PENDIENTE";
  const [rows, setRows] = useState<InvoiceDispatchRow[]>([]);
  const [visibleRows, setVisibleRows] = useState<InvoiceDispatchRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const loadInvoices = useCallback(
    async () => {
      setLoading(true);
      setLoadError("");
      try {
        const allRows: InvoiceDispatchRow[] = [];
        const companyId = safeNumber(user?.companyId);
        if (companyId <= 0) throw new Error("No se pudo identificar la compañía de la sesión.");
        for (let page = 1; ; page += 1) {
          const query = new URLSearchParams({
            soloServicio: "false",
            pendientesOse: "true",
            page: String(page),
            pageSize: String(PAGE_SIZE),
          });
          query.set("companiaId", String(companyId));
          query.set("estadoSunat", estadoSunat);

          const response = await apiRequest<unknown>({
            url: buildApiUrl(`/Nota/facturas-servicio?${query.toString()}`),
            method: "GET",
            config: { timeout: 20000 },
          });
          if (!response || typeof response !== "object" || !Array.isArray((response as { items?: unknown[] }).items)) {
            throw new Error("No se pudo cargar una página de documentos pendientes de OSE.");
          }
          const pageRows = parseArrayResponse(response).map(mapInvoice);
          allRows.push(...pageRows);
          if (pageRows.length < PAGE_SIZE) break;
        }

        setRows(
          allRows.sort(
            (left, right) =>
              left.docuId - right.docuId ||
              left.comprobante.localeCompare(right.comprobante, undefined, {
                numeric: true,
              }),
          ),
        );
      } catch (error) {
        console.error("Error cargando facturas OSE", error);
        setRows([]);
        const message = error instanceof Error ? error.message : "No se pudo cargar facturas pendientes.";
        setLoadError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    },
    [user?.companyId],
  );

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  const totals = useMemo(
    () =>
      visibleRows.reduce(
        (acc, row) => {
          acc.count += 1;
          acc.total += row.total;
          return acc;
        },
        { count: 0, total: 0 },
      ),
    [visibleRows],
  );

  const exportExcel = useCallback(async () => {
    if (!rows.length) {
      toast.info("No hay pendientes para exportar en Excel.");
      return;
    }

    const workbook = new Workbook();
    workbook.creator = "SGO";
    const worksheet = workbook.addWorksheet("Pendientes OSE", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    worksheet.columns = [
      { header: "Comprobante", key: "comprobante", width: 20 },
      { header: "Fecha", key: "fechaEmision", width: 18 },
      { header: "Cliente", key: "cliente", width: 38 },
      { header: "RUC/DNI", key: "documentoCliente", width: 16 },
      { header: "Total", key: "total", width: 14 },
      { header: "Estado", key: "estado", width: 16 },
      { header: "SUNAT", key: "estadoSunat", width: 14 },
      { header: "Código", key: "codigoSunat", width: 14 },
      { header: "Mensaje", key: "mensajeSunat", width: 42 },
    ];
    worksheet.getColumn("total").numFmt = "#,##0.00";
    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "B23636" },
    };
    rows.forEach((row) => worksheet.addRow(row));

    const buffer = await workbook.xlsx.writeBuffer();
    if (!await downloadBrowserFile(new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }), "pendientes-ose.xlsx")) return;
    toast.success("Excel generado correctamente.");
  }, [rows]);

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: "ver",
        header: "Ver",
        cell: ({ row }) => {
          const noteId = row.original.notaId;
          return noteId ? (
            <button
              type="button"
              className="text-sm font-medium text-blue-600 hover:underline"
              onClick={() => {
                navigate(`/sales/html_capture/${noteId}`, {
                  state: {
                    invoiceDispatch: {
                      docuId: row.original.docuId,
                      estadoSunat: row.original.estadoSunat,
                    },
                  },
                });
              }}
            >
              Ver
            </button>
          ) : (
            <span className="text-xs text-amber-700" title="El comprobante no tiene una venta asociada para reconstruir el envío">Sin venta asociada</span>
          );
        },
      }),
      columnHelper.accessor("comprobante", {
        header: "Comprobante",
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor("fechaEmision", {
        header: "Fecha",
        cell: (info) => formatDate(info.getValue()) || info.getValue() || "-",
      }),
      columnHelper.accessor("cliente", {
        header: "Cliente",
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor("documentoCliente", {
        header: "RUC/DNI",
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor("total", {
        header: "Total",
        cell: (info) => formatMoney(info.getValue()),
        meta: { align: "right", tdClassName: "text-right" },
      }),
      columnHelper.accessor("estado", {
        header: "Estado",
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor("estadoSunat", {
        header: "SUNAT",
        cell: (info) => {
          const value = safeText(info.getValue(), "-");
          return (
            <span
              className={`inline-flex rounded-full border px-2 py-1 text-xs font-semibold ${estadoBadgeClass(value)}`}
            >
              {value}
            </span>
          );
        },
      }),
      columnHelper.accessor("codigoSunat", {
        header: "Codigo",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("mensajeSunat", {
        header: "Mensaje",
        cell: (info) => (
          <span className="line-clamp-2 min-w-52">{info.getValue() || "-"}</span>
        ),
      }),
    ] as ColumnDef<InvoiceDispatchRow, unknown>[],
    [navigate],
  );

  return (
    <div className="space-y-4 p-3 sm:p-4">
      <BlockingSpinner
        show={loading}
        text="Cargando documentos pendientes de envío..."
      />
      {!hasPermission(user, "VENTAS.CAPTURAR") && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">Para abrir y reenviar comprobantes necesitas el permiso Captura de ventas.</p>
      )}
      {loadError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>}
      <DataTable
        data={rows}
        columns={columns}
        isLoading={loading}
        toolbarLayout="filters-inline"
        searchPlaceholder="Buscar comprobante, cliente o estado..."
        filterKeys={["comprobante", "fechaEmision", "cliente", "documentoCliente", "estado", "estadoSunat", "codigoSunat", "mensajeSunat"]}
        onFilteredDataChange={setVisibleRows}
        toolbarLeading={<BackArrowButton fallbackTo="/accounting" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100" />}
        toolbarAction={
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void loadInvoices()} disabled={loading} title="Actualizar" aria-label="Actualizar" className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-white transition-colors hover:bg-slate-700 disabled:opacity-50">
              <RefreshCw className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => void exportExcel()} disabled={loading || !rows.length} title="Exportar a Excel" aria-label="Exportar a Excel" className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white transition-colors hover:bg-emerald-700 disabled:opacity-50">
              <FileSpreadsheet className="h-4 w-4" />
            </button>
          </div>
        }
        emptyMessage={loadError ? "No se pudieron consultar los pendientes." : "No hay facturas ni notas de crédito pendientes de envío a OSE."}
        initialPageSize={50}
        tableMaxHeight="68vh"
        footerContent={<TotalsSummary items={[
          { label: "Pendientes OSE", value: loadError ? "—" : totals.count },
          { label: "Total S/", value: loadError ? "—" : formatMoney(totals.total) },
        ]} />}
      />
    </div>
  );
}
