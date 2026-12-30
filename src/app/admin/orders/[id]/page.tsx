import Link from "next/link";
import { notFound } from "next/navigation";
import { addRefund, markPaid, setOrderStatus } from "@/app/actions/admin/store";
import { adminPage, readId, titled } from "@/components/admin/page";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { OrderView } from "@/components/order-view";
import { db } from "@/lib/db";
import { moneyInput } from "@/lib/money";
import { nextStatuses, type OrderStatus } from "@/lib/order-rules";
import { getSettings } from "@/lib/settings";

export const metadata = titled("Order");

const STEP: Record<OrderStatus, string> = { PENDING: "", PROCESSING: "Start preparing", SHIPPED: "Mark as sent", DELIVERED: "Mark as delivered", CANCELLED: "Cancel order", RETURNED: "Mark as returned" };

export default adminPage("Order", async ({ params }) => {
  const id = await readId(params);
  const [order, { tax }] = await Promise.all([id ? db.order.findUnique({ where: { id }, include: { items: true, refunds: true, events: { orderBy: { createdAt: "asc" } } } }) : null, getSettings()]);
  if (!order) notFound();
  const steps = nextStatuses(order);
  const left = order.total - order.refunds.reduce((sum, refund) => sum + refund.amount, 0);
  const canConfirm = order.paymentMethod !== "ONLINE" && order.paymentStatus === "UNPAID" && !["CANCELLED", "RETURNED"].includes(order.status);
  const canRefund = ["PAID", "PARTLY_REFUNDED"].includes(order.paymentStatus);

  return (
    <div className="space-y-12">
      <p className="text-xl">Order {order.number} from {order.userId ? <Link href={`/admin/customers/${order.userId}`} className="text-link">{order.email}</Link> : <>{order.email}, guest</>}</p>
      <section aria-label="Next steps" className="grid items-start gap-8 bg-surface p-6 xl:grid-cols-2">
        <div className="space-y-5">
          <h2 className="text-xl">Next step</h2>
          {canConfirm && (
            <ActionForm action={markPaid} confirm="Has the full amount arrived?">
              <input type="hidden" name="id" value={id} />
              <SubmitButton>Confirm that the money arrived</SubmitButton>
            </ActionForm>
          )}
          {steps.length === 0 && !canConfirm && <p className="text-muted">This order is finished.</p>}
          {steps.map((status) => (
            <ActionForm key={status} action={setOrderStatus} confirm={status === "CANCELLED" || status === "RETURNED" ? `${STEP[status]}? The items go back into stock and the customer gets an email.` : undefined} className="space-y-4">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value={status} />
              {status === "SHIPPED" && (
                <>
                  <Field label="Delivery company" name="carrier" maxLength={60} />
                  <Field label="Tracking number" name="trackingNumber" maxLength={80} />
                  <Field label="Tracking link" name="trackingUrl" type="url" />
                </>
              )}
              <SubmitButton className={status === "CANCELLED" || status === "RETURNED" ? "button-quiet bg-ground" : "button-primary"}>{STEP[status]}</SubmitButton>
            </ActionForm>
          ))}
        </div>
        {canRefund && (
          <ActionForm action={addRefund} confirm="Record this refund?" className="space-y-4">
            <h2 className="text-xl">Record a refund</h2>
            <p className="text-sm text-muted">{order.paymentMethod === "ONLINE" ? "First send the money back in your payment provider’s dashboard" : "First send the money back"}, then record it here.</p>
            <input type="hidden" name="id" value={id} />
            <Field label={`Amount (${order.currency})`} name="amount" inputMode="decimal" required defaultValue={moneyInput(left, order.currency)} />
            <Field label="Reason" name="reason" required maxLength={300} />
            <Field label="Reference" name="reference" maxLength={100} />
            <SubmitButton className="button-quiet bg-ground">Record refund</SubmitButton>
          </ActionForm>
        )}
      </section>
      <OrderView order={order} taxLabel={tax.label} />
    </div>
  );
});
