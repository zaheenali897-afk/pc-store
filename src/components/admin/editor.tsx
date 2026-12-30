"use client";

import Image from "next/image";
import { useId, useRef, useState, useTransition } from "react";
import { listMedia, uploadMedia } from "@/app/actions/admin/media";
import { ActionForm, Check, SubmitButton } from "@/components/form";
import type { FieldDef } from "@/lib/admin/fields";
import type { FormState } from "@/lib/form";
import { moneyInput, parseMoney } from "@/lib/money";
import { mediaUrl } from "@/lib/site";

const PICTURES = "image/jpeg,image/png,image/webp,image/avif";

type Value = Record<string, unknown>;
type FieldProps<T = unknown> = { field: FieldDef; value: T; currency: string; onChange: (value: T) => void };

/** One editor for every record and settings group. The server checks everything again before saving. */
export function Editor({ fields, value: initial, id = "", currency, action, submit = "Save" }: { fields: FieldDef[]; value: Value; id?: string; currency: string; action: (state: FormState, data: FormData) => Promise<FormState>; submit?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <ActionForm action={action} className="max-w-3xl space-y-6">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="value" value={JSON.stringify(value)} />
      <Fields fields={fields} value={value} onChange={setValue} currency={currency} />
      <SubmitButton>{submit}</SubmitButton>
    </ActionForm>
  );
}

function Fields({ fields, value, onChange, currency }: { fields: FieldDef[]; value: Value; onChange: (value: Value) => void; currency: string }) {
  return fields.map((field) => {
    const props = { field, currency, value: value[field.name], onChange: (next: unknown) => onChange({ ...value, [field.name]: next }) };
    if (field.type === "list") return <ListField key={field.name} {...(props as FieldProps<Value[]>)} />;
    if (field.type === "check") return <Check key={field.name} label={field.label} checked={Boolean(props.value)} onChange={(event) => props.onChange(event.target.checked)} />;
    return <SimpleField key={field.name} {...props} />;
  });
}

function SimpleField({ field, value, onChange, currency }: FieldProps) {
  const id = useId();
  const shared = { id, className: "field mt-2", "aria-describedby": field.hint ? `${id}-hint` : undefined };
  const text = value === null || value === undefined ? "" : String(value);
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">{field.label}{field.type === "money" && ` (${currency})`}</label>
      {field.type === "textarea" && <textarea {...shared} rows={field.name === "body" || field.name === "description" ? 8 : 4} value={text} onChange={(event) => onChange(event.target.value)} />}
      {field.type === "text" && <input {...shared} value={text} onChange={(event) => onChange(event.target.value)} />}
      {field.type === "number" && <input {...shared} type="number" step="any" value={text} onChange={(event) => onChange(event.target.value === "" ? null : event.target.valueAsNumber)} />}
      {field.type === "date" && <input {...shared} type="date" value={text.slice(0, 10)} onChange={(event) => onChange(event.target.value || null)} />}
      {field.type === "colour" && <input {...shared} type="color" value={text} onChange={(event) => onChange(event.target.value)} className="field mt-2 h-12 w-24 p-1" />}
      {field.type === "money" && <MoneyInput {...shared} amount={value as number | null} currency={currency} onChange={onChange} />}
      {field.type === "select" && <select {...shared} value={text} onChange={(event) => onChange(event.target.value)}>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>}
      {field.type === "image" && <ImageField id={id} value={text} onChange={onChange} />}
      {field.hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{field.hint}</p>}
    </div>
  );
}

function MoneyInput({ amount, currency, onChange, ...props }: { amount: number | null; currency: string; onChange: (value: number | string | null) => void; id: string; className: string }) {
  const [typed, setTyped] = useState(amount === null || amount === undefined ? "" : moneyInput(amount, currency));
  return (
    <input
      {...props}
      inputMode="decimal"
      value={typed}
      aria-invalid={typed !== "" && parseMoney(typed, currency) === null}
      onChange={(event) => {
        setTyped(event.target.value);
        // Text that is not an amount is passed on as it is, so the server refuses it.
        onChange(event.target.value === "" ? null : (parseMoney(event.target.value, currency) ?? event.target.value));
      }}
    />
  );
}

