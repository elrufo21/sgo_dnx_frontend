import { downloadBrowserFile } from "@/shared/helpers/downloadBrowserFile";
import { createGuidePdf, type GuideFile } from "@/app/sales/helpers/deliveryGuidePdfFile";
import { isAxiosError } from "axios";
import { Plus, Save, Trash2 } from "lucide-react";
import { BackArrowButton } from "@/components/common/BackArrowButton";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DeliveryGuideAddress } from "@/app/sales/components/DeliveryGuideAddress";
import { DeliveryGuideRecipientDialog } from "@/app/sales/components/DeliveryGuideRecipientDialog";
import { SaleProductBrowser } from "@/app/sales/components/SaleProductBrowser";
import { productToRow } from "@/app/sales/helpers/saleRows";
import { useProductsStore } from "@/app/products/store/products.store";
import { fetchCategoriesApi } from "@/app/maintenance/categories/services/categories.api";
import type { Category } from "@/app/maintenance/types/maintenance";
import type { Product } from "@/app/products/types/product";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { HookForm } from "@/components/forms/HookForm";
import { HookFormInput } from "@/components/forms/HookFormInput";
import { HookFormSelect } from "@/components/forms/HookFormSelect";
import ButtonComponent from "@/components/inputs/addButton";
import {
  type DeliveryGuideItem,
  type DeliveryGuideValues,
} from "@/app/sales/components/DeliveryGuidePdf";
import {
  crearXmlGreRemitente,
  greXmlFileName,
  validarMotivoGre,
  validarDestinatarioGre,
} from "@/app/sales/components/greRemitenteXml";
import { getLocalDateISO } from "@/shared/helpers/localDate";
import { buildApiUrl } from "@/shared/config/api";
import { apiRequest } from "@/shared/helpers/apiRequest";
import { toast } from "@/shared/ui/toast";
import { useAuthStore } from "@/app/auth/store/auth.store";

const newItem = (): DeliveryGuideItem => ({
  description: "",
  code: "",
  sunatCode: "",
  gtin: "",
  quantity: "1",
  unit: "NIU",
});

const currentTime = () =>
  new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

const sectionLayout = "space-y-3 px-5 py-4 sm:px-7 lg:px-8";
const sectionTitle = "text-base font-semibold text-slate-900";
const secondaryButton = { color: "#475569", borderColor: "#cbd5e1", textTransform: "none", fontWeight: 600 } as const;

const newGuide = (departureAddress = "", serie = "T001", number = "00000001"): DeliveryGuideValues => ({
  transferCase: "",
  serie,
  number,
  deliveryDate: getLocalDateISO(),
  emissionTime: currentTime(),
  reason: "",
  reasonDescription: "",
  recipient: "",
  recipientDocument: "",
  recipientSameAsSender: "",
  departure: "",
  departureDepartment: "", departureProvince: "", departureDistrict: "", departureDetail: departureAddress,
  departureUbigeo: "",
  arrival: "",
  arrivalDepartment: "", arrivalProvince: "", arrivalDistrict: "", arrivalDetail: "",
  arrivalUbigeo: "",
  transportMode: "02",
  transshipment: "NO",
  m1Vehicle: "NO",
  vehiclePlate: "",
  driverDocument: "",
  grossWeight: "",
  weightUnit: "KGM",
  items: [],
});

