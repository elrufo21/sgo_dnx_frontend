import { pdf } from "@react-pdf/renderer";
import { SalesReceiptPdf, type SalesReceiptData } from "@/components/SalesReceiptPdf";
import { generateTicketQrBase64 } from "@/components/ticketQr";
import { useAuthStore } from "@/app/auth/store/auth.store";
import { useBoletaBatchConfigStore } from "@/app/configuration/store/boletaBatchConfig.store";
import { apiRequest } from "@/shared/helpers/apiRequest";
import { buildApiUrl } from "@/shared/config/api";

const LEGACY_BOLETA_RUC = "10076194080";
const LEGACY_BOLETA_RESOLUTION = "032-005";
const LEGACY_FACTURA_RESOLUTION = "0180050003180";
const RECEIPT_LOOKUP_URL = "https://www.nubefact.com/buscar";

export async function createSalesReceiptPdf(data: SalesReceiptData) {
  const companyId = Number(useAuthStore.getState().user?.companyId);
  const contact = useBoletaBatchConfigStore.getState().companyContact;
  let hash = data.hash?.trim() || "";
  if (data.type === "01" && !hash && Number.isSafeInteger(data.noteId) && data.noteId > 0) {
    const result = await apiRequest<{ docuHash?: string; DocuHash?: string } | null>({
      url: buildApiUrl(`/Nota/${data.noteId}/archivos-cpe`),
      fallback: null,
    });
    hash = String(result?.docuHash ?? result?.DocuHash ?? "").trim();
  }
  const receipt = {
    ...data,
    hash,
    contactEmail: data.contactEmail || (contact?.id === companyId ? contact.email : undefined),
    consultationUrl: data.consultationUrl || RECEIPT_LOOKUP_URL,
    resolution: data.resolution || (
      data.company.ruc.trim() === LEGACY_BOLETA_RUC
        ? data.type === "03" ? LEGACY_BOLETA_RESOLUTION : LEGACY_FACTURA_RESOLUTION
        : undefined
    ),
  };
  const clientType = data.type === "01" ? "06" : "01";
  const qr = await generateTicketQrBase64([
    data.company.ruc, data.type, data.number, data.igv.toFixed(2), data.total.toFixed(2),
    data.dateISO, clientType, data.customer.document || (data.type === "01" ? "00000000000" : "00000000"),
  ].join("|"), "M", 4);
  return pdf(<SalesReceiptPdf data={receipt} qr={qr} logo={data.type === "01" ? "/LogoDXN.png" : undefined} />).toBlob();
}
