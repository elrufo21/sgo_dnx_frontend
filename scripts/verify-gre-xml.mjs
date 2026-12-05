import assert from "node:assert/strict";
import JSZip from "jszip";
import { readFileSync } from "node:fs";
import {
  crearXmlGreRemitente,
  greXmlFileName,
  greZipFileName,
  validarMotivoGre,
  validarDestinatarioGre,
} from "../src/app/sales/components/greRemitenteXml.ts";

const ubigeos = JSON.parse(readFileSync(new URL("../src/shared/data/ubigeos-peru.json", import.meta.url), "utf8"));
assert.ok(ubigeos.length > 1800);
assert.deepEqual(ubigeos.find(([code]) => code === "150110"), ["150110", "LIMA", "LIMA", "COMAS"]);
assert.deepEqual(ubigeos.find(([code]) => code === "110101"), ["110101", "ICA", "ICA", "ICA"]);
assert.equal(new Set(ubigeos.map(([code]) => code)).size, ubigeos.length);

assert.equal(validarMotivoGre("", ""), "Seleccione el motivo de traslado.");
assert.equal(validarMotivoGre(" ", ""), "Seleccione el motivo de traslado.");
assert.equal(validarMotivoGre("02", ""), "Seleccione un motivo de traslado disponible.");
assert.equal(validarMotivoGre("01", ""), "Seleccione un motivo de traslado disponible.");
assert.match(validarDestinatarioGre("", "", "", "EMPRESA", "20123456789"), /Indique/);
assert.equal(validarDestinatarioGre("SI", "EMPRESA", "20123456789", "EMPRESA", "20123456789"), "");
assert.match(validarDestinatarioGre("SI", "OTRA", "20123456789", "EMPRESA", "20123456789"), /coincidir/);
assert.match(validarDestinatarioGre("NO", "", "", "EMPRESA", "20123456789"), /Agregue/);
assert.match(validarDestinatarioGre("NO", "EMPRESA", "20123456789", "EMPRESA", "20123456789"), /seleccione Sí/);
assert.equal(validarDestinatarioGre("NO", "CLIENTE", "12345678", "EMPRESA", "20123456789"), "");
assert.equal(validarMotivoGre("13", "  "), "Describa el motivo de traslado.");
assert.equal(validarMotivoGre("13", "TRASLADO DE MERCADERIA"), "");
assert.equal(validarMotivoGre("04", ""), "");

const guide = {
  serie: "T001",
  number: "1",
  deliveryDate: "2026-09-05",
  emissionTime: "08:30",
  reason: "04",
  reasonDescription: "Traslado & prueba",
  recipient: "Empresa < destino",
  recipientDocument: "20123456789",
  departure: "Av. A",
  departureUbigeo: "120101",
  arrival: "Av. B",
  arrivalUbigeo: "120801",
  transportMode: "02",
  transshipment: "NO",
  m1Vehicle: "NO",
  vehiclePlate: "ABC-123",
  driverDocument: "12345678",
  grossWeight: "1.500",
  weightUnit: "KGM",
  items: [{ description: "Producto & caja", code: "P-1", sunatCode: "50221202", gtin: "", quantity: "2", unit: "NIU" }],
};
const company = { nombre: "Empresa & Cia", ruc: "20123456789" };
const xml = crearXmlGreRemitente(guide, company);
const specialXml = crearXmlGreRemitente({ ...guide, reason: "13", m1Vehicle: "SI", vehiclePlate: "", driverDocument: "" }, company);
const companyTransfer = crearXmlGreRemitente({ ...guide, transferCase: "sameCompany", reason: "13", reasonDescription: "TRASLADO DE MERCADERIA", recipient: company.nombre, recipientDocument: company.ruc }, company);
const otherRecipient = crearXmlGreRemitente({ ...guide, reason: "13", recipient: "DESTINATARIO DNI", recipientDocument: "12345678" }, company);
assert.match(otherRecipient, /<cbc:CustomerAssignedAccountID schemeID="1">12345678<\/cbc:CustomerAssignedAccountID>/);
assert.match(companyTransfer, /<cbc:HandlingCode>13<\/cbc:HandlingCode>/);
assert.match(companyTransfer, /<cbc:HandlingInstructions>TRASLADO DE MERCADERIA<\/cbc:HandlingInstructions>/);
assert.equal((companyTransfer.match(/20123456789/g) || []).length >= 3, true);
assert.doesNotMatch(companyTransfer, /<(?:cac:)?(?:AdditionalDocumentReference|DespatchDocumentReference)\b/);
assert.match(specialXml, /<cbc:HandlingCode>13<\/cbc:HandlingCode>/);
assert.match(specialXml, /<cbc:HandlingInstructions>Traslado &amp; prueba<\/cbc:HandlingInstructions>/);
assert.match(specialXml, /SUNAT_Envio_IndicadorTrasladoVehiculoM1L/);
assert.doesNotMatch(specialXml, /<cac:DriverPerson>|<cbc:LicensePlateID>/);
assert.doesNotMatch(xml, /SUNAT_Envio_IndicadorTrasladoVehiculoM1L/);

assert.ok(xml.includes("Producto &amp; caja"));
assert.match(xml, /<cbc:ItemClassificationCode[^>]*>50221202<\/cbc:ItemClassificationCode>/);
assert.ok(xml.includes("<cbc:DespatchAdviceTypeCode>09</cbc:DespatchAdviceTypeCode>"));
assert.equal(greXmlFileName("20123456789", "T001", "00000001"), "20123456789-09-T001-1.xml");
assert.equal(greZipFileName("20123456789", "T001", "00000001"), "20123456789-09-T001-1.zip");

const zip = new JSZip();
zip.file("20123456789-09-T001-1.xml", xml);
const generatedZip = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
const loadedZip = await JSZip.loadAsync(generatedZip);
assert.equal(await loadedZip.file("20123456789-09-T001-1.xml").async("string"), xml);
console.log("GRE XML check passed");