function ListField({ field, value, onChange, currency }: FieldProps<Value[]>) {
  // A steady key for each row keeps what was typed when rows move.
  const [keys, setKeys] = useState(() => value.map((_, index) => index));
  const next = useRef(value.length);
  const [uploading, setUploading] = useState("");
  if (field.type !== "list") return null;
  const move = (from: number, to: number) => {
    const reorder = <T,>(list: T[]) => { const copy = [...list]; copy.splice(to, 0, ...copy.splice(from, 1)); return copy; };
    onChange(reorder(value));
    setKeys(reorder(keys));
  };
  const add = (rows: Value[]) => { onChange([...value, ...rows]); setKeys([...keys, ...rows.map(() => next.current++)]); };
  const picture = field.fixed ? undefined : field.fields.find(({ type }) => type === "image");
  const uploadAll = async (files: File[]) => {
    const rows: Value[] = [];
    for (const [index, file] of files.entries()) {
      setUploading(`Uploading ${index + 1} of ${files.length}…`);
      const data = new FormData();
      data.set("file", file);
      const result = await uploadMedia(data);
      if (result.error) { add(rows); setUploading(result.error); return; }
      rows.push({ ...field.blank, [picture!.name]: result.id });
    }
    add(rows);
    setUploading("");
  };
  const small = "min-h-11 px-2 text-sm text-muted hover:text-ink disabled:opacity-30";
  return (
    <fieldset className="border-t border-line pt-5">
      <legend className="pr-4 text-lg font-semibold">{field.label}</legend>
      {value.map((row, index) => {
        const name = `${field.item} ${index + 1}`;
        return (
          <div key={keys[index]} className="mb-4 bg-surface/50 p-4">
            <div className="flex items-center justify-between">
              <p className="font-medium">{String(row.heading || row.title || row.label || row.name || name)}</p>
              <div>
                <button type="button" className={small} disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Move ${name} up`}>Up</button>
                <button type="button" className={small} disabled={index === value.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move ${name} down`}>Down</button>
                {!field.fixed && <button type="button" className={small} onClick={() => { onChange(value.filter((_, at) => at !== index)); setKeys(keys.filter((_, at) => at !== index)); }} aria-label={`Remove ${name}`}>Remove</button>}
              </div>
            </div>
            <div className="mt-2 space-y-4"><Fields fields={field.fields} value={row} currency={currency} onChange={(changed) => onChange(value.map((old, at) => (at === index ? changed : old)))} /></div>
          </div>
        );
      })}
      {!field.fixed && <button type="button" className="button-quiet" onClick={() => add([field.blank])}>Add {field.item}</button>}
      {picture && field.item === "picture" && (
        <label className="button-quiet ml-2 has-focus-visible:outline-2">
          Upload several
          <input type="file" multiple accept={PICTURES} className="sr-only" onChange={(event) => uploadAll([...(event.target.files ?? [])])} />
        </label>
      )}
      <p role="status" className="mt-2 text-muted">{uploading}</p>
    </fieldset>
  );
}

function ImageField({ id, value, onChange }: { id: string; value: string; onChange: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [media, setMedia] = useState<Awaited<ReturnType<typeof listMedia>>>([]);
  const [error, setError] = useState<string>();
  const [busy, startTransition] = useTransition();
  const load = (query = "") => startTransition(async () => setMedia(await listMedia(query)));
  const choose = (chosen: string) => { onChange(chosen); dialog.current?.close(); };

  return (
    <div className="mt-2 flex items-center gap-4">
      {value && <Image src={mediaUrl(value)} alt="Chosen picture" width={128} height={96} className="h-24 w-32 bg-surface object-contain" />}
      <button id={id} type="button" className="button-quiet" onClick={() => { dialog.current?.showModal(); load(); }}>{value ? "Change picture" : "Choose picture"}</button>
      {value && <button type="button" className="min-h-11 text-muted hover:text-ink" onClick={() => onChange("")}>Remove picture</button>}
      <dialog ref={dialog} aria-label="Choose a picture" className="m-auto max-h-[85dvh] w-[min(60rem,92vw)] bg-ground p-6 text-ink backdrop:bg-black/70">
        <div className="flex flex-wrap items-center gap-3">
          <input type="search" aria-label="Search pictures" placeholder="Search by name or folder" className="field flex-1" onChange={(event) => load(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
          <label className="button-quiet has-focus-visible:outline-2">
            Upload
            <input type="file" accept={PICTURES} className="sr-only" onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const data = new FormData();
              data.set("file", file);
              startTransition(async () => {
                const result = await uploadMedia(data);
                setError(result.error);
                if (result.id) choose(result.id);
              });
            }} />
          </label>
          <button type="button" className="button-quiet" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <p role="status" className={`mt-3 ${error ? "text-bad" : "text-muted"}`}>{error ?? (busy ? "Loading…" : media.length === 0 ? "No pictures found." : "")}</p>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {media.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => choose(item.id)} className="w-full bg-surface p-2 text-left text-sm hover:bg-raised">
                <Image src={mediaUrl(item.id)} alt={item.alt} width={200} height={150} className="aspect-4/3 w-full object-contain" />
                <span className="mt-1 block truncate">{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </dialog>
    </div>
  );
}
