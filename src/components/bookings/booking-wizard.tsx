"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { bookingDetailsSchema } from "@/lib/bookings/validation";

type BookingService = { id: string; name: string; category: string; durationMinutes: number; price: string; priceIsEstimate: boolean; stylists: { id: string; name: string }[] };
type Slot = { startAt: string; endAt: string; staffIds: string[] };
type SignedInCustomer = { name: string; email: string; phone: string | null; emailVerifiedAt: string | null } | null;

const steps = ["Service", "Stylist", "Date & time", "Your details", "Review"];

function salonDate(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function salonMonth(date: Date, timezone: string) { return salonDate(date, timezone).slice(0, 7); }

function displayTime(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en", { timeZone: timezone, hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function displayDateTime(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en", { timeZone: timezone, weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

export function BookingWizard({ services, currency, timezone, cancellationWindowHours, customer, initialServiceId, initialStaffId, initialStartAt }: {
  services: BookingService[];
  currency: string;
  timezone: string;
  cancellationWindowHours: number;
  customer: SignedInCustomer;
  initialServiceId?: string;
  initialStaffId?: string;
  initialStartAt?: string;
}) {
  const router = useRouter();
  const selectedInitialDate = initialStartAt ? salonDate(new Date(initialStartAt), timezone) : "";
  const [step, setStep] = useState(initialStartAt ? 3 : 0);
  const [serviceId, setServiceId] = useState(services.some((service) => service.id === initialServiceId) ? initialServiceId! : services[0]?.id ?? "");
  const [staffId, setStaffId] = useState(initialStaffId || "ANY");
  const [month, setMonth] = useState(selectedInitialDate ? selectedInitialDate.slice(0, 7) : salonMonth(new Date(), timezone));
  const [date, setDate] = useState(selectedInitialDate);
  const [selectedStartAt, setSelectedStartAt] = useState(initialStartAt ?? "");
  const [days, setDays] = useState<string[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingDays, setLoadingDays] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(customer?.name ?? "");
  const [email] = useState(customer?.email ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [note, setNote] = useState("");

  const selectedService = useMemo(() => services.find((service) => service.id === serviceId), [services, serviceId]);
  const availableStylists = selectedService?.stylists ?? [];
  const selectedSlot = slots.find((slot) => slot.startAt === selectedStartAt);

  useEffect(() => {
    if (!serviceId) { setDays([]); return; }
    const abort = new AbortController();
    setLoadingDays(true);
    const query = new URLSearchParams({ service: serviceId, staff: staffId, month });
    fetch(`/api/available-days?${query}`, { signal: abort.signal }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Available dates could not be loaded.");
      setDays(body.days as string[]);
      setDate((current) => current && !body.days.includes(current) ? "" : current);
    }).catch((reason: unknown) => { if (!(reason instanceof DOMException && reason.name === "AbortError")) setError("Available dates could not be loaded. Please try again."); }).finally(() => { if (!abort.signal.aborted) setLoadingDays(false); });
    return () => abort.abort();
  }, [serviceId, staffId, month]);

  useEffect(() => {
    if (!serviceId || !date) { setSlots([]); return; }
    const abort = new AbortController();
    setLoadingSlots(true);
    const query = new URLSearchParams({ service: serviceId, staff: staffId, date });
    fetch(`/api/slots?${query}`, { signal: abort.signal }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Available times could not be loaded.");
      setSlots(body.slots as Slot[]);
      if (selectedStartAt && !body.slots.some((slot: Slot) => slot.startAt === selectedStartAt)) {
        setSelectedStartAt("");
        setError("That time is no longer available. Please choose another.");
        setStep(2);
      }
    }).catch((reason: unknown) => { if (!(reason instanceof DOMException && reason.name === "AbortError")) setError("Available times could not be loaded. Please try again."); }).finally(() => { if (!abort.signal.aborted) setLoadingSlots(false); });
    return () => abort.abort();
  }, [serviceId, staffId, date, selectedStartAt]);

  function chosenSlotReturnTo() {
    const params = new URLSearchParams({ service: serviceId, staff: staffId, startAt: selectedStartAt, step: "details" });
    return `/book?${params}`;
  }

  function continueFromSlot() {
    setError("");
    if (!selectedSlot) { setError("Choose an available appointment time to continue."); return; }
    if (!customer) {
      router.push(`/login?returnTo=${encodeURIComponent(chosenSlotReturnTo())}`);
      return;
    }
    if (!customer.emailVerifiedAt) { setError("Verify your email before confirming an appointment."); return; }
    setStep(3);
  }

  function submitDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!customer) { router.push(`/login?returnTo=${encodeURIComponent(chosenSlotReturnTo())}`); return; }
    if (!customer.emailVerifiedAt) { setError("Verify your email before confirming an appointment."); return; }
    const parsed = bookingDetailsSchema.safeParse({ name, email, phone, note });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your contact details and try again."); return; }
    setError("");
    setStep(4);
  }

  async function confirmBooking() {
    if (!selectedSlot || !selectedService || saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceId, staffId, startAt: selectedSlot.startAt, name, email, phone, note }) });
      const body = await response.json();
      if (response.status === 401) { router.push(`/login?returnTo=${encodeURIComponent(chosenSlotReturnTo())}`); setSaving(false); return; }
      if (response.status === 409) { setError(body.error || "This time was just taken. Please choose another."); setStep(2); setSaving(false); return; }
      if (!response.ok) throw new Error(body.error || "We could not save this appointment. Please try again.");
      router.push(`/bookings/${body.booking.referenceNumber}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not save this appointment. Please try again.");
      setSaving(false);
    }
  }

  if (!services.length) return <div className="booking-message"><h2>No active services are available.</h2><p>Please check back soon or contact the salon.</p><Link className="button button-secondary" href="/services">View services</Link></div>;

  return <div className="booking-wizard">
    <ol className="booking-progress" aria-label="Booking progress">{steps.map((label, index) => <li className={index === step ? "is-current" : index < step ? "is-complete" : ""} key={label} aria-current={index === step ? "step" : undefined}><span>{index < step ? "✓" : index + 1}</span><b>{label}</b></li>)}</ol>
    {error ? <p className="form-message form-error booking-error" role="alert">{error}</p> : null}

    {step === 0 ? <section className="booking-step"><p className="eyebrow">Step 1 of 5</p><h2>Choose a service</h2><p>Choose the care you’d like and review its duration and price.</p><label className="field"><span>Service</span><select value={serviceId} onChange={(event) => { setServiceId(event.target.value); setStaffId("ANY"); setDate(""); setSelectedStartAt(""); }}><option value="" disabled>Select a service</option>{services.map((service) => <option value={service.id} key={service.id}>{service.name} · {service.durationMinutes} min · {currency} {service.price}{service.priceIsEstimate ? " · estimated" : ""}</option>)}</select></label>{selectedService ? <div className="booking-service-summary"><span>{selectedService.category}</span><strong>{selectedService.name}</strong><span>{selectedService.durationMinutes} minutes · {selectedService.priceIsEstimate ? "Estimated price · " : ""}{currency} {selectedService.price}</span></div> : null}<button className="button button-primary" type="button" onClick={() => { setError(""); setStep(1); }}>Choose a stylist</button></section> : null}

    {step === 1 ? <section className="booking-step"><p className="eyebrow">Step 2 of 5</p><h2>Choose a stylist</h2><p>Choose a stylist or let BookWise find anyone who can take your appointment.</p><label className="field"><span>Stylist</span><select value={staffId} onChange={(event) => { setStaffId(event.target.value); setDate(""); setSelectedStartAt(""); }}><option value="ANY">Any available stylist</option>{availableStylists.map((stylist) => <option key={stylist.id} value={stylist.id}>{stylist.name}</option>)}</select></label>{availableStylists.length ? <ul className="booking-stylist-list">{availableStylists.map((stylist) => <li key={stylist.id}>{stylist.name}</li>)}</ul> : <p>No active stylist is currently linked to this service.</p>}<div className="booking-step-actions"><button className="button button-secondary" type="button" onClick={() => setStep(0)}>Back</button><button className="button button-primary" type="button" onClick={() => { setError(""); setStep(2); }}>Choose a time</button></div></section> : null}

    {step === 2 ? <section className="booking-step"><p className="eyebrow">Step 3 of 5</p><h2>Choose a date and time</h2><p>Only dates and times returned as available can be selected.</p><label className="field"><span>Month</span><input type="month" value={month} onChange={(event) => { setMonth(event.target.value); setDate(""); setSelectedStartAt(""); }} /></label><label className="field"><span>Available date</span><select value={date} onChange={(event) => { setDate(event.target.value); setSelectedStartAt(""); }} disabled={loadingDays || !days.length}><option value="">{loadingDays ? "Loading available dates…" : days.length ? "Choose an available date" : "No available dates this month"}</option>{days.map((day) => <option value={day} key={day}>{new Intl.DateTimeFormat("en", { timeZone: timezone, weekday: "long", month: "long", day: "numeric" }).format(new Date(`${day}T12:00:00Z`))}</option>)}</select></label>{loadingSlots ? <p role="status">Loading available times…</p> : date && slots.length ? <div className="booking-slot-grid" role="group" aria-label="Available appointment times">{slots.map((slot) => <button className={selectedStartAt === slot.startAt ? "booking-slot is-selected" : "booking-slot"} type="button" aria-pressed={selectedStartAt === slot.startAt} key={slot.startAt} onClick={() => setSelectedStartAt(slot.startAt)}>{displayTime(slot.startAt, timezone)}<span>{selectedStartAt === slot.startAt ? "Selected" : "Available"}</span></button>)}</div> : date ? <p className="booking-empty">No times are available on this date. Choose another date.</p> : null}<div className="booking-step-actions"><button className="button button-secondary" type="button" onClick={() => setStep(1)}>Back</button><button className="button button-primary" type="button" onClick={continueFromSlot}>Continue to your details</button></div></section> : null}

    {step === 3 ? <section className="booking-step"><p className="eyebrow">Step 4 of 5</p><h2>Your details</h2>{!customer ? <><p>Sign in is required before you enter booking details. Your selected service, stylist and time will be kept.</p><Link className="button button-primary" href={`/login?returnTo=${encodeURIComponent(chosenSlotReturnTo())}`}>Sign in to continue</Link></> : !customer.emailVerifiedAt ? <><p>Confirm your email before continuing to booking review.</p><Link className="button button-secondary" href={`/verify-email?email=${encodeURIComponent(customer.email)}`}>Verify your email</Link></> : <form className="booking-details-form" onSubmit={submitDetails}><label className="field"><span>Name</span><input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} required /></label><label className="field"><span>Email</span><input type="email" value={email} readOnly aria-describedby="booking-account-email" /><small id="booking-account-email">This must match your signed-in account.</small></label><label className="field"><span>Phone <small>(optional)</small></span><input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={40} /></label><label className="field"><span>Note <small>(optional)</small></span><textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} rows={3} /></label><div className="booking-step-actions"><button className="button button-secondary" type="button" onClick={() => setStep(2)}>Back</button><button className="button button-primary" type="submit">Review appointment</button></div></form>}</section> : null}

    {step === 4 && selectedService && selectedSlot ? <section className="booking-step"><p className="eyebrow">Step 5 of 5</p><h2>Review your appointment</h2><dl className="booking-review"><div><dt>Service</dt><dd>{selectedService.name}</dd></div><div><dt>Duration</dt><dd>{selectedService.durationMinutes} minutes</dd></div><div><dt>Stylist</dt><dd>{staffId === "ANY" ? availableStylists.find((stylist) => selectedSlot.staffIds.includes(stylist.id))?.name ?? "Any available stylist" : availableStylists.find((stylist) => stylist.id === staffId)?.name}</dd></div><div><dt>Date and time</dt><dd>{displayDateTime(selectedSlot.startAt, timezone)} ({timezone})</dd></div><div><dt>Price</dt><dd>{currency} {selectedService.price}{selectedService.priceIsEstimate ? " · estimated" : ""}</dd></div><div><dt>Payment</dt><dd>Pay at salon</dd></div><div><dt>Contact</dt><dd>{name} · {email}{phone ? ` · ${phone}` : ""}</dd></div><div><dt>Cancellation policy</dt><dd>Please make changes at least {cancellationWindowHours} hours before your appointment.</dd></div></dl><div className="booking-step-actions"><button className="button button-secondary" type="button" onClick={() => setStep(3)}>Back to details</button><button className="button button-primary" type="button" disabled={saving} onClick={confirmBooking}>{saving ? "Saving appointment…" : "Confirm booking"}</button></div></section> : null}
  </div>;
}