export default function DeliveryGuidePage() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const { serie: routeSerie, numero: routeNumero } = useParams();
  const loadedRoute = useRef("");
  const [saving, setSaving] = useState(false);
  const saveInProgress = useRef(false);
  const [savedFiles, setSavedFiles] = useState<{ document: string; xml: GuideFile; pdf: GuideFile }>();
  const [formVersion, setFormVersion] = useState(0);
  const [loadingGuide, setLoadingGuide] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [storedGuide, setStoredGuide] = useState<{ values: DeliveryGuideValues; emisor: { ruc: string; nombre: string } }>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [recipientDialogOpen, setRecipientDialogOpen] = useState(false);
  const [showProducts, setShowProducts] = useState(true);
  const productSearchRef = useRef<HTMLInputElement>(null);
  const { products, loading, fetchProducts } = useProductsStore();
  useEffect(() => { void fetchProducts(""); }, [fetchProducts]);
  useEffect(() => {
    let active = true;
    void fetchCategoriesApi().then((items) => {
      if (active) {
        setCategories(items);
        setLoadingCategories(false);
        if (!items.length) toast.error("No se encontraron categorías. Revise el código SUNAT de cada bien.");
      }
    }).catch(() => {
      if (active) {
        setLoadingCategories(false);
        toast.error("No se pudieron cargar las categorías. Ingrese el código SUNAT de cada bien.");
      }
    });
    return () => { active = false; };
  }, []);
  const methods = useForm<DeliveryGuideValues>({
    defaultValues: newGuide(user?.companySunatAddress),
  });
  const { fields, append, remove } = useFieldArray({
    control: methods.control,
    name: "items",
  });

  const values = methods.watch();
  const { setValue } = methods;
  useEffect(() => {
    if (values.recipientSameAsSender !== "SI") return;
    setValue("recipient", user?.companyName || user?.companyCommercialName || "", { shouldValidate: true });
    setValue("recipientDocument", user?.companyRuc || "", { shouldValidate: true });
  }, [setValue, user?.companyName, user?.companyCommercialName, user?.companyRuc, values.recipientSameAsSender]);
  const selectedItems = useWatch({ control: methods.control, name: "items" });
  const catalogRows = useMemo(() => selectedItems.flatMap(item => {
    const product = products.find(p => p.id === item.productId);
    return product && Number(item.quantity) > 0 ? [productToRow(product, Number(item.quantity))] : [];
  }), [products, selectedItems]);
  const changeQuantity = (product: Product, quantity: string) => {
    const number = quantity === "" ? 0 : Number(quantity);
    if (!Number.isSafeInteger(number) || number < 0) return;
    const items = methods.getValues("items");
    const index = items.findIndex(item => item.productId === product.id);
    if (!number) { if (index >= 0) remove(index); return; }
    if (index >= 0) methods.setValue(`items.${index}.quantity`, String(number), { shouldDirty: true });
    else {
      const category = categories.find((item) => Number(item.idSubLinea ?? item.id) === product.idSubLinea);
      append({ ...newItem(), productId: product.id, code: product.codigo, description: product.nombre, sunatCode: category?.codigoSunat?.trim() ?? "", quantity: String(number) });
    }
  };

  const validItems = (values: DeliveryGuideValues) =>
    values.items.filter(
      (item) => item.description.trim() && Number(item.quantity) > 0,
    );

  const validarGuia = (values: DeliveryGuideValues) => {
    const motivoError = validarMotivoGre(values.reason, values.reasonDescription);
    if (motivoError) {
      toast.error(motivoError);
      return null;
    }
    if (!user?.companyRuc || !(user.companyName || user.companyCommercialName)) {
      toast.error("La sesión debe incluir el RUC y razón social de la empresa.");
      return null;
    }

    const recipientError = validarDestinatarioGre(values.recipientSameAsSender, values.recipient, values.recipientDocument, user.companyName || user.companyCommercialName || "", user.companyRuc);
    if (recipientError) {
      toast.error(recipientError);
      return null;
    }

    if (values.transferCase === "sameCompany" && (
      values.reason !== "13" ||
      values.reasonDescription.trim() !== "TRASLADO DE MERCADERIA"
    )) {
      toast.error("Para el traslado de la misma empresa, el motivo debe ser Otros: TRASLADO DE MERCADERIA.");
      return null;
    }

    if (!values.departure || !values.arrival || !values.departureUbigeo || !values.arrivalUbigeo) {
      toast.error("Agregue los puntos de partida y llegada completos.");
      return null;
    }
    const items = validItems(values);
    if (!items.length) {
      toast.error("Agrega al menos un bien con descripción y cantidad.");
      return null;
    }

    return { items, emisor: { nombre: user.companyName || user.companyCommercialName, ruc: user.companyRuc } };
  };

  const guardarGuia = async (values: DeliveryGuideValues) => {
    if (saveInProgress.current) return;
    const guide = validarGuia(values);
    if (!guide) return;
    if (Number(values.number) <= 0) {
      methods.setError("number", { message: "Ingrese un número mayor a cero." }, { shouldFocus: true });
      return;
    }

    saveInProgress.current = true;
    setSaving(true);
    try {
      const document = { ...values, items: guide.items, serie: values.serie.trim().toUpperCase(), number: values.number.trim().padStart(8, "0") };
      const xmlFile = {
        blob: new Blob([crearXmlGreRemitente(document, guide.emisor)], { type: "application/xml;charset=utf-8" }),
        name: greXmlFileName(guide.emisor.ruc, document.serie, document.number),
      };
      const pdfFile = await createGuidePdf(document, guide.emisor);
      const result = await apiRequest<unknown>({
        url: buildApiUrl("/gre-remitente"),
        method: "POST",
        data: document,
      });
      if (isAxiosError<{ mensaje?: string }>(result)) {
        toast.error(result.response?.data?.mensaje || "No se pudo guardar la guía. Inténtalo nuevamente.");
        return;
      }
      if (!result || typeof result !== "object" || !("numeroDocumento" in result) ||
          typeof result.numeroDocumento !== "string" || !("id" in result) || typeof result.id !== "number" || result.id <= 0) {
        toast.error("No se pudo confirmar que la guía se guardó. Inténtalo nuevamente.");
        return;
      }
      setSavedFiles({ document: result.numeroDocumento, xml: xmlFile, pdf: pdfFile });
      const nextNumber = Number(document.number) + 1;
      methods.reset(newGuide(user?.companySunatAddress, document.serie, nextNumber <= 99999999 ? String(nextNumber).padStart(8, "0") : ""));
      setShowProducts(true);
      setRecipientDialogOpen(false);
      setFormVersion((version) => version + 1);
      setStoredGuide(undefined);
      if (routeSerie) navigate("/sales/delivery-guide/new", { replace: true });
      window.scrollTo(0, 0);
      toast.success(`Guía ${result.numeroDocumento} guardada como borrador.`);
      await downloadBrowserFile(xmlFile.blob, xmlFile.name);
      await downloadBrowserFile(pdfFile.blob, pdfFile.name);
    } catch {
      toast.error("No se pudo preparar el XML y el PDF. Revisa la guía e inténtalo nuevamente.");
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  };

  const consultarGuia = useCallback(async (selection?: { serie: string; numero: number }) => {
    const serie = (selection?.serie ?? methods.getValues("serie")).trim().toUpperCase();
    const number = selection ? String(selection.numero) : methods.getValues("number").trim();
    if (!/^T\d{3}$/.test(serie) || !/^\d{1,8}$/.test(number) || Number(number) <= 0) {
      toast.error("Ingrese una serie y un número válidos para buscar la guía.");
      return;
    }
    setStoredGuide(undefined);
    setLoadingGuide(true);
    try {
      const result = await apiRequest<unknown>({ url: buildApiUrl(`/gre-remitente/${serie}/${number}`) });
      if (isAxiosError<{ mensaje?: string }>(result)) {
        toast.error(result.response?.data?.mensaje || "No se pudo consultar la guía.");
        return;
      }
      if (!result || typeof result !== "object" || !("guia" in result) || !result.guia ||
          typeof result.guia !== "object" || !("emisorRuc" in result) || !("emisorNombre" in result)) {
        toast.error("La respuesta de la guía no es válida.");
        return;
      }
      if (result.emisorRuc !== user?.companyRuc || result.emisorNombre !== (user?.companyName || user?.companyCommercialName)) {
        toast.error("Los datos actuales del emisor no coinciden con los de la guía guardada.");
        return;
      }
      const guide = result.guia as DeliveryGuideValues;
      if (!Array.isArray(guide.items)) {
        toast.error("La guía guardada no contiene un detalle válido.");
        return;
      }
      const restored = {
        ...guide,
        driverDocument: guide.driverDocument ?? "",
        vehiclePlate: guide.vehiclePlate ?? "",
        grossWeight: String(guide.grossWeight ?? ""),
        items: guide.items.map((item) => ({ ...item, quantity: String(item.quantity ?? "") })),
      };
      methods.reset(restored);
      setStoredGuide({
        values: restored,
        emisor: { ruc: String(result.emisorRuc), nombre: String(result.emisorNombre) },
      });
      setShowProducts(false);
      toast.success(`Guía ${serie}-${number.padStart(8, "0")} cargada.`);
    } finally {
      setLoadingGuide(false);
    }
  }, [methods, user]);

  useEffect(() => {
    if (!routeSerie || !routeNumero || !user?.companyRuc || !(user.companyName || user.companyCommercialName)) return;
    const key = `${routeSerie}/${routeNumero}`;
    if (loadedRoute.current === key) return;
    loadedRoute.current = key;
    void consultarGuia({ serie: routeSerie, numero: Number(routeNumero) });
  }, [routeSerie, routeNumero, user, consultarGuia]);

  const downloadStoredGuide = async (format: "pdf" | "xml") => {
    if (!storedGuide || downloading) return;
    setDownloading(true);
    try {
      const { values: guide, emisor } = storedGuide;
      if (format === "pdf") {
        const file = await createGuidePdf(guide, emisor);
        await downloadBrowserFile(file.blob, file.name);
      } else {
        const xml = crearXmlGreRemitente(guide, emisor);
        await downloadBrowserFile(new Blob([xml], { type: "application/xml;charset=utf-8" }), greXmlFileName(emisor.ruc, guide.serie, guide.number));
      }
    } catch {
      toast.error("No se pudo generar el archivo de la guía guardada.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-9">
      <div className="mb-4 flex items-center justify-between">
        <BackArrowButton to="/sales/delivery-guide" title="Volver al listado" ariaLabel="Volver al listado" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100" />
        <div className="flex flex-wrap items-center justify-end gap-2">
        {storedGuide && <>
          <ButtonComponent type="button" variant="outlined" disabled={saving || loadingGuide || downloading} onClick={() => void downloadStoredGuide("pdf")} sx={secondaryButton}>PDF</ButtonComponent>
          <ButtonComponent type="button" variant="outlined" disabled={saving || loadingGuide || downloading} onClick={() => void downloadStoredGuide("xml")} sx={secondaryButton}>XML</ButtonComponent>
        </>}
        <ButtonComponent type="submit" form="delivery-guide-form" disabled={saving || loadingGuide || downloading} disableElevation icon={<Save size={16} />} sx={{ bgcolor: "#b23636", "&:hover": { bgcolor: "#96312a" }, textTransform: "none", fontWeight: 600 }}>
          {saving ? "Guardando…" : "Guardar guía"}
        </ButtonComponent>
        </div>
      </div>

      {savedFiles && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2">
          <p className="text-sm text-slate-700">Archivos de la guía {savedFiles.document}</p>
          <div className="flex gap-2">
            <ButtonComponent variant="text" onClick={() => void downloadBrowserFile(savedFiles.xml.blob, savedFiles.xml.name)} sx={secondaryButton}>Descargar XML</ButtonComponent>
            <ButtonComponent variant="text" onClick={() => void downloadBrowserFile(savedFiles.pdf.blob, savedFiles.pdf.name)} sx={secondaryButton}>Descargar PDF</ButtonComponent>
          </div>
        </div>
      )}

      <HookForm methods={methods} onSubmit={guardarGuia} formId="delivery-guide-form" preventSubmitOnEnter className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        <section aria-labelledby="guide-data-title" className={sectionLayout}>
          <h2 id="guide-data-title" className={sectionTitle}>Datos de la guía</h2>
          <div className="min-w-0 space-y-5">
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
              <HookFormSelect<DeliveryGuideValues> name="transferCase" label="Tipo de traslado" options={[{ value: "", label: "Seleccione" }, { value: "sameCompany", label: "Traslado de la misma empresa" }, { value: "other", label: "Otro traslado" }]} rules={{ required: "Seleccione el tipo de traslado." }} onChange={(event) => {
                if (event.target.value === "sameCompany") {
                  methods.setValue("reason", "13");
                  methods.setValue("reasonDescription", "TRASLADO DE MERCADERIA");
                } else if (values.transferCase === "sameCompany") {
                  methods.setValue("reason", "");
                  methods.setValue("reasonDescription", "");
                } else {
                  return;
                }
                methods.clearErrors(["reason", "reasonDescription"]);
              }} />
              <HookFormSelect<DeliveryGuideValues> name="reason" label="Motivo de traslado" disabled={values.transferCase === "sameCompany"} options={[{ value: "", label: "Seleccione" }, { value: "04", label: "04 - Traslado entre establecimientos" }, { value: "13", label: "13 - Otros" }]} onChange={(event) => {
                methods.setValue("reasonDescription", event.target.value === "04" ? "TRASLADO ENTRE ESTABLECIMIENTOS" : "");
                methods.clearErrors("reasonDescription");
              }} rules={{ required: "Seleccione el motivo de traslado.", validate: (value) => ["04", "13"].includes(String(value)) || "Seleccione un motivo de traslado disponible." }} />
              <div className="sm:col-span-2">
                <HookFormInput<DeliveryGuideValues> name="reasonDescription" label="Descripción del motivo" disabled={values.transferCase === "sameCompany"} rules={{ validate: (value) => methods.getValues("reason") !== "13" || !!String(value ?? "").trim() || "Describa el motivo de traslado." }} />
              </div>
            </div>
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1.3fr)]">
              <HookFormInput<DeliveryGuideValues> name="serie" label="Serie" maxLength={4} rules={{ required: "Ingrese la serie.", pattern: { value: /^T\d{3}$/i, message: "Use una serie T seguida de 3 dígitos." } }} />
              <HookFormInput<DeliveryGuideValues> name="number" label="Número" maxLength={8} rules={{ required: "Ingrese el número.", pattern: { value: /^\d{1,8}$/, message: "Use hasta 8 dígitos." } }} inputMode="numeric" />
              <HookFormInput<DeliveryGuideValues> name="deliveryDate" label="Fecha de traslado" type="date" rules={{ required: "Ingrese la fecha." }} />
              <HookFormInput<DeliveryGuideValues> name="emissionTime" label="Hora de emisión" type="time" rules={{ required: "Ingrese la hora." }} />
            </div>
          </div>
        </section>

        <section aria-labelledby="guide-recipient-heading" className={sectionLayout}>
          <h2 id="guide-recipient-heading" className={sectionTitle}>Destinatario</h2>
          <div className="min-w-0 space-y-4">
            <div className="max-w-sm">
              <HookFormSelect<DeliveryGuideValues> name="recipientSameAsSender" label="¿El destinatario es el mismo remitente?" options={[{ value: "", label: "Seleccione" }, { value: "SI", label: "Sí" }, { value: "NO", label: "No" }]} rules={{ required: "Indique si el destinatario es el mismo remitente." }} onChange={(event) => {
                const same = event.target.value === "SI";
                methods.setValue("recipient", same ? user?.companyName || user?.companyCommercialName || "" : "", { shouldValidate: true });
                methods.setValue("recipientDocument", same ? user?.companyRuc || "" : "", { shouldValidate: true });
              }} />
            </div>
            {values.recipientSameAsSender === "SI" && (
              <div className="border-l-2 border-slate-200 pl-3 text-sm">
                <p className="break-words font-medium text-slate-800">{values.recipient || "Falta la razón social de la empresa."}</p>
                {values.recipientDocument && <p className="mt-0.5 text-slate-600">RUC {values.recipientDocument}</p>}
              </div>
            )}
            {values.recipientSameAsSender === "NO" && (
              <div className="flex flex-wrap items-center gap-3">
                {values.recipient && (
                  <div className="min-w-0 border-l-2 border-slate-200 pl-3 text-sm">
                    <p className="break-words font-medium text-slate-800">{values.recipient}</p>
                    <p className="mt-0.5 text-slate-600">{values.recipientDocument.length === 11 ? "RUC" : "DNI"} {values.recipientDocument}</p>
                  </div>
                )}
                <ButtonComponent type="button" variant="outlined" onClick={() => setRecipientDialogOpen(true)} sx={secondaryButton}>
                  {values.recipient ? "Cambiar destinatario" : "Agregar destinatario"}
                </ButtonComponent>
                {values.recipient && <ButtonComponent type="button" variant="text" onClick={() => { methods.setValue("recipient", ""); methods.setValue("recipientDocument", ""); }} sx={secondaryButton}>Quitar</ButtonComponent>}
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="guide-transport-heading" className={sectionLayout}>
          <h2 id="guide-transport-heading" className={sectionTitle}>Transporte</h2>
          <div className="grid min-w-0 items-start gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <HookFormSelect<DeliveryGuideValues> name="transportMode" label="Modalidad de traslado" options={[{ value: "02", label: "02 - Transporte privado" }]} rules={{ required: "Seleccione la modalidad." }} />
            <HookFormSelect<DeliveryGuideValues> name="transshipment" label="Transbordo programado" options={[{ value: "NO", label: "No" }]} />
            <HookFormSelect<DeliveryGuideValues> name="m1Vehicle" label="Vehículo de categoría M1 o L" options={[{ value: "NO", label: "No" }, { value: "SI", label: "Sí" }]} onChange={(event) => {
              if (event.target.value === "SI") methods.clearErrors(["vehiclePlate", "driverDocument"]);
            }} />
            <HookFormInput<DeliveryGuideValues> name="vehiclePlate" label="Placa del vehículo" rules={{
              validate: (value) => methods.getValues("m1Vehicle") === "SI" || !!String(value ?? "").trim() || "Ingrese la placa.",
            }} />
            {values.m1Vehicle === "NO" && <HookFormInput<DeliveryGuideValues> name="driverDocument" label="DNI del conductor" inputMode="numeric" maxLength={8} rules={{ required: "Ingrese el DNI.", pattern: { value: /^\d{8}$/, message: "El DNI debe tener 8 dígitos." } }} />}
          </div>
        </section>

        <section aria-labelledby="guide-points-heading" className="px-5 py-6 sm:px-7 lg:px-8">
          <h2 id="guide-points-heading" className={sectionTitle}>Puntos de traslado</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2 md:gap-0 md:divide-x md:divide-slate-200">
            <div className="min-w-0 md:pr-5 lg:pr-6">
              <DeliveryGuideAddress point="departure" title="Partida" />
            </div>
            <div className="min-w-0 border-t border-slate-200 pt-5 md:border-t-0 md:pl-5 md:pt-0 lg:pl-6">
              <DeliveryGuideAddress point="arrival" title="Llegada" />
            </div>
          </div>
        </section>

        <section aria-labelledby="guide-goods-heading" className="px-5 py-6 sm:px-7 lg:px-8" onKeyDown={(event) => {
          if (event.key === "Escape" && showProducts) {
            event.preventDefault();
            setShowProducts(false);
            productSearchRef.current?.focus();
          }
        }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="guide-goods-heading" className={sectionTitle}>Bienes por transportar</h2>
            <ButtonComponent type="button" variant="outlined" onClick={() => setShowProducts(!showProducts)} sx={secondaryButton}>{showProducts ? `Ver seleccionados (${fields.length})` : "Ver productos"}</ButtonComponent>
          </div>
          <div className="mt-4 min-w-0 space-y-3">
            <SaleProductBrowser key={formVersion} products={products} rows={catalogRows} loading={loading || loadingCategories} disabled={saving || loadingCategories} keyByProductId quantityOnly autoFocus={false} visible={showProducts} searchRef={productSearchRef} onShowProducts={() => setShowProducts(true)} onShowDetail={() => setShowProducts(false)} onFocusDetailQuantity={() => document.querySelector<HTMLInputElement>('#guide-product-detail input[aria-label^="Cantidad de "]')?.focus()} onQuantityChange={changeQuantity} />
            <div id="guide-product-detail" role="region" aria-label="Bienes seleccionados" hidden={showProducts} className="space-y-3 border-t border-slate-200 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-600">{fields.length ? "Seleccionados (" + fields.length + ")" : "Aún no has agregado bienes."}</p>
                <ButtonComponent type="button" variant="text" onClick={() => append(newItem())} sx={secondaryButton} icon={<Plus className="h-4 w-4" />}>Agregar bien manual</ButtonComponent>
              </div>
              {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 items-start gap-4 border-t border-slate-100 py-4 sm:grid-cols-2 lg:grid-cols-3">
                  <HookFormInput<DeliveryGuideValues> name={`items.${index}.description`} label="Descripción" rules={{ required: "Ingrese la descripción." }} />
                  <HookFormInput<DeliveryGuideValues> name={`items.${index}.quantity`} label="Cantidad" aria-label={`Cantidad de ${values.items?.[index]?.description || `bien ${index + 1}`}`} type="number" min="0.001" step="0.001" rules={{ required: "Ingrese la cantidad.", min: { value: 0.001, message: "La cantidad debe ser mayor que cero." } }} />
                  <HookFormInput<DeliveryGuideValues> name={`items.${index}.unit`} label="Unidad SUNAT" rules={{ required: "Ingrese la unidad." }} />
                  <HookFormInput<DeliveryGuideValues> name={`items.${index}.code`} label="Código bien" />
                  <HookFormInput<DeliveryGuideValues> name={`items.${index}.sunatCode`} label="Código SUNAT" />
                  <HookFormInput<DeliveryGuideValues> name={`items.${index}.gtin`} label="Código GTIN" />
                  <ButtonComponent type="button" variant="text" aria-label={`Quitar bien ${index + 1}`} onClick={() => remove(index)} sx={secondaryButton} icon={<Trash2 className="h-4 w-4" />} className="justify-self-start">Quitar bien</ButtonComponent>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="guide-cargo-heading" className={sectionLayout}>
          <h2 id="guide-cargo-heading" className={sectionTitle}>Datos de la carga</h2>
          <div className="grid min-w-0 items-start gap-x-4 gap-y-5 sm:grid-cols-2">
            <HookFormSelect<DeliveryGuideValues> name="weightUnit" label="Unidad de medida del peso bruto" options={[{ value: "KGM", label: "Kilogramo (KGM)" }, { value: "TNE", label: "Tonelada (TNE)" }]} rules={{ required: "Seleccione la unidad." }} />
            <HookFormInput<DeliveryGuideValues> name="grossWeight" label="Peso bruto total de la carga" type="number" min="0.001" step="0.001" rules={{ required: "Ingrese el peso bruto.", min: { value: 0.001, message: "El peso debe ser mayor a cero." } }} />
          </div>
        </section>
      </HookForm>

      {recipientDialogOpen && <DeliveryGuideRecipientDialog companyRuc={user?.companyRuc || ""} onClose={() => setRecipientDialogOpen(false)} onAdd={(recipient) => { methods.setValue("recipient", recipient.name, { shouldValidate: true }); methods.setValue("recipientDocument", recipient.document, { shouldValidate: true }); }} />}
    </div>
  );
}
