type ReceiptImagePreviewProps = {
  src: string;
  onError: () => void;
  cover?: boolean;
  fullWidth?: boolean;
};

export function ReceiptImagePreview({ src, onError, cover = false, fullWidth = false }: ReceiptImagePreviewProps) {
  return <img
    src={src}
    alt="Comprobante adjunto"
    onError={onError}
    className={`mx-auto mt-3 aspect-square max-w-full rounded-lg border border-slate-200 bg-slate-50 ${cover ? "object-cover" : "object-contain"}`}
    style={{ width: fullWidth ? "100%" : "min(100%, 19rem)" }}
  />;
}
