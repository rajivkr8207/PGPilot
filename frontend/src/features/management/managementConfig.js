export const RESOURCE_META = {
  managers: {
    title: "Managers",
    description: "Create manager accounts and manage property assignments.",
    endpoint: "/manager-assignments",
    listKey: "assignments",
  },
  properties: {
    title: "Properties",
    description: "Manage the properties in your organization.",
    endpoint: "/properties/my",
    writeEndpoint: "/properties",
    listKey: "properties",
  },
  rooms: {
    title: "Rooms",
    description: "Manage rooms and floor details for assigned properties.",
    endpoint: "/rooms",
    listKey: "rooms",
  },
  beds: {
    title: "Beds",
    description: "Track bed availability, occupancy, and monthly rent.",
    endpoint: "/beds",
    listKey: "beds",
  },
  tenants: {
    title: "Tenants",
    description: "Manage tenant admissions, assignments, and stay details.",
    endpoint: "/tenants",
    listKey: "tenants",
  },
  rents: {
    title: "Rent",
    description: "Create and track monthly rent records.",
    endpoint: "/rents",
    listKey: "rents",
  },
  deposits: {
    title: "Deposits",
    description: "Track tenant security deposits.",
    endpoint: "/deposits",
    listKey: "deposits",
  },
  "meter-readings": {
    title: "Meter readings",
    description: "Record electricity meter readings by room.",
    endpoint: "/meter-readings",
    listKey: "readings",
  },
  "electric-bills": {
    title: "Electric bills",
    description: "Create and review electricity bills from meter readings.",
    endpoint: "/electric-bills",
    listKey: "bills",
  },
  payments: {
    title: "Payments",
    description: "Record and review offline rent or electricity payments.",
    endpoint: "/payments",
    listKey: "payments",
  },
  complaints: {
    title: "Complaints",
    description: "Review and resolve resident complaints.",
    endpoint: "/complaints",
    listKey: "complaints",
  },
  "food-menus": {
    title: "Food menus",
    description: "Publish a weekly meal plan for your properties.",
    endpoint: "/food-menus",
    listKey: "menus",
  },
};

export const OWNER_RESOURCES = [
  "managers",
  "properties",
  "rooms",
  "beds",
  "tenants",
  "rents",
  "deposits",
  "meter-readings",
  "electric-bills",
  "payments",
  "complaints",
  "food-menus",
];

export const MANAGER_RESOURCES = [
  "rooms",
  "beds",
  "tenants",
  "rents",
  "meter-readings",
  "electric-bills",
  "payments",
  "complaints",
  "food-menus",
];

const field = (name, label, type = "text", extra = {}) => ({
  name,
  label,
  type,
  ...extra,
});

