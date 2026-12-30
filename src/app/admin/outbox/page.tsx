import { adminPage, titled } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { db } from "@/lib/db";

export const metadata = titled("Unsent emails");

export default adminPage("Unsent emails", async () => {
  const emails = await db.outboxEmail.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div className="max-w-3xl">
      <p className="mb-8 text-muted">While no email provider is connected, messages wait here and nobody receives them. See docs/SETUP.md to connect one.</p>
      {emails.length === 0 && <p>No messages.</p>}
      <ul>
        {emails.map((email) => (
          <li key={email.id} className="border-b border-line py-2">
            <details>
              <summary className="flex min-h-11 flex-wrap items-center justify-between gap-x-6"><span>{email.subject}</span><span className="text-sm text-muted">{email.to}, {formatDate(email.createdAt, true)}</span></summary>
              <p className="whitespace-pre-line break-words py-4 text-muted">{email.text}</p>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
});
