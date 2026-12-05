import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

export type DeliveryGuideItem = {
  productId?: number;
  description: string;
  code: string;
  sunatCode: string;
  gtin: string;
  quantity: string;
  unit: string;
};

export type DeliveryGuideValues = {
  transferCase: "" | "sameCompany" | "other";
  serie: string;
  number: string;
  deliveryDate: string;
  emissionTime: string;
  reason: string;
  reasonDescription: string;
  recipient: string;
  recipientDocument: string;
  recipientSameAsSender: "" | "SI" | "NO";
  departure: string;
  departureDepartment: string;
  departureProvince: string;
  departureDistrict: string;
  departureDetail: string;
  departureUbigeo: string;
  arrival: string;
  arrivalDepartment: string;
  arrivalProvince: string;
  arrivalDistrict: string;
  arrivalDetail: string;
  arrivalUbigeo: string;
  transportMode: string;
  transshipment: string;
  m1Vehicle: string;
  vehiclePlate: string;
  driverDocument: string;
  grossWeight: string;
  weightUnit: string;
  items: DeliveryGuideItem[];
};

type DeliveryGuidePdfProps = {
  values: DeliveryGuideValues;
  company: { name?: string; ruc?: string };
  qrBase64?: string;
};

const text = (value: unknown, fallback = "-") =>
  String(value ?? "").trim() || fallback;

const upper = (value: unknown, fallback = "-") => text(value, fallback).toUpperCase();

const date = (value: string) => {
  const parts = value.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : text(value);
};

const formatTime = (value: string) => {
  const [hour, minute] = value.split(":");
  if (!hour || !minute) return text(value);
  const hours = Number(hour);
  return `${String(hours % 12 || 12).padStart(2, "0")}:${minute} ${hours < 12 ? "AM" : "PM"}`;
};

const styles = StyleSheet.create({
  page: { paddingHorizontal: 18, paddingTop: 20, paddingBottom: 34, fontFamily: "Helvetica", fontSize: 9, color: "#151515" },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 14, marginBottom: 20 },
  qr: { width: 72, height: 72, marginTop: 10 },
  company: { flex: 1, minHeight: 92, justifyContent: "space-between", paddingVertical: 2 },
  companyName: { fontSize: 15 },
  documentBox: { width: 204, flexShrink: 0, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 6 },
  documentText: { fontFamily: "Helvetica-Bold", fontSize: 10, color: "#151515", textAlign: "center" },
  columns: { flexDirection: "row", gap: 18, marginBottom: 10 },
  column: { flex: 1, gap: 10 },
  label: { fontWeight: "bold" },
  addresses: { gap: 14 },
  address: { flexDirection: "row", gap: 6 },
  addressLabel: { width: 72, fontWeight: "bold" },
  addressValue: { flex: 1 },
  section: { fontWeight: "bold", marginTop: 10, marginBottom: 8 },
  row: { flexDirection: "row", borderLeftWidth: 0.5, borderBottomWidth: 0.5 },
  tableHeader: { backgroundColor: "#d8d8d8", borderTopWidth: 0.5 },
  shaded: { backgroundColor: "#f1f1f1" },
  cell: { borderRightWidth: 0.5, paddingHorizontal: 3, paddingVertical: 3, justifyContent: "center" },
  columnTitle: { fontSize: 8, textAlign: "center" },
  item: { fontSize: 8 },
  centered: { textAlign: "center" },
  right: { textAlign: "right" },
  summary: { gap: 9, marginTop: 10 },
  footer: { position: "absolute", bottom: 13, left: 18, right: 18, fontSize: 8, color: "#555", textAlign: "center" },
});

const columns = [
  ["N°", "3.5%"],
  ["Bien\nnormalizado", "9%"],
  ["Código de bien", "8%"],
  ["Código producto SUNAT", "8.5%"],
  ["Partida arancelaria", "9.5%"],
  ["Código GTIN", "7.5%"],
  ["Descripción detallada", "35%"],
  ["Unidad de medida", "9%"],
  ["Cantidad", "10%"],
] as const;

const reasonLabel: Record<string, string> = { "04": "TRASLADO ENTRE ESTABLECIMIENTOS", "13": "OTROS" };
const quantityFormat = new Intl.NumberFormat("en-US", { useGrouping: false, minimumFractionDigits: 2, maximumFractionDigits: 3 });

