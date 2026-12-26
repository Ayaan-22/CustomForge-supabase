import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Banknote, Check, MapPin, Plus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import type { StripePaymentMethod } from "@/services/payment-service";
import { UserService } from "@/services/user-service";
import type { Address } from "@/lib/types";
import { requireSuccess } from "@/lib/query-result";
import {
  ADDRESS_FORM_FIELDS,
  type AddressFormField,
  emptyAddressForm,
  addressFormPayload,
  validateAddressForm,
} from "@/lib/address-form";
import { missingShippingFields } from "@/lib/address-validation";
import { formatPrice } from "@/lib/format";
import { Destination, itemCount, type ReceiptLine } from "./checkout-views";

const titles = {
  contact: "Contact",
  shipping: "Shipping address",
  add: "Add address",
  payment: "Payment method",
  review: "Review order",
};
export type Panel = keyof typeof titles;
export function CheckoutSheet({
  open,
  panel,
  close,
  pending,
  children,
  opener,
}: {
  panel: Panel | null;
  open: boolean;
  close: () => void;
  pending: boolean;
  children: ReactNode;
  opener: HTMLElement | null;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <SheetContent
        className="forge-bag checkout-ui bag-sheet checkout-sheet"
        aria-busy={pending}
        onCloseAutoFocus={(e) => {
          if (opener?.isConnected) {
            e.preventDefault();
            opener.focus({ preventScroll: true });
          }
        }}
      >
        <div className="drawtop">
          <SheetTitle className="display">
            {panel ? titles[panel] : "Checkout"}
          </SheetTitle>
        </div>
        <SheetDescription className="sr-only">
          Check your order information before continuing.
        </SheetDescription>
        <div className="drawbody" key={panel}>
          {pending ? (
            <div role="status" className="progressing">
              Confirming your order…
            </div>
          ) : (
            children
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Picker({
  active,
  mark,
  title,
  children,
  choose,
}: {
  active: boolean;
  mark: ReactNode;
  title: string;
  children: ReactNode;
  choose: () => void;
}) {
  return (
    <button className="picker" aria-pressed={active} onClick={choose}>
      {mark}
      <span>
        <strong>{title}</strong>
        <small>{children}</small>
      </span>
      <span className="selected">{active && <Check className="ico" />}</span>
    </button>
  );
}

export function AddressPicker({
  addresses,
  selected,
  select,
  add,
}: {
  addresses: Address[];
  selected?: string;
  select: (id: string) => void;
  add: () => void;
}) {
  return (
    <>
      {addresses.map((a) => {
        const missing = missingShippingFields(a);
        return (
          <Picker
            key={a.id}
            active={a.id === selected}
            mark={<MapPin className="ico" />}
            title={[a.label || (a.isDefault ? "Default" : ""), a.fullName]
              .filter(Boolean)
              .join(" · ")}
            choose={() => select(a.id)}
          >
            {a.address}
            <br />
            {[a.city, a.state, a.postalCode, a.country]
              .filter(Boolean)
              .join(", ")}
            <br />
            {a.phoneNumber}
            {missing.length > 0 && (
              <strong> Missing {missing.join(", ")}</strong>
            )}
          </Picker>
        );
      })}
      <div className="stack">
        <button className="outline" onClick={add}>
          <Plus className="ico" /> Add address
        </button>
        <Link className="under" href="/addresses?redirect=/checkout">
          Manage addresses
        </Link>
      </div>
    </>
  );
}

const fields: Record<AddressFormField, [string, string]> = {
  fullName: ["Full name", "name"],
  phoneNumber: ["Phone number", "tel"],
  line1: ["Street address", "address-line1"],
  line2: ["Apartment, suite, etc. (optional)", "address-line2"],
  city: ["City", "address-level2"],
  state: ["State / Province", "address-level1"],
  postalCode: ["Postal code", "postal-code"],
  country: ["Country", "country-name"],
};
export function NewAddress({
  select,
  back,
}: {
  select: (id: string) => void;
  back: () => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyAddressForm);
  const [show, setShow] = useState(false);
  const errors = validateAddressForm(form);
  const save = useMutation({
    mutationFn: async () => {
      const { data } = requireSuccess(
        await UserService.addAddress(addressFormPayload(form)),
      );
      return data && ("id" in data ? data.id : data.address.id);
    },
    retry: false,
    onSuccess: async (id) => {
      await qc.invalidateQueries({ queryKey: ["addresses"] });
      if (id) select(id);
      else back();
    },
  });
  return (
    <form
      className="new-address"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (save.isPending) return;
        setShow(true);
        const invalid = ADDRESS_FORM_FIELDS.find((key) => errors[key]);
        if (invalid) {
          e.currentTarget
            .querySelector<HTMLInputElement>('[name="' + invalid + '"]')
            ?.focus();
          return;
        }
        save.mutate();
      }}
    >
      {ADDRESS_FORM_FIELDS.map((key) => (
        <label key={key}>
          {fields[key][0]}
          <input
            name={key}
            autoComplete={fields[key][1]}
            type={key === "phoneNumber" ? "tel" : "text"}
            required={key !== "line2"}
            value={form[key]}
            disabled={save.isPending}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            aria-invalid={show && !!errors[key]}
            aria-describedby={show && errors[key] ? "error-" + key : undefined}
          />
          {show && errors[key] && (
            <span className="invalid" id={"error-" + key}>
              <AlertTriangle aria-hidden size={18} />
              {errors[key]}
            </span>
          )}
        </label>
      ))}
      {save.error && <p role="alert">{save.error.message}</p>}
      <button className="orange" disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Save and use address"}
      </button>
      <button
        className="outline"
        type="button"
        onClick={back}
        disabled={save.isPending}
      >
        Back
      </button>
    </form>
  );
}

export function cardLabel(card?: StripePaymentMethod) {
  if (!card) return "Credit or debit card";
  const brand = card.card.brand;
  return (
    (brand === "mastercard"
      ? "Mastercard"
      : brand.charAt(0).toUpperCase() + brand.slice(1)) +
    " •••• " +
    card.card.last4
  );
}
export function expiry({ card }: StripePaymentMethod) {
  return (
    "Expires " +
    String(card.exp_month).padStart(2, "0") +
    "/" +
    String(card.exp_year).slice(-2)
  );
}
export function Plastic({ method }: { method?: StripePaymentMethod }) {
  const brand = method?.card.brand;
  return (
    <span
      aria-hidden="true"
      className={brand === "mastercard" ? "plastic mc" : "plastic"}
    >
      <i>
        {brand === "mastercard" ? null : brand === "visa" ? "VISA" : "CARD"}
      </i>
    </span>
  );
}
export function PaymentPicker({
  cards,
  cod,
  selected,
  select,
  failed,
}: {
  cards: StripePaymentMethod[];
  cod: boolean;
  selected?: string;
  select: (type: "stripe" | "cod", id?: string) => void;
  failed: boolean;
}) {
  return (
    <>
      <p className="about">
        Choose how to pay. For card payments, select your final card on Stripe
        after placing your order.
      </p>
      {failed && (
        <p className="notice">
          Saved cards couldn’t load. You can still enter your card on Stripe.
        </p>
      )}
      {cards.map((c) => (
        <Picker
          key={c.id}
          active={!cod && c.id === selected}
          mark={<Plastic method={c} />}
          title={cardLabel(c)}
          choose={() => select("stripe", c.id)}
        >
          {expiry(c)}
        </Picker>
      ))}
      <Picker
        active={!cod && !selected}
        mark={<Plastic />}
        title={cards.length ? "Use another card" : "Credit or debit card"}
        choose={() => select("stripe", "")}
      >
        Enter details on Stripe
      </Picker>
      <Picker
        active={cod}
        mark={<Banknote className="ico" />}
        title="Cash on delivery"
        choose={() => select("cod")}
      >
        Pay when your order arrives.
      </Picker>
    </>
  );
}

export function OrderReview({
  address,
  email,
  cod,
  note,
  lines,
  total,
  disabled,
  confirm,
  back,
}: {
  address: Address;
  email: string;
  cod: boolean;
  note: string;
  lines: ReceiptLine[];
  total: number;
  disabled?: string;
  confirm: () => void;
  back: () => void;
}) {
  return (
    <>
      <div className="review-part">
        <div className="caps">Shipping to</div>
        <Destination address={address} />
        <small>{email}</small>
      </div>
      <div className="review-part">
        <div className="caps">Payment</div>
        <strong>{cod ? "Cash on delivery" : "Card via Stripe"}</strong>
      </div>
      {note && (
        <div className="review-part">
          <div className="caps">Order note</div>
          {note}
        </div>
      )}
      <div className="review-part">
        <div className="caps">{itemCount(lines)}</div>
        {lines.map((l) => (
          <div className="row split" key={l.id}>
            <span>
              {l.quantity} × {l.name}
            </span>
            <b>{formatPrice(l.amount!)}</b>
          </div>
        ))}
      </div>
      <div className="review-total row split">
        Order total <strong>{formatPrice(total)}</strong>
      </div>
      <div className="notice" role="status">
        {disabled ||
          (cod
            ? "Payment is due on delivery."
            : "Confirm your order, then continue to Stripe to pay.")}
      </div>
      <div className="stack">
        <button className="orange" disabled={!!disabled} onClick={confirm}>
          Confirm order <Check className="ico" />
        </button>
        <button className="outline" onClick={back}>
          Back to checkout
        </button>
      </div>
    </>
  );
}
