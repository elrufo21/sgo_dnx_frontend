import { ArrowRight, FileSpreadsheet, ReceiptText, Send, ShoppingBasket } from "lucide-react";
import { useMemo } from "react";
import { useNavigate } from "react-router";
import { useAuthStore } from "@/app/auth/store/auth.store";
import { hasPermission } from "@/shared/security/permissions";

export default function AccountingDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const items = useMemo(() => {
    const baseItems = [
      {
        title: "Inventario permanente valorizado",
        desc: "Consulta y exporta los movimientos de inventario por producto.",
        icon: <FileSpreadsheet className="h-10 w-10 text-emerald-600" />,
        route: "/accounting/inventario-valorizado",
      },
      {
        title: "Notas de crédito",
        desc: "Consulta las notas de crédito y sus detalles.",
        icon: <ReceiptText className="h-10 w-10 text-blue-600" />,
        route: "/accounting/credit-notes",
      },
      {
        title: "Envío de facturas pendientes",
        desc: "Consulta los pendientes y abre cada comprobante para enviarlo al OSE.",
        icon: <Send className="h-10 w-10 text-blue-600" />,
        route: "/accounting/invoice-dispatch",
      },
      {
        title: "PDT Empresa",
        desc: "Administra datos base para reportes PDT de empresa.",
        icon: <FileSpreadsheet className="h-10 w-10 text-emerald-600" />,
        route: "/accounting/pdt-company",
      },
      {
        title: "SIRE ventas",
        desc: "Consulta registros RVIE, compara ventas y valida comprobantes en SUNAT.",
        icon: <FileSpreadsheet className="h-10 w-10 text-[#B23636]" />,
        route: "/accounting/sire-ventas",
      },
      {
        title: "SIRE compras",
        desc: "Consulta la propuesta RCE de compras por periodo tributario.",
        icon: <ShoppingBasket className="h-10 w-10 text-[#B23636]" />,
        route: "/accounting/sire-compras",
      },
    ];

    if (user?.boletaPorLote !== false) {
      baseItems.unshift({
        title: "Resumen de boletas",
        desc: "Envia y consulta resumenes de boletas.",
        icon: <ReceiptText className="h-10 w-10 text-violet-600" />,
        route: "/accounting/boletas_summary",
      });
    }

    const permissionByRoute: Record<string, string> = {
      "/accounting/invoice-dispatch": "CONTABILIDAD.ENVIO_FACTURAS",
      "/accounting/pdt-company": "CONTABILIDAD.PDT_EMPRESA",
      "/accounting/boletas_summary": "CONTABILIDAD.RESUMEN_BOLETAS",
      "/accounting/sire-ventas": "CONTABILIDAD.VER",
      "/accounting/sire-compras": "CONTABILIDAD.VER",
      "/accounting/credit-notes": "CONTABILIDAD.VER",
      "/accounting/inventario-valorizado": "CONTABILIDAD.VER",
    };
    return baseItems.filter((item) => hasPermission(user, permissionByRoute[item.route]));
  }, [user]);

  return (
    <div className="space-y-4 px-2 py-2 sm:px-1">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4 desktop:grid-cols-3">
        {items.map((item) => (
          <button
            type="button"
            key={item.title}
            onClick={() => navigate(item.route)}
            className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#B23636]/35 hover:shadow-md sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div className="shrink-0 rounded-xl bg-slate-50 p-2.5">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{item.desc}</p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#B23636]" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