function Field({ label, value }: { label: string; value: string }) {
  return <Text><Text style={styles.label}>{label}: </Text>{value}</Text>;
}

export function DeliveryGuidePdf({ values, company, qrBase64 }: DeliveryGuidePdfProps) {
  const documentNumber = `${upper(values.serie)}-${text(values.number).padStart(8, "0")}`;
  const recipientType = text(values.recipientDocument).length === 11 ?
    "REGISTRO ÚNICO DE CONTRIBUYENTES" : "DOCUMENTO NACIONAL DE IDENTIDAD";

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} wrap={false}>
          {qrBase64 ? <Image src={qrBase64} style={styles.qr} /> : null}
          <View style={styles.company}>
            <Text style={styles.companyName}>{upper(company.name)}</Text>
            <Field label="Fecha y hora de emisión" value={`${date(values.deliveryDate)} ${formatTime(values.emissionTime)}`} />
          </View>
          <View style={styles.documentBox}>
            <Text style={styles.documentText}>
              {[`RUC N° ${text(company.ruc)}`, "GUÍA DE REMISIÓN ELECTRÓNICA", "REMITENTE", `N° ${documentNumber}`].join("\n")}
            </Text>
          </View>
        </View>

        <View style={styles.columns} wrap={false}>
          <View style={styles.column}>
            <Field label="Fecha de inicio de traslado" value={date(values.deliveryDate)} />
            <Field label="Motivo de traslado" value={reasonLabel[values.reason] ?? upper(values.reason)} />
            {values.reasonDescription?.trim() && <Field label="Descripción del motivo" value={upper(values.reasonDescription)} />}
          </View>
          <View style={[styles.column, styles.addresses]}>
            <View style={styles.address}><Text style={styles.addressLabel}>Punto de partida</Text><Text style={styles.addressValue}>{text(values.departure)}</Text></View>
            <View style={styles.address}><Text style={styles.addressLabel}>Punto de llegada</Text><Text style={styles.addressValue}>{text(values.arrival)}</Text></View>
          </View>
        </View>

        <Field label="Datos del destinatario" value={`${upper(values.recipient)} - ${recipientType} N° ${text(values.recipientDocument)}`} />
        <View wrap={false} minPresenceAhead={18}>
          <Text style={styles.section}>Bienes por transportar</Text>
          <View style={[styles.row, styles.tableHeader]}>
            {columns.map(([label, width]) => (
              <View key={label} style={[styles.cell, { width }]}><Text style={styles.columnTitle}>{label}</Text></View>
            ))}
          </View>
        </View>
        {values.items.map((item, index) => {
          const cells = [
            String(index + 1), "NO", text(item.code, ""), text(item.sunatCode, ""), "",
            text(item.gtin, ""), text(item.description), upper(item.unit), quantityFormat.format(Number(item.quantity)),
          ];
          return (
            <View key={index} style={index % 2 === 0 ? [styles.row, styles.shaded] : styles.row} wrap={false}>
              {cells.map((value, cellIndex) => (
                <View key={columns[cellIndex][0]} style={[styles.cell, { width: columns[cellIndex][1] }]}>
                  <Text style={[styles.item, cellIndex === 8 ? styles.right : cellIndex === 6 ? {} : styles.centered]}>{value}</Text>
                </View>
              ))}
            </View>
          );
        })}

        <View style={styles.summary} wrap={false}>
          <Field label="Unidad de medida del peso bruto" value={upper(values.weightUnit)} />
          <Field label="Peso bruto total de la carga" value={text(values.grossWeight)} />
          <Text style={styles.label}>Datos del traslado</Text>
          <Field label="Modalidad de traslado" value={values.transportMode === "02" ? "Privado" : text(values.transportMode)} />
          <Field label="Indicador de transbordo programado" value={upper(values.transshipment)} />
          <Field label="Indicador de traslado en vehículos de categoría M1 o L" value={upper(values.m1Vehicle)} />
          {!!values.vehiclePlate?.trim() && <Field label="Placa del vehículo" value={upper(values.vehiclePlate)} />}
          {values.m1Vehicle !== "SI" && !!values.driverDocument?.trim() && <Field label="DNI del conductor" value={text(values.driverDocument)} />}
        </View>
        <Text fixed style={styles.footer}>BORRADOR SIN VALOR TRIBUTARIO</Text>
      </Page>
    </Document>
  );
}
