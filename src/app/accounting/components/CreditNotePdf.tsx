import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDate } from "@/shared/helpers/formatDate";
import { numberToWords } from "@/shared/helpers/numberToWords";
import { creditNoteMoney, creditNoteNumber, type CreditNote, type CreditNoteItem } from "../types/creditNoteTypes";
import { creditNoteLineAmounts, type CreditNotePdfInfo } from "./creditNotePdfHelpers";

const styles = StyleSheet.create({
  page: { paddingHorizontal: 28, paddingVertical: 22, fontFamily: "Helvetica", fontSize: 9, color: "#000" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 15 },
  company: { width: "65%", paddingRight: 8 },
  companyName: { fontSize: 14, fontWeight: "bold", marginBottom: 2 },
  companyLine: { fontSize: 9, marginBottom: 2 },
  documentBox: { width: "31%", borderWidth: 0.7, borderColor: "#555", padding: 6, textAlign: "center" },
  documentRuc: { fontSize: 10, fontWeight: "bold", marginBottom: 6 },
  documentTitle: { fontSize: 10, fontWeight: "bold", marginBottom: 8 },
  documentNumber: { fontSize: 11, fontWeight: "bold" },
  details: { marginBottom: 14 },
  detailRow: { flexDirection: "row", marginBottom: 2 },
  detailLabel: { width: 103 },
  detailValue: { flex: 1 },
  table: { borderTopWidth: 0.8, borderLeftWidth: 0.8, borderColor: "#000" },
  tableRow: { flexDirection: "row" },
  cell: { borderRightWidth: 0.8, borderBottomWidth: 0.8, borderColor: "#000", paddingHorizontal: 3, paddingVertical: 2 },
  tableHeader: { textAlign: "center", fontSize: 8 },
  item: { width: "5%", textAlign: "right" },
  quantity: { width: "11%", textAlign: "right" },
  unit: { width: "7%" },
  description: { width: "53%" },
  money: { width: "12%", textAlign: "right" },
  words: { marginTop: 18, marginBottom: 12, fontSize: 8 },
  footer: { borderTopWidth: 0.7, borderColor: "#555", paddingTop: 10, flexDirection: "row", alignItems: "flex-start" },
  footerInfo: { width: "42%", paddingRight: 6, fontSize: 7.5, lineHeight: 1.55 },
  qrBox: { width: "18%", alignItems: "center", paddingTop: 4 },
  qr: { width: 76, height: 76 },
  totals: { width: "40%" },
  totalLine: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3, fontWeight: "bold" },
  totalLabel: { flex: 1, textAlign: "right", paddingRight: 8 },
  totalAmount: { width: 64, textAlign: "right" },
});

type Company = { name?: string; commercialName?: string; ruc?: string; address?: string; phone?: string };

