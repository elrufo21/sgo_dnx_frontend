import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Document, Page, Text, View, pdf } from "@react-pdf/renderer";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { esES } from "@mui/x-date-pickers/locales";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { FileDown, Search } from "lucide-react";
import DataTable from "@/components/DataTable";
import { TotalsSummary } from "@/components/common/TotalsSummary";
import { HookForm } from "@/components/forms/HookForm";
import { HookFormInput } from "@/components/forms/HookFormInput";
import { HookFormSelect } from "@/components/forms/HookFormSelect";
import { buildApiUrl } from "@/shared/config/api";
import { apiRequest } from "@/shared/helpers/apiRequest";
import { formatDate } from "@/shared/helpers/formatDate";
import { downloadBrowserFile } from "@/shared/helpers/downloadBrowserFile";
import { toast } from "@/shared/ui/toast";

type Row = {
  emision: string;
  documento: string;
  notaId: number;
  concepto: string;
  codigo: string;
  cliente: string;
  total: number;
  usuario: string;
};
type Report = { items: Row[]; conceptos: string[] };
type Filters = {
  concepto: string;
  busqueda: string;
  desde: string;
  hasta: string;
};
type Query = Pick<Filters, "concepto" | "desde" | "hasta">;
const money = (n: number) =>
  Number(n).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const initialQuery = (): Query => ({
  concepto: "PUNTOS A ICA",
  desde: dayjs().startOf("month").format("YYYY-MM-DD"),
  hasta: dayjs().endOf("month").format("YYYY-MM-DD"),
});
const columns: ColumnDef<Row, unknown>[] = [
  {
    accessorKey: "emision",
    header: "Emisión",
    cell: ({ row }) => formatDate(row.original.emision),
  },
  { accessorKey: "documento", header: "Documento" },
  { accessorKey: "notaId", header: "Nota ID" },
  { accessorKey: "concepto", header: "Concepto OBS" },
  { accessorKey: "codigo", header: "Código" },
  { accessorKey: "cliente", header: "Cliente" },
  {
    accessorKey: "total",
    header: "Total",
    cell: ({ row }) => money(row.original.total),
    meta: { align: "right" },
  },
  { accessorKey: "usuario", header: "Usuario" },
];

async function fetchReport(query: Query): Promise<Report> {
  const response = await apiRequest<Report, unknown, null>({
    url: buildApiUrl(`/ObsConceptReport?${new URLSearchParams(query)}`),
    fallback: null,
  });
  if (
    !response ||
    !Array.isArray(response.items) ||
    !Array.isArray(response.conceptos)
  )
    throw new Error(
      "No se pudo consultar el reporte. Verifica la conexión y el procedimiento web.",
    );
  return response;
}

