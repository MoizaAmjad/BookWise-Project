import type { Metadata } from "next";
import { PublicHeading } from "@/components/public/public-heading";

export const metadata: Metadata = { title: "Frequently asked questions", description: "Answers about booking, appointment times and payment at BookWise." };

const questions = [
  ["How do I book an appointment?", "Choose a service, pick a stylist and an available time, then confirm your appointment."],
  ["Can I pay online?", "No. Version 1 appointments are paid at the salon. BookWise does not collect card details."],
  ["How do I change an appointment?", "Sign in to your BookWise account to view and manage your appointments, subject to the salon cancellation policy."],
  ["Which timezone are appointment times shown in?", "Appointment times are shown in the salon’s local timezone."],
];

export default function FaqPage() {
  return <div className="public-shell"><PublicHeading eyebrow="Here to help" title="Frequently asked questions." intro="A few helpful answers before you book." /><div className="faq-list">{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></div>;
}
