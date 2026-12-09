import { useState } from "react";
import Button from "../../../components/common/Button.jsx";

const actionFields = {
  "rent-payment": [
    { name: "amount", label: "Amount received", type: "number", min: 1, required: true },
    { name: "paymentMethod", label: "Payment method", type: "select", choices: ["cash", "upi", "bank_transfer", "card"] },
    { name: "transactionId", label: "Transaction ID", type: "text" },
    { name: "paidAt", label: "Payment date", type: "date" },
    { name: "notes", label: "Notes", type: "textarea" },
  ],
  "deposit-payment": [
    { name: "amount", label: "Amount received", type: "number", min: 0.01, required: true },
    { name: "paymentMethod", label: "Payment method", type: "select", choices: ["cash", "upi", "bank_transfer", "card"] },
    { name: "transactionId", label: "Transaction ID", type: "text" },
  ],
  "deposit-settle": [
    { name: "deductedAmount", label: "Amount deducted", type: "number", min: 0, required: true },
    { name: "refundedAmount", label: "Amount refunded", type: "number", min: 0, required: true },
    { name: "deductionReason", label: "Deduction reason", type: "textarea" },
  ],
  "tenant-vacate": [
    { name: "actualCheckOutDate", label: "Actual check-out date", type: "date", required: true },
  ],
  "tenant-transfer": [
    { name: "bedId", label: "Destination bed", type: "reference", optionsKey: "beds", required: true },
    { name: "transferDate", label: "Transfer date", type: "date", required: true },
    { name: "monthlyRent", label: "New monthly rent (optional)", type: "number", min: 1 },
  ],
};

const numberFields = new Set(["amount", "deductedAmount", "refundedAmount", "monthlyRent"]);

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
};

function RecordActionForm({ open, kind, record, options = {}, saving, error, onClose, onSubmit }) {
  const [values, setValues] = useState(() => {
    if (kind === "deposit-settle") {
      return { deductedAmount: "0", refundedAmount: String(record?.paidAmount || 0) };
    }
    if (kind === "tenant-vacate") return { actualCheckOutDate: today() };
    if (kind === "tenant-transfer") return { transferDate: today() };
    return {};
  });
  const [validationError, setValidationError] = useState("");
  if (!open || !kind) return null;
  const fields = actionFields[kind] || [];

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (
      kind === "deposit-settle" &&
      Math.round((Number(values.deductedAmount || 0) + Number(values.refundedAmount || 0)) * 100) !==
        Math.round(Number(record?.paidAmount || 0) * 100)
    ) {
      setValidationError("Deducted and refunded amounts must equal the collected deposit.");
      return;
    }
    if (kind === "deposit-settle" && Number(values.deductedAmount) > 0 && !values.deductionReason?.trim()) {
      setValidationError("Add a reason for the deposit deduction.");
      return;
    }
    const payload = {};
    for (const field of fields) {
      const value = values[field.name];
      if (value !== "" && value !== undefined) {
        payload[field.name] = numberFields.has(field.name) ? Number(value) : value;
      }
    }
    const result = await onSubmit(payload);
    if (result) {
      onClose();
    }
  };

  const labels = {
    "rent-payment": "Record rent payment",
    "deposit-payment": "Record deposit payment",
    "deposit-settle": "Settle deposit",
    "tenant-vacate": "Vacate tenant",
    "tenant-transfer": "Transfer tenant",
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="record-action-title" className="w-full max-w-xl rounded-2xl border border-border bg-surface shadow-popover">
        <header className="border-b border-border px-5 py-4">
          <h2 id="record-action-title" className="font-semibold text-main">{labels[kind] || "Record transaction"}</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {record?.tenantId?.userId?.name || record?.userId?.name || "Selected record"}
            {kind === "tenant-vacate" || kind === "tenant-transfer"
              ? ` · ${record?.propertyId?.name || "Property"} · Room ${record?.roomId?.roomNumber || "—"} · Bed ${record?.bedId?.bedNumber || "—"}`
              : ""}
            {record?.rentAmount
              ? ` · Remaining ${Math.max(0, record.rentAmount - (record.paidAmount || 0))}`
              : record?.paidAmount !== undefined
                ? ` · Collected ${record.paidAmount}`
                : ""}
          </p>
        </header>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {(error || validationError) && (
              <p className="sm:col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {validationError || error}
              </p>
            )}
            {fields.map((field) => (
              <label key={field.name} className={`grid gap-1.5 text-sm font-medium text-main ${field.type === "textarea" ? "sm:col-span-2" : ""}`}>
                {field.label}
                {field.type === "select" ? (
                  <select
                    className="min-h-11 rounded-lg border border-border bg-surface px-3"
                    required={field.required}
                    value={values[field.name] || ""}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, [field.name]: event.target.value }));
                      setValidationError("");
                    }}
                  >
                    <option value="" disabled>Choose a method</option>
                    {field.choices.map((choice) => <option key={choice} value={choice}>{choice.replace("_", " ")}</option>)}
                  </select>
                ) : field.type === "reference" ? (
                  <select
                    className="min-h-11 rounded-lg border border-border bg-surface px-3"
                    required={field.required}
                    value={values[field.name] || ""}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, [field.name]: event.target.value }));
                      setValidationError("");
                    }}
                  >
                    <option value="" disabled>Choose an available bed</option>
                    {(options[field.optionsKey] || []).map((bed) => (
                      <option key={bed._id} value={bed._id}>
                        {bed.propertyId?.name || "Property"} · Room {bed.roomId?.roomNumber || "—"} · Bed {bed.bedNumber} · {bed.monthlyRent}
                      </option>
                    ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    rows={3}
                    className="rounded-lg border border-border bg-surface px-3 py-2"
                    value={values[field.name] || ""}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, [field.name]: event.target.value }));
                      setValidationError("");
                    }}
                  />
                ) : (
                  <input
                    type={field.type}
                    min={field.min}
                    max={
                      field.name === "amount" && kind === "rent-payment"
                        ? Math.max(0, Number(record?.rentAmount || 0) - Number(record?.paidAmount || 0))
                        : field.name === "amount" && kind === "deposit-payment"
                          ? Math.max(0, Number(record?.totalAmount || 0) - Number(record?.paidAmount || 0))
                          : undefined
                    }
                    required={field.required}
                    className="min-h-11 rounded-lg border border-border bg-surface px-3"
                    value={values[field.name] || ""}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, [field.name]: event.target.value }));
                      setValidationError("");
                    }}
                  />
                )}
              </label>
            ))}
          </div>
          <footer className="flex justify-end gap-2 border-t border-border px-5 py-4">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {kind === "tenant-transfer" ? "Confirm transfer" : kind === "tenant-vacate" ? "Confirm checkout" : "Save transaction"}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default RecordActionForm;
