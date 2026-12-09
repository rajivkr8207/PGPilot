import { useState } from "react";
import { X } from "lucide-react";
import Button from "../../../components/common/Button.jsx";
import { getResourceFields } from "../managementConfig.js";

const dateValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const initialFormValues = (resource, mode, record, initialValues) => {
  if (mode === "create") {
    if (resource === "rents") {
      const now = new Date();
      return { billingMonth: now.getMonth() + 1, billingYear: now.getFullYear(), ...initialValues };
    }
    if (resource === "electric-bills") {
      const now = new Date();
      return { billingMonth: now.getMonth() + 1, billingYear: now.getFullYear(), ...initialValues };
    }
    if (resource === "food-menus") {
      return { isActive: true, ...initialValues };
    }
    return initialValues;
  }

  const values = { ...record };
  if (resource === "managers") {
    values.status = record.status;
    values.endDate = dateValue(record.endDate);
  }
  if (resource === "tenants") {
    values.monthlyRent = record.monthlyRent;
  }
  if (resource === "rooms") {
    values.amenitiesText = (record.amenities || []).join("\n");
  }
  if (resource === "food-menus") {
    for (const meal of ["breakfast", "lunch", "snacks", "dinner"]) {
      values[`${meal}Items`] = (record.meals?.[meal]?.items || []).join("\n");
      values[`${meal}StartTime`] = record.meals?.[meal]?.startTime || "";
      values[`${meal}EndTime`] = record.meals?.[meal]?.endTime || "";
    }
  }
  for (const key of ["dueDate", "depositDate", "readingDate", "paymentDate", "checkInDate", "expectedCheckOutDate"]) {
    if (values[key]) values[key] = dateValue(values[key]);
  }
  return { ...values, ...initialValues };
};

const numericFields = new Set([
  "totalFloors",
  "floorNumber",
  "monthlyRent",
  "rentAmount",
  "billingMonth",
  "billingYear",
  "totalAmount",
  "currentReading",
  "ratePerUnit",
  "amount",
  "unitsConsumed",
]);

const getEditableFields = (resource, mode, record) => {
  const fields = getResourceFields(resource, mode);
  if (resource === "beds" && mode === "edit" && record?.status === "occupied") {
    return fields.filter((item) => item.name !== "status");
  }
  return fields;
};

const toPayload = (resource, mode, values, fields) => {
  const payload = {};
  for (const item of fields) {
    const value = values[item.name];
    if (item.type === "multiselect") {
      payload[item.name] = Array.isArray(value) ? value : [];
    } else if (item.type === "checkbox") {
      payload[item.name] = Boolean(value);
    } else if (numericFields.has(item.name)) {
      if (value !== "" && value !== undefined) payload[item.name] = Number(value);
    } else if (value !== "" && value !== undefined) {
      payload[item.name] = value;
    }
  }

  if (resource === "managers" && mode === "create") {
    return {
      manager: {
        name: payload.name,
        username: payload.username,
        password: payload.password,
        ...(payload.email ? { email: payload.email } : {}),
        ...(payload.phone ? { phone: payload.phone } : {}),
      },
      propertyIds: payload.propertyIds,
    };
  }

  if (resource === "tenants" && mode === "create") {
    const {
      name,
      username,
      email,
      phone,
      password,
      ...tenantDetails
    } = payload;
    return {
      ...tenantDetails,
      user: {
        name,
        username,
        password,
        ...(email ? { email } : {}),
        ...(phone ? { phone } : {}),
      },
    };
  }

  if (resource === "rooms" && payload.amenitiesText !== undefined) {
    payload.amenities = payload.amenitiesText
      .split(/\r?\n/)
      .map((amenity) => amenity.trim())
      .filter(Boolean);
    delete payload.amenitiesText;
  }

  if (resource === "food-menus") {
    const meals = {};
    for (const meal of ["breakfast", "lunch", "snacks", "dinner"]) {
      meals[meal] = {
        items: String(payload[`${meal}Items`] || "")
          .split(/\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean),
        ...(payload[`${meal}StartTime`] ? { startTime: payload[`${meal}StartTime`] } : {}),
        ...(payload[`${meal}EndTime`] ? { endTime: payload[`${meal}EndTime`] } : {}),
      };
      delete payload[`${meal}Items`];
      delete payload[`${meal}StartTime`];
      delete payload[`${meal}EndTime`];
    }
    payload.meals = meals;
  }

  if (resource === "managers" && mode === "edit" && !payload.endDate) {
    payload.endDate = null;
  }
  return payload;
};