export function CreditNotePdf({ note, items, company, info, qr }: { note: CreditNote; items: CreditNoteItem[]; company: Company; info?: CreditNotePdfInfo; qr?: string }) {
  const companyName = company.commercialName || company.name || "-";
  const total = Number(note.total) || 0;
  const referenceType = info?.tipoReferencia === "01" ? "FACTURA" : info?.tipoReferencia === "03" ? "BOLETA" : "-";
  const concept = String(note.concepto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase();
  const reasonCode = concept === "ANULACION DE LA OPERACION" ? "01" : "-";
  const rows: Array<[string, string]> = [
    ["Fecha de Emisión:", formatDate(note.fecha) || "-"],
    ["Señor(es):", note.cliente || "-"],
    [note.ruc ? "R.U.C.:" : "D.N.I.:", note.ruc || note.dni || "-"],
    ["Dirección:", info?.direccion || "-"],
    ["Doc. Referencia:", referenceType],
    ["N° Doc. Referencia:", note.referencia || "-"],
    ["Motivo:", note.concepto || "-"],
    ["Cód. Tipo de Nota Cre.:", reasonCode],
    ["Observación:", "-"],
  ];
  const lineAmounts = creditNoteLineAmounts(note, items, info?.descuento);
  const optionalMoney = (value: number | null | undefined) => value == null ? "-" : creditNoteMoney(value);
  const totals: Array<[string, string]> = [
    ["OP. GRAVADAS S/", optionalMoney(info?.gravada)],
    ["DESCUENTOS S/", optionalMoney(info?.descuento)],
    ["OP. EXONERADAS S/", "-"],
    ["SUB TOTAL S/", creditNoteMoney(note.subtotal)],
    ["I.G.V. S/", creditNoteMoney(note.igv)],
    ["ICBPER S/", optionalMoney(info?.icbper)],
    ["TOTAL S/", creditNoteMoney(note.total)],
  ];

  return <Document><Page size="A4" style={styles.page}>
    <View style={styles.header}>
      <View style={styles.company}>
        <Text style={styles.companyName}>{companyName}</Text>
        {company.name && company.name !== companyName ? <Text style={styles.companyLine}>De: {company.name}</Text> : null}
        <Text style={styles.companyLine}>{company.address || "-"}{company.phone ? `  TELF: ${company.phone}` : ""}</Text>
      </View>
      <View style={styles.documentBox}>
        <Text style={styles.documentRuc}>RUC: {company.ruc || "-"}</Text>
        <Text style={styles.documentTitle}>NOTA CRÉDITO ELECTRÓNICA</Text>
        <Text style={styles.documentNumber}>Nro. {creditNoteNumber(note)}</Text>
      </View>
    </View>
    <View style={styles.details}>
      {rows.map(([label, value]) => <View key={label} style={styles.detailRow}>
        <Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text>
      </View>)}
    </View>
    <View style={styles.table}>
      <View style={styles.tableRow} fixed>
        <Text style={[styles.cell, styles.item, styles.tableHeader]}>ITEM</Text>
        <Text style={[styles.cell, styles.quantity, styles.tableHeader]}>CANTIDAD</Text>
        <Text style={[styles.cell, styles.unit, styles.tableHeader]}>UM</Text>
        <Text style={[styles.cell, styles.description, styles.tableHeader]}>DESCRIPCIÓN</Text>
        <Text style={[styles.cell, styles.money, styles.tableHeader]}>P. UNIT.</Text>
        <Text style={[styles.cell, styles.money, styles.tableHeader]}>IMPORTE</Text>
      </View>
      {items.map((item, index) => <View key={item.id} style={styles.tableRow} wrap={false}>
        <Text style={[styles.cell, styles.item]}>{index + 1}</Text>
        <Text style={[styles.cell, styles.quantity]}>{creditNoteMoney(item.cantidad)}</Text>
        <Text style={[styles.cell, styles.unit]}>{item.unidad || "-"}</Text>
        <Text style={[styles.cell, styles.description]}>{item.descripcion || "-"}</Text>
        <Text style={[styles.cell, styles.money]}>{creditNoteMoney(item.precio)}</Text>
        <Text style={[styles.cell, styles.money]}>{creditNoteMoney(lineAmounts[index])}</Text>
      </View>)}
      {items.length === 0 ? <Text style={{ padding: 5 }}>Esta nota de crédito no tiene detalles registrados.</Text> : null}
    </View>
    <View wrap={false}>
      <Text style={styles.words}>SON: {total < 0 ? "MENOS " : ""}{numberToWords(Math.abs(total) + 0.0000001)}</Text>
      <View style={styles.footer}>
        <View style={styles.footerInfo}>
          <Text>Documento de consulta de la nota de crédito electrónica.</Text>
          <Text>HASH: {info?.hash || "-"}</Text>
          {info?.email ? <Text>Email: {info.email}</Text> : null}
          <Text>Nro. Id: {note.id}</Text>
        </View>
        <View style={styles.qrBox}>{qr ? <Image src={qr} style={styles.qr} /> : null}</View>
        <View style={styles.totals}>
          {totals.map(([label, value]) => <View key={label} style={styles.totalLine}>
            <Text style={styles.totalLabel}>{label}</Text><Text style={styles.totalAmount}>{value}</Text>
          </View>)}
        </View>
      </View>
    </View>
  </Page></Document>;
}
