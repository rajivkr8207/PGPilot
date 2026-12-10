# Product Requirements Document (PRD) — PG Owner & Management Software

## 1. Overview
A role-based Paying Guest (PG) management platform that connects **Super Admin**, **PG Owners**, **PG Managers**, and **Tenants** in a simple, direct architecture without organization or multi-property overhead. Every operational entity connects directly to the PG Owner (`User`), and assigned PG Managers share full operational access.

---

## 2. User Roles
1. **Super Admin (`superadmin`)**: Platform-level administrator.
2. **PG Owner (`pgowner`)**: Owns and manages their PG, rooms, beds, managers, tenants, billing, food menu, and complaints.
3. **PG Manager (`pgmanager`)**: Operational manager assigned by a PG Owner (`ManagerAssignment`) to help run day-to-day PG operations.
4. **Tenant (`tenant`)**: Resident staying in an assigned room and bed.

---

## 3. Core Flows & Functional Requirements

### 3.1 Super Admin Flow
- Creates and manages **PG Owner** accounts (`pgowner`).
- Can view all PG Owners along with their:
  - PG details (`PG` profile, auto-generated `pgCode`, address, PG type, contact & bank details)
  - Assigned Managers (`ManagerAssignment`)
  - Tenants (who is staying, room/bed assignment, check-in/check-out details, status)

### 3.2 PG Owner Flow
- Logs in and creates/updates their **PG Details** (`name`, `pgType`, `contactNumber`, `address`, `ownerBankDetails`, `amenities`, `rules`, `totalFloors`, `images`, etc.).
  - `ownerId` is automatically linked to the logged-in PG Owner.
  - `pgCode` (e.g. `PG-XXXXXX`) and `slug` are auto-generated.
- Optionally creates **PG Manager** accounts and assigns them via `ManagerAssignment`.
- Has full control to manage:
  - **Rooms & Beds**
  - **Tenants** (check-in, profile updates, bed transfers, notice period, vacate)
  - **Rent & Payments**
  - **Meter Readings & Electricity Bills**
  - **Complaints**
  - **Food Menu**

### 3.3 PG Manager Flow
- Logs in with credentials created/assigned by a PG Owner.
- Can view and manage all operational modules for their assigned PG Owner:
  - Rooms, Beds, Tenants, Rents, Meter Readings, Electricity Bills, Payments, Complaints, and Food Menu.

### 3.4 Visual Room & Bed Availability (Movie-Ticket Seat Map Style)
- The frontend displays rooms and beds like a **movie ticket seat map** so Owners and Managers can see occupancy at a glance:
  - Which rooms are **vacant** (`hasVacancy: true`) vs **full** vs **maintenance/inactive**.
  - How many beds are in each room (`totalBeds`, `availableBeds`, `occupiedBeds`).
  - Bed-level capacity and occupancy:
    - Default **2 people per bed** (`capacity: 2`, configurable up to `3`).
    - Example: 1 room with 2 beds of capacity 2 = **4 total slots** (`totalCapacity: 4`, `occupiedCount`, `availableSlots`).
  - Upcoming vacancy visibility: when a tenant is in `notice_period` or has an `expectedCheckOutDate`, Owners/Managers can see **when a room/bed will become vacant**.

### 3.5 Rent, Electricity Billing & Payment Tracking
- **Rent**: Monthly rent records per tenant (`billingMonth`, `billingYear`, `rentAmount`, `paidAmount`, `dueDate`, `status`: `pending`, `partially_paid`, `paid`, `overdue`, `cancelled`).
- **Meter Reading & Electricity Bill**: Room-level meter readings (`previousReading`, `currentReading`, `unitsConsumed`) linked to tenant electricity bills (`ratePerUnit`, `totalAmount`, `paidAmount`, `status`).
- **Payments**: Complete payment visibility for Owners & Managers:
  - Who has paid vs who has not paid.
  - Payment method (`cash`, `upi`, `bank_transfer`, `card`, `online` via Razorpay).
  - Exact amount paid, remaining balance, transaction ID, and payment date.

### 3.6 Complaints & Food Menu
- **Complaints**:
  - Tenants submit complaints for their assigned room (`title`, `description`, `category`, `priority`, `images`).
  - No manual `assignedTo` / `assignedBy` needed — complaints go directly to both the **PG Owner** and assigned **PG Managers**, and either can view, update status (`open`, `in_progress`, `resolved`, `rejected`), and add resolution notes.
- **Food Menu**:
  - Owner/Manager creates and updates weekly meal schedules (`monday`–`sunday`: `breakfast`, `lunch`, `snacks`, `dinner` with items and timings).
  - Tenants can view the active food menu.

### 3.7 Tenant Portal Flow
- Tenant logs in to:
  - View their profile, assigned room, bed details, and rent amount.
  - View monthly **Rent** records and **Electricity Bills** (and pay online or view payment history).
  - Submit and track **Complaints**.
  - View the **Food Menu**.
