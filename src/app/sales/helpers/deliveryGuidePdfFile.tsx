import { pdf } from "@react-pdf/renderer";
import { DeliveryGuidePdf, type DeliveryGuideValues } from "@/app/sales/components/DeliveryGuidePdf";
import { generateTicketQrBase64 } from "@/components/ticketQr";

export type GuideFile = { blob: Blob; name: string };

export const createGuidePdf = async (values: DeliveryGuideValues, emisor: { nombre?: string; ruc: string }): Promise<GuideFile> => {
  const documentNumber = `${values.serie.trim().toUpperCase()}-${values.number.trim().padStart(8, "0")}`;
  const qrBase64 = await generateTicketQrBase64(
    [emisor.ruc, "09", documentNumber, values.recipientDocument, values.deliveryDate].join("|"),
  );
  const blob = await pdf(
    <DeliveryGuidePdf values={values} company={{ name: emisor.nombre, ruc: emisor.ruc }} qrBase64={qrBase64} />,
  ).toBlob();
  return { blob, name: `Guia_remision_${documentNumber}.pdf` };
};

