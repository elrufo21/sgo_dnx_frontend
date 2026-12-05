import { useState } from "react";
import { Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel } from "@mui/material";
import { useForm } from "react-hook-form";
import { HookForm } from "@/components/forms/HookForm";
import { HookFormInput } from "@/components/forms/HookFormInput";
import { HookFormSelect } from "@/components/forms/HookFormSelect";
import { consultarDocumentoCliente } from "@/shared/helpers/documentLookup";

type Recipient = { documentType: "dni" | "ruc"; document: string; name: string };
type Props = { companyRuc: string; onClose: () => void; onAdd: (recipient: Recipient) => void };
const prefix = "dnx.gre.destinatarios.";

export function DeliveryGuideRecipientDialog({ companyRuc, onClose, onAdd }: Props) {
  const storageKey = `${prefix}${companyRuc}`;
  const [frequent, setFrequent] = useState<Recipient[]>(() => {
    try {
      const items = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return Array.isArray(items) ? items.filter((item) => item && (item.documentType === "dni" || item.documentType === "ruc") && typeof item.document === "string" && typeof item.name === "string") : [];
    } catch { return []; }
  });
  const [remember, setRemember] = useState(false);
  const [consulting, setConsulting] = useState(false);
  const [message, setMessage] = useState("");
  const methods = useForm<Recipient>({ defaultValues: { documentType: "ruc", document: "", name: "" } });
  const type = methods.watch("documentType");
  const checkDocument = (document: string, documentType: Recipient["documentType"]) =>
    (documentType === "dni" ? /^\d{8}$/ : /^\d{11}$/).test(document) || (documentType === "dni" ? "Ingrese un DNI de 8 dígitos." : "Ingrese un RUC de 11 dígitos.");
  const consult = async () => {
    const { document, documentType, name } = methods.getValues();
    const validation = checkDocument(document, documentType);
    if (validation !== true) { methods.setError("document", { message: validation }); return; }
    setConsulting(true);
    setMessage("");
    try {
      const result = await consultarDocumentoCliente(documentType, document);
      const current = methods.getValues();
      if (current.document !== document || current.documentType !== documentType || current.name !== name) return;
      if (result.ok && result.client.nombreRazon) {
        methods.setValue("name", result.client.nombreRazon, { shouldValidate: true });
        setMessage("Nombre obtenido de la consulta; revísalo antes de agregar.");
      } else {
        setMessage(result.ok ? "No se obtuvo un nombre. Puedes ingresarlo manualmente." : `${result.message}. Puedes ingresar el nombre manualmente.`);
      }
    } catch {
      setMessage("No se pudo consultar el documento. Puedes ingresar el nombre manualmente.");
    } finally { setConsulting(false); }
  };
  const submit = (raw: Recipient) => {
    const recipient = { ...raw, document: raw.document.trim(), name: raw.name.trim() };
    if (companyRuc.trim() && recipient.document === companyRuc.trim()) {
      methods.setError("document", { message: "Es el RUC del remitente; seleccione Sí en la guía." });
      return;
    }
    if (remember && companyRuc) {
      const updated = [recipient, ...frequent.filter((item) => item.documentType !== recipient.documentType || item.document !== recipient.document)];
      try { localStorage.setItem(storageKey, JSON.stringify(updated)); setFrequent(updated); }
      catch { setMessage("No se pudo guardar como frecuente en este navegador."); return; }
    }
    onAdd(recipient);
    onClose();
  };
  return <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="guide-recipient-title">
    <DialogTitle id="guide-recipient-title">Agregar destinatario</DialogTitle>
    <DialogContent>
      <HookForm methods={methods} onSubmit={submit} formId="guide-recipient-form" preventSubmitOnEnter className="space-y-3 pt-2">
        {frequent.length > 0 && <div className="space-y-1"><p className="text-sm font-semibold">Destinatarios frecuentes de este navegador</p><div className="flex flex-wrap gap-2">{frequent.map((item) => <Button key={`${item.documentType}:${item.document}`} type="button" variant="outlined" size="small" onClick={() => { methods.reset(item); setMessage(""); }}>{item.name} · {item.document}</Button>)}</div></div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <HookFormSelect<Recipient> name="documentType" label="Tipo de documento de identidad" options={[{ value: "dni", label: "DNI" }, { value: "ruc", label: "RUC" }]} onChange={() => { methods.setValue("document", ""); methods.setValue("name", ""); methods.clearErrors(); setMessage(""); }} />
          <HookFormInput<Recipient> name="document" label="Número de documento de identidad" inputMode="numeric" maxLength={type === "dni" ? 8 : 11} onChange={() => { methods.setValue("name", ""); setMessage(""); }} rules={{ required: "Ingrese el número de documento.", validate: (value) => checkDocument(String(value ?? ""), methods.getValues("documentType")) }} />
        </div>
        <Button type="button" variant="outlined" onClick={() => void consult()} disabled={consulting}>{consulting ? "Consultando..." : "Consultar documento"}</Button>
        <HookFormInput<Recipient> name="name" label="Apellidos y nombres o razón social" rules={{ validate: (value) => !!String(value ?? "").trim() || "Ingrese el nombre o razón social." }} />
        {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
        <FormControlLabel control={<Checkbox checked={remember} onChange={(_, checked) => setRemember(checked)} disabled={!companyRuc} />} label="Guardar como destinatario frecuente en este navegador" />
      </HookForm>
    </DialogContent>
    <DialogActions><Button type="button" onClick={onClose}>Cancelar</Button><Button type="submit" form="guide-recipient-form" variant="contained" disabled={consulting}>Agregar</Button></DialogActions>
  </Dialog>;
}