export default function UncapturedSalesReportPage() {
  const [applied, setApplied] = useState<Query>(initialQuery);
  const form = useForm<Filters>({
    defaultValues: { ...applied, busqueda: "" },
  });
  const busqueda = useWatch({ control: form.control, name: "busqueda" });
  const desde = useWatch({ control: form.control, name: "desde" });
  const hasta = useWatch({ control: form.control, name: "hasta" });
  const report = useQuery({
    queryKey: ["obs-concept-report", applied],
    queryFn: () => fetchReport(applied),
    refetchOnWindowFocus: false,
  });
  const options = useMemo(() => {
    const fixed = [
      "VENTA LIBRE",
      "POR PASAR AL OBS",
      "FACTURA MANUAL",
      "PUNTOS A ICA",
    ];
    return [
      ...new Set([
        ...fixed,
        applied.concepto,
        ...(report.data?.conceptos ?? []),
      ]),
    ]
      .filter(
        (value) =>
          ![
            "POR PASAR",
            "POR PASAR (REGISTRO)",
            "LIQUIDACON DE PAGO",
            "LIQUIDACION DE PAGO",
          ].includes(
            value
              .trim()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toUpperCase(),
          ),
      )
      .map((value) => ({ value, label: value }));
  }, [applied.concepto, report.data?.conceptos]);
  const rows = useMemo(() => {
    const query = busqueda.trim().toLocaleLowerCase();
    return (report.data?.items ?? []).filter((row) =>
      [
        formatDate(row.emision),
        row.documento,
        row.notaId,
        row.concepto,
        row.codigo,
        row.cliente,
        money(row.total),
        row.usuario,
      ].some((value) =>
        String(value ?? "")
          .toLocaleLowerCase()
          .includes(query),
      ),
    );
  }, [report.data, busqueda]);
  const total = useMemo(
    () => rows.reduce((sum, row) => sum + row.total, 0),
    [rows],
  );
  const search = (query: Query) => {
    if (!query.desde || !query.hasta || query.desde > query.hasta) {
      toast.error("Selecciona un rango de fechas válido.");
      return;
    }
    if (
      query.desde === applied.desde &&
      query.hasta === applied.hasta &&
      query.concepto === applied.concepto
    )
      void report.refetch();
    else setApplied(query);
  };
  const exportPdf = async () => {
    try {
      const blob = await pdf(
        <Document>
          <Page
            size="A4"
            orientation="landscape"
            style={{ padding: 24, fontSize: 8 }}
          >
            <Text style={{ fontSize: 14, marginBottom: 8 }}>
              Ventas que no se capturaron
            </Text>
            <Text style={{ marginBottom: 10 }}>
              {applied.concepto} | {formatDate(applied.desde)} -{" "}
              {formatDate(applied.hasta)}
            </Text>
            <View
              style={{
                flexDirection: "row",
                borderBottomWidth: 1,
                paddingBottom: 4,
                fontWeight: "bold",
              }}
            >
              {[
                "Emisión",
                "Documento",
                "Nota ID",
                "Concepto",
                "Código",
                "Cliente",
                "Total",
                "Usuario",
              ].map((text, i) => (
                <Text
                  key={text}
                  style={{
                    width: [
                      "10%",
                      "13%",
                      "8%",
                      "15%",
                      "10%",
                      "19%",
                      "10%",
                      "15%",
                    ][i],
                  }}
                >
                  {text}
                </Text>
              ))}
            </View>
            {rows.map((row) => (
              <View
                key={row.notaId}
                wrap={false}
                style={{
                  flexDirection: "row",
                  paddingVertical: 3,
                  borderBottomWidth: 0.3,
                }}
              >
                {[
                  formatDate(row.emision),
                  row.documento,
                  String(row.notaId),
                  row.concepto,
                  row.codigo,
                  row.cliente,
                  money(row.total),
                  row.usuario,
                ].map((value, i) => (
                  <Text
                    key={i}
                    style={{
                      width: [
                        "10%",
                        "13%",
                        "8%",
                        "15%",
                        "10%",
                        "19%",
                        "10%",
                        "15%",
                      ][i],
                    }}
                  >
                    {value}
                  </Text>
                ))}
              </View>
            ))}
            <View wrap={false} style={{ marginTop: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text>Ítems: {rows.length}</Text>
              <Text style={{ fontSize: 13, fontWeight: "bold", textAlign: "right" }}>Total S/ {money(total)}</Text>
            </View>
          </Page>
        </Document>,
      ).toBlob();
      await downloadBrowserFile(
        blob,
        `ventas-no-capturadas-${applied.desde}-${applied.hasta}.pdf`,
      );
    } catch {
      toast.error("No se pudo generar el PDF.");
    }
  };
  return (
    <div className="space-y-4 p-2 sm:p-4">
      <HookForm
        methods={form}
        onSubmit={({ concepto, desde: start, hasta: end }) =>
          search({ concepto, desde: start, hasta: end })
        }
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 w-full sm:w-auto sm:min-w-60 sm:flex-1">
            <HookFormInput<Filters>
              name="busqueda"
              label="Buscar"
              placeholder="Buscar en el reporte"
            />
          </div>
          <div className="w-full sm:w-56">
            <HookFormSelect<Filters>
              name="concepto"
              label="Filtrar por"
              options={options}
              onChange={(event) => {
                form.setValue("busqueda", "");
                search({ concepto: event.target.value, desde, hasta });
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => void exportPdf()}
            disabled={report.isFetching || report.isError || rows.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 disabled:opacity-50"
          >
            <FileDown size={16} />
            Exportar PDF
          </button>
          <LocalizationProvider
            dateAdapter={AdapterDayjs}
            adapterLocale="es"
            localeText={
              esES.components.MuiLocalizationProvider.defaultProps.localeText
            }
          >
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              Fecha inicio
              <DatePicker
                format="DD/MM/YYYY"
                value={desde ? dayjs(desde) : null}
                onChange={(value) =>
                  form.setValue(
                    "desde",
                    value?.isValid() ? value.format("YYYY-MM-DD") : "",
                  )
                }
                slotProps={{ textField: { size: "small", sx: { width: 165 } } }}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              Fecha fin
              <DatePicker
                format="DD/MM/YYYY"
                value={hasta ? dayjs(hasta) : null}
                onChange={(value) =>
                  form.setValue(
                    "hasta",
                    value?.isValid() ? value.format("YYYY-MM-DD") : "",
                  )
                }
                onAccept={(value) => {
                  const end = value?.isValid()
                    ? value.format("YYYY-MM-DD")
                    : "";
                  form.setValue("hasta", end);
                  if (end)
                    search({
                      concepto: form.getValues("concepto"),
                      desde: form.getValues("desde"),
                      hasta: end,
                    });
                }}
                slotProps={{ textField: { size: "small", sx: { width: 165 } } }}
              />
            </label>
          </LocalizationProvider>
          <button
            type="submit"
            disabled={report.isFetching}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Search size={16} />
            Buscar
          </button>
        </div>
      </HookForm>
      {report.isError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {report.error instanceof Error
            ? report.error.message
            : "No se pudo consultar el reporte."}
        </div>
      )}
      <DataTable<Row>
        columns={columns}
        data={rows}
        showSearch={false}
        persistPageSize={false}
        isLoading={report.isFetching}
        emptyMessage={
          report.isError
            ? "No se pudo cargar el reporte."
            : "No hay registros para el rango y concepto seleccionados."
        }
        footerContent={
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full sm:min-w-0 sm:flex-1">
              <TotalsSummary
                items={[
                  {
                    label: "Total S/",
                    value: report.isError ? "—" : money(total),
                  },
                ]}
              />
            </div>
          </div>
        }
      />
    </div>
  );
}
