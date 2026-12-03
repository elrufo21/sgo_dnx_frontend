import QRCode from "qrcode";

export const generateTicketQrBase64 = async (qrData: string, errorCorrectionLevel: "L" | "M" | "Q" | "H" = "M", margin = 1) => {
  const safeQrData = String(qrData ?? "").trim();
  if (!safeQrData) return "";

  try {
    return await QRCode.toDataURL(safeQrData, {
      errorCorrectionLevel,
      margin,
      scale: 4,
    });
  } catch {
    return "";
  }
};
