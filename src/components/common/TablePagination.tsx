import { useId } from "react";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  page: number;
  pages: number;
  pageSize: number;
  pageSizeOptions: number[];
  start: number;
  end: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
};

export function TablePagination({ page, pages, pageSize, pageSizeOptions, start, end, total, onPageChange, onPageSizeChange }: Props) {
  const pageSizeId = useId();
  const buttonClass = "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45";
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={pageSizeId}>Filas por página:</label>
        <select id={pageSizeId} className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm outline-none transition focus:border-[#B23636] focus:ring-2 focus:ring-[#B23636]/20" value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
          {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
        <span className="text-slate-500">{start.toLocaleString("en-US")}-{end.toLocaleString("en-US")} de {total.toLocaleString("en-US")}</span>
      </div>
      <div className="flex w-full flex-wrap items-center justify-center gap-2 lg:w-auto lg:justify-end">
        <span className="min-w-[7.5rem] text-center text-slate-700">Página {page} de {pages}</span>
        <button type="button" className={buttonClass} onClick={() => onPageChange(1)} disabled={page <= 1} aria-label="Primera página"><ChevronFirst className="h-4 w-4" /></button>
        <button type="button" className={buttonClass} onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft className="h-4 w-4" /></button>
        <button type="button" className={buttonClass} onClick={() => onPageChange(page + 1)} disabled={page >= pages} aria-label="Siguiente página"><ChevronRight className="h-4 w-4" /></button>
        <button type="button" className={buttonClass} onClick={() => onPageChange(pages)} disabled={page >= pages} aria-label="Última página"><ChevronLast className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
