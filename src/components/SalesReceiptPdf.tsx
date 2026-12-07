import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { PosCartItem } from "@/app/pos/types/pos";
import { numberToWords } from "@/shared/helpers/numberToWords";

export type SalesReceiptData = {
  type: "01" | "03";
  number: string;
  noteId: number;
  date: string;
  dateISO: string;
  time?: string;
  dueDate?: string;
  company: { name: string; title?: string; ruc: string; address: string; phone?: string };
  customer: { name: string; address: string; document: string };
  condition?: string;
  payment?: string;
  bank?: string;
  member?: string;
  transaction?: string;
  guide?: string;
  items: PosCartItem[];
  taxable: number;
  discount: number;
  igv: number;
  total: number;
  icbper?: number;
  exempt?: number;
  free?: number;
  hash?: string;
  resolution?: string;
  contactEmail?: string;
  consultationUrl?: string;
};

const styles = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 8, color: "#000", paddingBottom: 9 },
  row: { flexDirection: "row" },
  bold: { fontFamily: "Helvetica-Bold" },
  centered: { textAlign: "center" },
  right: { textAlign: "right" },
  box: { borderWidth: 1.35, borderColor: "#000" },
  customerLine: { fontSize: 8, lineHeight: 1.2 },
});

const columns = {
  invoice: [30, 66, 215, 52, 52, 52, 52, 52],
  receipt: [20.5, 48.8, 256.7, 48.8, 51.3, 48.8, 48.8, 51.3],
};
const termsWidths = [64, 69, 90, 50, 83, 148, 67];
const money = (value: number) => value.toLocaleString("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const display = (value?: string) => value?.trim() || " ";
const phoneLine = (address: string, phone?: string) =>
  [address, phone && !/tel[eéf]*\s*:/i.test(address) ? `Telef: ${phone}` : ""].filter(Boolean).join(" ");

function Header({ data, invoice, logo }: { data: SalesReceiptData; invoice: boolean; logo?: string }) {
  const title = data.company.title || data.company.name;
  const address = phoneLine(data.company.address, data.company.phone);
  return (
    <View style={{ height: invoice ? 139.2 : 82, width: invoice ? undefined : 578, position: "relative" }}>
      {invoice && logo && <Image src={logo} style={{ position: "absolute", left: 8, top: 22, width: 85, height: 70, objectFit: "fill" }} />}
      <View style={{ position: "absolute", left: invoice ? 70 : 4, top: invoice ? 69 : 17, width: invoice ? 340 : 396 }}>
        <Text style={[styles.bold, { fontSize: 14, textAlign: invoice ? "center" : "left" }]}>{title.toUpperCase()}</Text>
        <Text style={{ fontSize: invoice ? 8 : 9, marginTop: invoice ? 0 : 3, lineHeight: invoice ? 1.2 : 1.5, textAlign: invoice ? "center" : "left" }}>De: {data.company.name}</Text>
        <Text style={{ fontSize: invoice ? 8 : 9, fontFamily: invoice ? "Helvetica-Bold" : "Helvetica", lineHeight: 1.2, textAlign: invoice ? "center" : "left" }}>{address}</Text>
      </View>
      <View style={[styles.box, styles.centered, {
        position: "absolute", left: invoice ? 415 : 405, top: invoice ? 28.6 : 18.6,
        width: invoice ? 154 : 173, height: invoice ? 96.4 : 62,
        paddingTop: invoice ? 34 : 5, borderWidth: invoice ? 1.5 : 0.65,
        fontSize: invoice ? 10 : 11, fontFamily: invoice ? "Helvetica" : "Helvetica-Bold",
        lineHeight: invoice ? 1.2 : 1.5,
      }]}>
        <Text>RUC: {data.company.ruc}</Text>
        <Text>{invoice ? "FACTURA ELECTRÓNICA" : "BOLETA ELECTRÓNICA"}</Text>
        <Text style={invoice ? {} : { marginTop: 7, paddingLeft: 8, textAlign: "left", fontSize: 12 }}>Nro. {invoice ? "" : "  "}{data.number}</Text>
        {!invoice && <View style={{ position: "absolute", top: 0, right: 0, width: 0.65, height: 62, backgroundColor: "#555" }} />}
      </View>
    </View>
  );
}

function Customer({ data, invoice }: { data: SalesReceiptData; invoice: boolean }) {
  if (invoice) {
    return (
      <View style={[styles.row, styles.box, { marginBottom: 4, minHeight: 36.5 }]}>
        <View style={{ width: 455, paddingHorizontal: 4, paddingVertical: 2.5 }}>
          <Text style={styles.customerLine}>Señor(es): {data.customer.name}</Text>
          <Text style={styles.customerLine}>Dirección: {data.customer.address}</Text>
          <Text style={styles.customerLine}>R.U.C.:     {data.customer.document}</Text>
        </View>
        <View style={{ flex: 1, borderLeftWidth: 1.35, paddingHorizontal: 4, paddingVertical: 2.5 }}>
          {[
            ["Fecha Emisión:", data.date],
            ["Fecha Venc:", data.dueDate],
            ["Hora Emisión:", data.time],
          ].map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={[styles.customerLine, { width: 61 }]}>{label}</Text>
              <Text style={styles.customerLine}>{value || " "}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }
  const rows = [
    ["Fecha de Emisión:", data.date], ["Forma Pago:", data.condition || data.payment],
    ["Señor(es):", data.customer.name], ["Dirección:", data.customer.address],
    [data.customer.document.length === 11 ? "R.U.C.:" : "D.N.I.:", data.customer.document], ["Moneda:", "SOLES"],
  ];
  return (
    <View style={{ paddingHorizontal: 2, marginBottom: 12, fontSize: 9 }}>
      {rows.map(([label, value], index) => (
        <View key={label} style={[styles.row, { minHeight: 13.5 }]}>
          <Text style={{ width: 102 }}>{label}</Text>
          <Text style={{ width: 272 }}>{display(value)}</Text>
          {index === rows.length - 1 && <Text>Nro. de Membresía:  {display(data.member)}</Text>}
        </View>
      ))}
    </View>
  );
}

function Terms({ data }: { data: SalesReceiptData }) {
  const labels = ["Condición", "Forma Pago", "Entidad Bancaria", "Moneda", "Nro Membresía", "Nro Transacción", "G.Remisión"];
  const values = [data.condition, data.payment, data.bank, "SOLES", data.member, data.transaction, data.guide];
  return (
    <View style={[styles.row, styles.box, { marginBottom: 3.5 }]}>
      {labels.map((label, index) => (
        <View key={label} style={{ width: termsWidths[index], flexShrink: 1, borderRightWidth: index < labels.length - 1 ? 1.35 : 0 }}>
          <Text style={{ minHeight: 16, borderBottomWidth: 1.35, paddingHorizontal: 5, paddingTop: 2.5 }}>{label}</Text>
          <Text style={{ minHeight: 15, paddingHorizontal: 5, paddingTop: 2.5 }}>{display(values[index])}</Text>
        </View>
      ))}
    </View>
  );
}

function ProductTable({ items, invoice, offset, minHeight }: {
  items: PosCartItem[]; invoice: boolean; offset: number; minHeight?: number;
}) {
  const widths = invoice ? columns.invoice : columns.receipt;
  const headings = ["N°", "CÓDIGO", "DESCRIPCIÓN", "P.UNIT.", "CANT", "PV", "SV", "IMPORTE"];
  const rowValues = (item: PosCartItem, index: number) => [
    String(index + offset + 1), item.codigo, item.nombre, money(item.precio),
    money(item.cantidad), money(Number(item.pv || 0) * item.cantidad),
    money(Number(item.sv || 0) * item.cantidad), money(item.precio * item.cantidad),
  ];
  return (
    <View wrap={false} style={[styles.row, styles.box, { minHeight, borderWidth: invoice ? 1.35 : 0.85 }]}>
      {headings.map((heading, col) => (
        <View key={heading} style={{ width: widths[col], flexShrink: 1, borderRightWidth: col < headings.length - 1 ? (invoice ? 1.15 : 0.7) : 0 }}>
          <Text style={{
            fontSize: invoice ? 8 : 9, fontFamily: invoice ? "Helvetica-Bold" : "Helvetica",
            minHeight: invoice ? 16 : 15, borderBottomWidth: invoice ? 1.35 : 0.85,
            paddingHorizontal: 3, paddingTop: 2, textAlign: invoice ? "left" : "center",
          }}>{heading}</Text>
          {items.map((item, index) => (
            <Text key={index} style={{
              height: productRowHeight(item, invoice), paddingTop: invoice ? 2 : 0.75,
              paddingHorizontal: invoice ? 3.5 : 1.75, borderBottomWidth: !invoice && index < items.length - 1 ? 0.45 : 0,
              textAlign: col >= 3 || (!invoice && col === 0) ? "right" : "left",
              fontSize: 8, lineHeight: 1.1,
            }}>{display(rowValues(item, index)[col])}</Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function productRowHeight(item: PosCartItem, invoice: boolean) {
  const lines = Math.max(Math.ceil(item.nombre.length / (invoice ? 43 : 53)), Math.ceil(item.codigo.length / (invoice ? 11 : 8)), 1);
  return (invoice ? 19.2 : 12) + (lines - 1) * 9;
}

function Footer({ data, qr, invoice }: { data: SalesReceiptData; qr: string; invoice: boolean }) {
  const totals: [string, number][] = invoice
    ? [["SUBTOTAL", data.taxable], ["DESCUENTO", data.discount], ["OP.GRATUITAS", data.free ?? 0],
      ["OP.GRAVADAS", data.taxable], ["OP.EXONERADAS", data.exempt ?? 0], ["I.G.V. 18%", data.igv],
      ["ICBPER.", data.icbper ?? 0], ["TOTAL  S/.", data.total]]
    : [["OP.GRAVADAS S/", data.taxable], ["DESCUENTOS S/", data.discount], ["SUB TOTAL S/", data.taxable],
      ["I.G.V(18.00)% S/", data.igv], ["ICBPER S/", data.icbper ?? 0], ["TOTAL S/", data.total]];
  const lines = [
    data.resolution && "Autorizado mediante la resolución de intendencia",
    data.resolution && `SUNAT/N° ${data.resolution}`,
    `Representación impresa de la ${invoice ? "Factura" : "Boleta"} Electrónica.`,
    invoice && `HASH: ${data.hash || "No disponible"}`,
    data.consultationUrl && `Consulta tu comprobante en: ${data.consultationUrl}`,
    data.contactEmail && `Email: ${data.contactEmail}`,
    `Nro Id: ${data.noteId}`,
  ];
  const words = `SON: ${numberToWords(data.total)}`;
  const totalBlock = (
    <View style={{ width: invoice ? 156 : 180, paddingHorizontal: 2, paddingTop: invoice ? 16 : 0 }}>
      {totals.map(([label, value]) => (
        <View key={label} style={[styles.row, styles.bold, { justifyContent: invoice ? "space-between" : "flex-end", fontSize: invoice ? 8.5 : 10, minHeight: invoice ? 10.2 : 14 }]}>
          <Text>{label}</Text><Text style={[styles.right, { width: invoice ? 68 : 90 }]}>{money(value)}</Text>
        </View>
      ))}
    </View>
  );
  if (invoice) {
    return (
      <View wrap={false} style={[styles.row, styles.box, { marginTop: 4, minHeight: 120, fontSize: 7 }]}>
        <View style={{ flex: 1, borderRightWidth: 1, padding: 5 }}>
          <Text style={{ marginTop: 2, minHeight: 18 }}>{words}</Text>
          <View style={[styles.row, { alignItems: "flex-start", minHeight: 74 }]}>
            <Image src={qr} style={{ width: 75, height: 75, marginLeft: 3, marginRight: 3 }} />
            <View style={{ flex: 1, paddingTop: 4 }}>
              {lines.map((line, index) => <Text key={index} style={{ minHeight: 8.4 }}>{line || " "}</Text>)}
            </View>
          </View>
          <Text style={{ marginTop: 5 }}>Gracias por su preferencia lo esperamos pronto.</Text>
        </View>
        {totalBlock}
      </View>
    );
  }
  return (
    <View wrap={false} style={{ marginHorizontal: 2, marginTop: 19 }}>
      <Text style={{ borderBottomWidth: 0.5, paddingBottom: 10, marginBottom: 12 }}>{words}</Text>
      <View style={styles.row}>
        <View style={{ flex: 1, paddingRight: 7 }}>
          {lines.filter(Boolean).map((line, index) =>
            <Text key={index} style={{ minHeight: 14 }}>{line}</Text>,
          )}
        </View>
        <Image src={qr} style={{ width: 75, height: 75, marginTop: -6, marginRight: 30 }} />
        {totalBlock}
      </View>
    </View>
  );
}

export function SalesReceiptPdf({ data, qr, logo }: { data: SalesReceiptData; qr: string; logo?: string }) {
  const invoice = data.type === "01";
  // Reserve room for the full-width header and final totals, including wrapped product names.
  const pages: PosCartItem[][] = [[]];
  let used = 0;
  for (const item of data.items) {
    const height = productRowHeight(item, invoice);
    if (used > 0 && used + height > (invoice ? 440 : 455)) {
      pages.push([]);
      used = 0;
    }
    pages[pages.length - 1].push(item);
    used += height;
  }
  let offset = 0;
  return (
    <Document>
      {pages.map((items, index) => {
        const firstRow = offset;
        offset += items.length;
        return (
          <Page key={index} size="A4" style={[styles.page, { paddingHorizontal: invoice ? 12 : 10 }]}>
            <Header invoice={invoice} data={data} logo={logo} />
            <Customer invoice={invoice} data={data} />
            {invoice && <Terms data={data} />}
            <ProductTable items={items} invoice={invoice} offset={firstRow} minHeight={invoice ? 486 : undefined} />
            {index === pages.length - 1 && <Footer data={data} qr={qr} invoice={invoice} />}
          </Page>
        );
      })}
    </Document>
  );
}

