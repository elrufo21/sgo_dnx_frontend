import { ImagePlus } from "lucide-react";

type ReceiptImagePickerProps = {
  label: string;
  disabled?: boolean;
  onSelect: (file: File) => void;
};

export function ReceiptImagePicker({ label, disabled = false, onSelect }: ReceiptImagePickerProps) {
  return (
    <label className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 focus-within:ring-2 focus-within:ring-slate-400 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-slate-50"}`}>
      <ImagePlus className="h-4 w-4" aria-hidden="true" />
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={label}
        disabled={disabled}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) onSelect(file);
        }}
      />
    </label>
  );
}
