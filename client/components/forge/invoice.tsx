"use client";
import Link from "next/link";
import { useRef } from "react";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { Brand } from "./brand";
import {
  OrderTotals,
  PaymentRecord,
  ShippingAddress,
  amount,
  itemCount,
} from "./order-record";
import { recordedLineTotal, hasInvoicePricing } from "@/lib/order-detail";
import { orderDate, ORDER_STATUS_LABELS } from "@/lib/order-history";
import type { Order } from "@/lib/types";

// Keep the downloaded document self-contained, including offline print styles.
const standaloneStyles = `
body{font:14px/1.55 Arial,sans-serif;max-width:850px;margin:4% auto;padding:3%;color:#0d0c0b;overflow-wrap:anywhere}
.billtop,.row,.forge-brand{display:flex;align-items:center;justify-content:space-between;gap:6px}
.forge-mark{color:#ff600c}.forge-brand{font-size:22px;font-weight:900;letter-spacing:-1px}
.billtop{flex-wrap:wrap;border-bottom:2px solid;padding-bottom:18px}h1{font:bold italic 38px Arial;margin:0}
.billinfo{display:flex;flex-wrap:wrap;justify-content:space-between;gap:20px;margin:30px 0}
.billinfo b{display:block}address{font-style:normal}p,dd{margin:0}.stamp{font-weight:bold}.ico,.shortunit{display:none}
table{width:100%;border-collapse:collapse}th,td{text-align:right;padding:12px 6px;border-bottom:1px solid #d3cabe}
th{background:#0d0c0b;color:white}th:first-child,td:first-child{text-align:left}
.sums{margin:24px 0 28px auto;max-width:340px}.sums div{padding:6px 0}.grand{border-top:1px solid;font-size:20px}
.billend{border-top:1px dashed #aaa;padding-top:22px;flex-wrap:wrap;margin-bottom:12px}.caption{font-size:13px;color:#635b53}
@media(max-width:500px){th:nth-child(3),td:nth-child(3){display:none}.shortunit{display:block}}
@media print{@page{size:A4;margin:18mm}body{margin:0;padding:0}tr,.sums{break-inside:avoid}th{background:white;color:black}}
`;
export function Invoice({
  order,
  visible,
}: {
  order: Order;
  visible: boolean;
}) {
  const date = orderDate(order.createdAt);
  const first = order.address?.fullName?.trim().split(/\s+/)[0];
  const ref = useRef<HTMLElement>(null);
  function download() {
    if (!ref.current) return;
    // React has escaped all catalog/address values in this rendered markup.
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CustomForge invoice ${order.id.replace(/[^a-zA-Z0-9-]/g, "")}</title><style>${standaloneStyles}</style></head><body>${ref.current.outerHTML}</body></html>`;
    const url = URL.createObjectURL(
      new Blob([html], { type: "text/html;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `CustomForge-invoice-${order.id.slice(0, 8)}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (!hasInvoicePricing(order)) return null;
  return (
    <div className={visible ? "invoice-view" : "print-copy"}>
      {visible && (
        <div className="tools row split">
          <Link
            className="link"
            href={"/orders/" + encodeURIComponent(order.id)}
            prefetch={false}
          >
            <ArrowLeft className="ico" />
            Order details
          </Link>
          <button className="link" onClick={download}>
            <Download className="ico" />
            Download invoice
          </button>
          <button className="primary" onClick={() => window.print()}>
            <Printer className="ico" />
            Print / Save PDF
          </button>
        </div>
      )}
      <article className="invoice" ref={ref}>
        <div className="billtop row split">
          <Brand workshop />
          <h1 className="display">Invoice</h1>
        </div>
        <div className="billinfo">
          <div>
            <b>Ship to</b>
            <ShippingAddress order={order} />
          </div>
          <div>
            <b>Order #{order.id.slice(0, 8).toUpperCase()}</b>
            {date?.label || "Date not recorded"}
            <br />
            {itemCount(order)} ·{" "}
            {ORDER_STATUS_LABELS[order.status] || order.status}
          </div>
          <div>
            <b>Payment</b>
            <PaymentRecord order={order} />
          </div>
        </div>
        <table aria-label="Invoice items">
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Qty</th>
              <th scope="col">Unit price</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, i) => (
              <tr key={i}>
                <td>
                  <strong>{item.name || "Item " + (i + 1)}</strong>
                  <span className="shortunit">{amount(item.price)} each</span>
                </td>
                <td>{item.quantity}</td>
                <td>{amount(item.price)}</td>
                <td>{amount(recordedLineTotal(item))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <OrderTotals order={order} />
        <div className="billend row split">
          <b>
            {order.status === "cancelled"
              ? "Order cancelled"
              : order.status === "refunded"
                ? "Order refunded"
                : first
                  ? "Thank you, " + first + "."
                  : "Thank you."}
          </b>
          <span className="caption">All amounts in USD</span>
        </div>
        <p className="caption">
          Order reference: {order.id}. This invoice reflects the recorded order
          and does not serve as separate proof of payment.
        </p>
      </article>
    </div>
  );
}
