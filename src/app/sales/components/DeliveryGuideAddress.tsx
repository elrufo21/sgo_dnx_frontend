import { useFormContext, useWatch } from "react-hook-form";
import { HookFormInput } from "@/components/forms/HookFormInput";
import { HookFormSelect } from "@/components/forms/HookFormSelect";
import ButtonComponent from "@/components/inputs/addButton";
import ubigeos from "@/shared/data/ubigeos-peru.json";
import { toast } from "@/shared/ui/toast";
import type { DeliveryGuideValues } from "./DeliveryGuidePdf";

type Point = "departure" | "arrival";
const options = (entries: [string, string][]) => [
  { value: "", label: "Seleccione" },
  ...Array.from(new Map(entries)).map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "es")),
];

export function DeliveryGuideAddress({ point, title }: { point: Point; title: string }) {
  const { control, setValue, getValues } = useFormContext<DeliveryGuideValues>();
  const departmentName = `${point}Department` as const;
  const provinceName = `${point}Province` as const;
  const districtName = `${point}District` as const;
  const detailName = `${point}Detail` as const;
  const ubigeoName = `${point}Ubigeo` as const;
  const department = useWatch({ control, name: departmentName }) || "";
  const province = useWatch({ control, name: provinceName }) || "";
  const selected = useWatch({ control, name: point });
  const invalidate = () => { setValue(point, "", { shouldValidate: true }); setValue(ubigeoName, ""); };
  const add = () => {
    const v = getValues();
    const district = ubigeos.find(([code]) => code === v[districtName] && code.startsWith(v[provinceName]) && code.startsWith(v[departmentName]));
    if (!district || !v[detailName]?.trim()) { toast.error(`Complete departamento, provincia, distrito y dirección del punto de ${title.toLowerCase()}.`); return; }
    setValue(point, `${v[detailName].trim()} - ${district[1]} - ${district[2]} - ${district[3]}`, { shouldValidate: true });
    setValue(ubigeoName, district[0], { shouldValidate: true });
  };
  return <div className="space-y-4">
    <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
    <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
      <HookFormSelect<DeliveryGuideValues> name={departmentName} label="Departamento" options={options(ubigeos.map(([code, dep]) => [code.slice(0, 2), dep]))} onChange={() => { setValue(provinceName, ""); setValue(districtName, ""); invalidate(); }} />
      <HookFormSelect<DeliveryGuideValues> name={provinceName} label="Provincia" disabled={!department} options={options(ubigeos.filter(([code]) => code.startsWith(department)).map(([code, , prov]) => [code.slice(0, 4), prov]))} onChange={() => { setValue(districtName, ""); invalidate(); }} />
      <HookFormSelect<DeliveryGuideValues> name={districtName} label="Distrito" disabled={!province} options={options(ubigeos.filter(([code]) => code.startsWith(province)).map(([code, , , dist]) => [code, dist]))} onChange={invalidate} />
      <div className="sm:col-span-2 xl:col-span-3">
        <HookFormInput<DeliveryGuideValues> name={detailName} label="Dirección detallada" onChange={invalidate} />
      </div>
    </div>
    <ButtonComponent type="button" variant="outlined" onClick={add} sx={{ color: "#475569", borderColor: "#cbd5e1", textTransform: "none", fontWeight: 600 }}>Agregar punto de {title.toLowerCase()}</ButtonComponent>
    {selected && <p role="status" className="break-words border-l-2 border-slate-200 pl-3 text-sm leading-relaxed text-slate-700">{selected}</p>}
  </div>;
}