export const getResourceFields = (resource, mode) => {
  const isEdit = mode === "edit";
  switch (resource) {
    case "managers":
      return isEdit
        ? [
            field("status", "Assignment status", "select", {
              required: true,
              choices: ["active", "inactive"],
            }),
            field("endDate", "Assignment end date", "date"),
            field("notes", "Notes", "textarea"),
          ]
        : [
            field("name", "Full name", "text", { required: true }),
            field("username", "Username", "text", { required: true }),
            field("email", "Email address", "email"),
            field("phone", "Phone number", "tel"),
            field("password", "Temporary password", "password", { required: true }),
            field("propertyIds", "Assign properties", "multiselect", {
              required: true,
              optionsKey: "properties",
            }),
          ];
    case "properties":
      return [
        field("name", "Property name", "text", { required: !isEdit }),
        field("address", "Address", "text", { required: !isEdit }),
        field("city", "City", "text", { required: !isEdit }),
        field("state", "State", "text", { required: !isEdit }),
        field("pincode", "PIN code", "text", { required: !isEdit }),
        field("contactNumber", "Contact phone", "tel", { required: !isEdit }),
        field("genderType", "Property type", "select", {
          choices: ["boys", "girls", "co_living"],
        }),
        field("totalFloors", "Number of floors", "number", { min: 1 }),
        field("description", "Description", "textarea"),
      ];
    case "rooms":
      return [
        ...(!isEdit
          ? [field("propertyId", "Property", "select", { required: true, optionsKey: "properties" })]
          : []),
        field("roomNumber", "Room number", "text", { required: !isEdit }),
        field("floorNumber", "Floor number", "number", { min: 0 }),
        field("status", "Status", "select", {
          choices: ["active", "inactive", "maintenance"],
        }),
        field("description", "Description", "textarea"),
        field("amenitiesText", "Amenities", "textarea", {
          hint: "Enter one amenity per line.",
        }),
      ];
    case "beds":
      return [
        ...(!isEdit
          ? [
              field("propertyId", "Property", "select", { required: true, optionsKey: "properties" }),
              field("roomId", "Room", "select", { required: true, optionsKey: "rooms" }),
            ]
          : []),
        field("bedNumber", "Bed number", "text", { required: !isEdit }),
        field("bedType", "Bed type", "select", { choices: ["single", "double", "bunk"] }),
        field("monthlyRent", "Monthly rent", "number", { min: 1, required: !isEdit }),
        ...(isEdit
          ? [
              field("status", "Status", "select", {
                choices: ["available", "maintenance", "inactive"],
              }),
            ]
          : []),
        field("description", "Description", "textarea"),
      ];
    case "tenants":
      return isEdit
        ? [
            field("tenantCode", "Tenant code"),
            field("fatherName", "Father / guardian name"),
            field("monthlyRent", "Monthly rent", "number", { min: 1 }),
            field("status", "Stay status", "select", {
              choices: ["active", "notice_period", "vacated"],
            }),
            field("notes", "Notes", "textarea"),
          ]
        : [
            field("propertyId", "Property", "select", { required: true, optionsKey: "properties" }),
            field("roomId", "Room", "select", { required: true, optionsKey: "rooms" }),
            field("bedId", "Bed", "select", { required: true, optionsKey: "beds" }),
            field("name", "Full name", "text", { required: true }),
            field("username", "Username", "text", { required: true }),
            field("email", "Email address", "email"),
            field("phone", "Phone number", "tel"),
            field("password", "Temporary password", "password", { required: true }),
            field("checkInDate", "Check-in date", "date", { required: true }),
            field("expectedCheckOutDate", "Expected check-out", "date"),
            field("monthlyRent", "Monthly rent (optional)", "number", { min: 1 }),
            field("tenantCode", "Tenant code"),
          ];
    case "rents":
      return isEdit
        ? [
            field("rentAmount", "Rent amount", "number", { min: 1 }),
            field("dueDate", "Due date", "date"),
            field("notes", "Notes", "textarea"),
          ]
        : [
            field("propertyId", "Property", "select", { required: true, optionsKey: "properties" }),
            field("roomId", "Room", "select", { required: true, optionsKey: "rooms" }),
            field("tenantId", "Tenant", "select", { required: true, optionsKey: "tenants" }),
            field("billingMonth", "Billing month", "number", { min: 1, max: 12, required: true }),
            field("billingYear", "Billing year", "number", { min: 2020, max: 2100, required: true }),
            field("rentAmount", "Rent amount", "number", { min: 1, required: true }),
            field("dueDate", "Due date", "date", { required: true }),
            field("notes", "Notes", "textarea"),
          ];
    case "deposits":
      return [
        field("propertyId", "Property", "select", { required: true, optionsKey: "properties" }),
        field("tenantId", "Tenant", "select", { required: true, optionsKey: "tenants" }),
        field("totalAmount", "Deposit amount", "number", { min: 1, required: true }),
        field("depositDate", "Deposit date", "date"),
        field("notes", "Notes", "textarea"),
      ];
    case "meter-readings":
      return isEdit
        ? [
            field("currentReading", "Current reading", "number", { min: 0 }),
            field("notes", "Notes", "textarea"),
          ]
        : [
            field("propertyId", "Property", "select", { required: true, optionsKey: "properties" }),
            field("roomId", "Room", "select", { required: true, optionsKey: "rooms" }),
            field("currentReading", "Current reading", "number", { min: 0, required: true }),
            field("readingDate", "Reading date", "date"),
            field("notes", "Notes", "textarea"),
          ];
    case "electric-bills":
      return isEdit
        ? [
            field("ratePerUnit", "Rate per unit", "number", { min: 0 }),
            field("dueDate", "Due date", "date"),
            field("notes", "Notes", "textarea"),
          ]
        : [
            field("meterReadingId", "Meter reading", "select", { required: true, optionsKey: "meterReadings" }),
            field("tenantId", "Tenant (optional)", "select", { optionsKey: "tenants" }),
            field("billingMonth", "Billing month", "number", { min: 1, max: 12, required: true }),
            field("billingYear", "Billing year", "number", { min: 2020, max: 2100, required: true }),
            field("ratePerUnit", "Rate per unit", "number", { min: 0, required: true }),
            field("dueDate", "Due date", "date", { required: true }),
            field("notes", "Notes", "textarea"),
          ];
    case "payments":
      return isEdit
        ? [
            field("status", "Payment status", "select", {
              required: true,
              choices: ["pending", "success", "failed", "refunded"],
            }),
            field("notes", "Notes", "textarea"),
          ]
        : [
            field("propertyId", "Property", "select", { required: true, optionsKey: "properties" }),
            field("tenantId", "Tenant", "select", { required: true, optionsKey: "tenants" }),
            field("rentId", "Rent record (optional)", "select", { optionsKey: "rents" }),
            field("electricBillId", "Electricity bill (optional)", "select", { optionsKey: "electricBills" }),
            field("amount", "Amount", "number", { min: 1, required: true }),
            field("paymentType", "Payment type", "select", {
              required: true,
              choices: ["rent", "electricity", "other"],
            }),
            field("paymentMethod", "Payment method", "select", {
              required: true,
              choices: ["cash", "upi", "bank_transfer", "card"],
            }),
            field("transactionId", "Transaction ID"),
            field("paymentDate", "Payment date", "date"),
            field("notes", "Notes", "textarea"),
          ];
    case "complaints":
      return [
        field("status", "Status", "select", {
          required: true,
          choices: ["open", "in_progress", "resolved", "rejected"],
        }),
        field("resolutionNote", "Resolution note", "textarea"),
      ];
    case "food-menus":
      return [
        ...(!isEdit
          ? [field("propertyId", "Property", "select", { required: true, optionsKey: "properties" })]
          : []),
        ...(!isEdit
          ? [
              field("day", "Day", "select", {
                required: true,
                choices: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
              }),
            ]
          : []),
        ...["breakfast", "lunch", "snacks", "dinner"].flatMap((meal) => [
          field(`${meal}Items`, `${meal[0].toUpperCase()}${meal.slice(1)} items`, "textarea", {
            hint: "Enter one menu item per line.",
          }),
          field(`${meal}StartTime`, `${meal[0].toUpperCase()}${meal.slice(1)} start time`, "time"),
          field(`${meal}EndTime`, `${meal[0].toUpperCase()}${meal.slice(1)} end time`, "time"),
        ]),
        field("isActive", "Menu is active", "checkbox"),
        field("notes", "Notes", "textarea"),
      ];
    default:
      return [];
  }
};

export const resourceActions = {
  managers: { canCreate: true, canEdit: true },
  properties: { canCreate: true, canEdit: true, canDelete: true, statusChoices: ["active", "inactive"] },
  rooms: { canCreate: true, canEdit: true, canDeleteOwnerOnly: true, statusChoices: ["active", "inactive", "maintenance"] },
  beds: { canCreate: true, canEdit: true, canDelete: true, statusChoices: ["available", "maintenance", "inactive"] },
  tenants: { canCreate: true, canEdit: true, statusChoices: ["active", "notice_period", "vacated"] },
  rents: { canCreate: true, canEdit: true, canDeleteOwnerOnly: true },
  deposits: { canCreate: true },
  "meter-readings": { canCreate: true, canEdit: true, canDelete: true },
  "electric-bills": { canCreate: true, canEdit: true, canDelete: true, canCancel: true },
  payments: { canCreate: true, canEdit: true },
  complaints: { canEdit: true },
  "food-menus": { canCreate: true, canEdit: true, canDelete: true },
};