function ResourceForm({
  open,
  resource,
  mode,
  record,
  initialValues = {},
  options,
  optionsLoading,
  optionsError,
  saving,
  error,
  onClose,
  onSubmit,
}) {
  const [values, setValues] = useState(() => initialFormValues(resource, mode, record, initialValues));
  const [contactError, setContactError] = useState("");
  const fields = getEditableFields(resource, mode, record);

  if (!open) return null;

  const updateValue = (name, value) => {
    setValues((current) => {
      const next = { ...current, [name]: value };
      if (name === "propertyId") {
        next.roomId = "";
        next.bedId = "";
      } else if (name === "roomId") {
        next.bedId = "";
      }
      return next;
    });
    setContactError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const settingMaintenance = ["rooms", "beds"].includes(resource) &&
      values.status === "maintenance" &&
      record?.status !== "maintenance";
    if (settingMaintenance && !values.description?.trim()) {
      setContactError("Add a short maintenance reason in the description field.");
      return;
    }
    if (
      ((resource === "managers" && mode === "create") ||
        (resource === "tenants" && mode === "create")) &&
      !values.email &&
      !values.phone
    ) {
      setContactError("Enter an email address or phone number.");
      return;
    }
    if (
      resource === "managers" &&
      mode === "create" &&
      (!Array.isArray(values.propertyIds) || values.propertyIds.length === 0)
    ) {
      setContactError("Select at least one property for this manager.");
      return;
    }
    const result = await onSubmit(toPayload(resource, mode, values, fields));
    if (result) onClose();
  };

  const renderField = (item) => {
    const value = values[item.name] ?? "";
    const isMaintenanceDescription = item.name === "description" &&
      values.status === "maintenance" &&
      record?.status !== "maintenance";
    const fieldLabel = isMaintenanceDescription ? "Maintenance reason / notes" : item.label;
    const inputClass =
      "min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-main focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
    if (item.type === "multiselect") {
      const selected = Array.isArray(value) ? value : [];
      const choices = options[item.optionsKey] || [];

      return (
        <fieldset key={item.name} className="grid gap-2 sm:col-span-2">
          <legend className="text-sm font-medium text-main">{item.label}</legend>
          {choices.length ? (
            <div className="grid max-h-40 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
              {choices.map((choice) => (
                <label key={choice._id} className="flex items-center gap-2 text-sm text-main">
                  <input
                    type="checkbox"
                    checked={selected.includes(choice._id)}
                    onChange={(event) =>
                      updateValue(
                        item.name,
                        event.target.checked
                          ? [...selected, choice._id]
                          : selected.filter((id) => id !== choice._id),
                      )
                    }
                  />
                  <span className="truncate">{choice.name || choice.roomNumber || choice._id}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-3 text-sm text-[var(--text-secondary)]">
              No properties available to assign.
            </p>
          )}
        </fieldset>
      );
    }

    let choices = item.optionsKey ? options[item.optionsKey] || [] : item.choices || [];
    if (item.optionsKey === "rooms" && values.propertyId) {
      choices = choices.filter((choice) => String(choice.propertyId?._id || choice.propertyId) === String(values.propertyId));
    }
    if (item.optionsKey === "beds" && values.propertyId) {
      choices = choices.filter((choice) => String(choice.propertyId?._id || choice.propertyId) === String(values.propertyId));
    }
    if (item.optionsKey === "beds" && values.roomId) {
      choices = choices.filter((choice) => String(choice.roomId?._id || choice.roomId) === String(values.roomId));
    }

    return (
      <label key={item.name} className={`grid gap-1.5 text-sm font-medium text-main ${item.type === "textarea" ? "sm:col-span-2" : ""}`}>
        {fieldLabel}
        {item.type === "textarea" ? (
          <textarea
            rows={3}
            className={`${inputClass} min-h-24 py-2`}
            value={value}
            required={item.required || isMaintenanceDescription}
            onChange={(event) => updateValue(item.name, event.target.value)}
          />
        ) : item.type === "select" ? (
          <select
            className={inputClass}
            value={value}
            required={item.required || isMaintenanceDescription}
            onChange={(event) => updateValue(item.name, event.target.value)}
          >
            <option value="" disabled={item.required}>
              {item.required ? "Choose an option" : "Select an option"}
            </option>
            {choices.map((choice) => {
              const optionValue = choice._id || choice;
              let label = choice;
              if (item.optionsKey === "properties") {
                label = [choice.name, choice.city].filter(Boolean).join(" · ");
              } else if (item.optionsKey === "rooms") {
                label = `Room ${choice.roomNumber} · ${choice.propertyId?.name || "Property"}`;
              } else if (item.optionsKey === "beds") {
                label = `Bed ${choice.bedNumber} · Room ${choice.roomId?.roomNumber || ""}`;
              } else if (item.optionsKey === "tenants") {
                label = choice.userId?.name || choice.tenantCode || "Tenant";
              } else if (item.optionsKey === "meterReadings") {
                label = `${choice.propertyId?.name || "Property"} · ${choice.unitsConsumed} units · ${new Date(choice.readingDate).toLocaleDateString("en-IN")}`;
              } else if (item.optionsKey === "rents") {
                label = `${choice.tenantId?.userId?.name || "Tenant"} · ${choice.billingMonth}/${choice.billingYear}`;
              } else if (item.optionsKey === "electricBills") {
                label = `${choice.tenantId?.userId?.name || "Tenant"} · ${choice.billingMonth}/${choice.billingYear}`;
              }
              return <option key={optionValue} value={optionValue}>{label}</option>;
            })}
          </select>
        ) : item.type === "checkbox" ? (
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={Boolean(value)}
            onChange={(event) => updateValue(item.name, event.target.checked)}
          />
        ) : (
          <input
            className={inputClass}
            type={item.type}
            value={value}
            required={item.required || isMaintenanceDescription}
            min={item.min}
            max={item.max}
            onChange={(event) => updateValue(item.name, event.target.value)}
          />
        )}
        {(item.hint || isMaintenanceDescription) && (
          <span className="text-xs font-normal text-[var(--text-secondary)]">
            {isMaintenanceDescription ? "Stored with this room or bed record for staff reference." : item.hint}
          </span>
        )}
      </label>
    );
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="resource-form-title"
        className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface shadow-popover"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 id="resource-form-title" className="font-semibold text-main">
              {mode === "create" ? `Add ${resource.replace("-", " ")}` : `Update ${resource.replace("-", " ")}`}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Fields follow the server validation rules for this record.
            </p>
          </div>
          <button type="button" className="grid size-8 place-items-center rounded-lg hover:bg-surface-soft" onClick={onClose} disabled={saving} aria-label="Close form">
            <X size={18} />
          </button>
        </header>
        <form onSubmit={handleSubmit} className="max-h-[calc(92vh-78px)] overflow-y-auto">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {optionsLoading && (
              <p className="sm:col-span-2 text-sm text-[var(--text-secondary)]">Loading property and record choices...</p>
            )}
            {optionsError && (
              <p className="sm:col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{optionsError}</p>
            )}
            {error && (
              <p className="sm:col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>
            )}
            {contactError && (
              <p className="sm:col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{contactError}</p>
            )}
            {fields.map(renderField)}
          </div>
          <footer className="flex justify-end gap-2 border-t border-border px-5 py-4">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={saving || Boolean(optionsError) || (optionsLoading && fields.some((item) => item.optionsKey))}>
              {mode === "create" ? "Create record" : "Save changes"}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default ResourceForm;
