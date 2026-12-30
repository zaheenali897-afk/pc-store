import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { removeRecord } from "@/app/actions/admin/catalog";
import { ActionForm, SubmitButton } from "@/components/form";
import { requireAdmin } from "@/lib/session";

type AdminProps = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type Action = { label: string; href: string };

/** Wraps every admin page, so the permission check can never be forgotten. */
export function adminPage(title: string, Content: (props: AdminProps) => Promise<React.ReactNode>, action?: Action) {
  async function Guarded(props: AdminProps) {
    await requireAdmin();
    return Content(props);
  }
  return function AdminPage(props: AdminProps) {
    return (
      <>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl sm:text-4xl">{title}</h1>
          {action && <Link href={action.href} className="button-primary">{action.label}</Link>}
        </div>
        <Suspense fallback={<p role="status" className="text-muted">Loading…</p>}><Guarded {...props} /></Suspense>
      </>
    );
  };
}

export const titled = (title: string): Metadata => ({ title: `${title}, admin` });

/** Reads /admin/things/new or /admin/things/[id]. */
export async function readId(params: AdminProps["params"]) {
  const { id } = await params;
  if (id === "new") return "";
  return z.uuid().safeParse(id).data ?? notFound();
}

export const PER_PAGE = 30;

export async function readList(searchParams: AdminProps["searchParams"]) {
  const query = z.object({ q: z.string().trim().max(100).catch(""), status: z.string().max(20).catch(""), page: z.coerce.number().int().min(1).max(100_000).catch(1) }).parse(await searchParams);
  return { ...query, skip: (query.page - 1) * PER_PAGE, take: PER_PAGE };
}

export function AdminSearch({ q, label, options, status }: { q: string; label: string; status?: string; options?: { value: string; label: string }[] }) {
  return (
    <form className="mb-6 flex max-w-2xl flex-wrap gap-2">
      <input type="search" name="q" defaultValue={q} aria-label={label} placeholder={label} className="field min-w-48 flex-1" />
      {options && (
        <select name="status" defaultValue={status} aria-label="Status" className="field w-auto">
          <option value="">Every status</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      )}
      <button type="submit" className="button-quiet">Search</button>
    </form>
  );
}

export function AdminTable({ columns, rows, empty, total, page = 1, query = {} }: { columns: string[]; rows: { id: string; cells: React.ReactNode[] }[]; empty: string; total?: number; page?: number; query?: Record<string, string> }) {
  if (rows.length === 0) return <p className="text-muted">{empty}</p>;
  const pages = Math.ceil((total ?? 0) / PER_PAGE);
  const link = (to: number) => `?${new URLSearchParams({ ...query, page: String(to) })}`;
  return (
    <>
      {/* The table scrolls sideways on phones, so it must be reachable by keyboard. */}
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Table">
        <table className="w-full min-w-2xl text-left">
          <thead><tr>{columns.map((column) => <th key={column} scope="col" className="border-b border-line px-3 py-3 text-sm font-medium text-muted">{column}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-surface/60">
                {row.cells.map((cell, index) => <td key={index} className="border-b border-line px-3 py-3 align-top tabular-nums">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center gap-4">
          {page > 1 && <Link href={link(page - 1)} className="button-quiet">Previous</Link>}
          <p>Page {page} of {pages}</p>
          {page < pages && <Link href={link(page + 1)} className="button-quiet">Next</Link>}
        </nav>
      )}
    </>
  );
}

export function RemoveButton({ kind, id, what }: { kind: "products" | "categories" | "brands" | "coupons" | "blog"; id: string; what: string }) {
  return (
    <ActionForm action={removeRecord} confirm={`Delete this ${what}? This cannot be undone.`} className="mt-12 max-w-3xl border-t border-line pt-6">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="button-quiet">Delete this {what}</SubmitButton>
    </ActionForm>
  );
}
