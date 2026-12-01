# PGPilot -- PG Management SaaS

## Product Requirements Document (PRD)

**Version:** 1.0\
**Document type:** MVP / Pilot PRD\
**Product:** PGPilot\
**Product tagline:** PG Management Made Simple\
**Backend:** Node.js + Express.js\
**Database:** MongoDB + Mongoose\
**Frontend:** React\
**Authentication:** JWT Access Token + Refresh Token

------------------------------------------------------------------------

## 1. Product Overview

PGPilot is a multi-tenant PG Management SaaS platform. It helps PG
owners manage their PG business, properties, managers, tenants, rent,
deposits, electricity bills, and complaints from one centralized
application.

The platform has two main areas:

1.  **PG Management Panel:** Used by PG Owners, PG Managers, and Tenants
    to manage day-to-day PG operations.
2.  **Super Admin Panel:** Used to manage the overall PGPilot SaaS
    platform.

### Product Goals

-   Digitize day-to-day PG operations.
-   Track rent received and pending.
-   Manage tenant admissions and room/bed assignments.
-   Track security deposits, deductions, and refunds.
-   Record electricity meter readings and generate bills.
-   Allow tenants to submit and track complaints.
-   Enforce strict data isolation between organizations.

------------------------------------------------------------------------

## 2. User Roles

PGPilot will have exactly four roles:

  Role           Responsibility
  -------------- ----------------------------------------------------
  `superadmin`   Manages the overall SaaS platform
  `pgowner`      Manages their own PG business and organization
  `pgmanager`    Handles operations for assigned properties
  `tenant`       Views and manages their own PG-related information

### Dashboard Routes

  Role          Dashboard route
  ------------- -------------------------
  Super Admin   `/superadmin/dashboard`
  PG Owner      `/owner/dashboard`
  PG Manager    `/manager/dashboard`
  Tenant        `/tenant/dashboard`

All roles use a common login page. After successful authentication, the
application redirects users according to their role.

------------------------------------------------------------------------

## 3. Role Permissions and Panels

### 3.1 Super Admin Panel

The Super Admin manages the PGPilot SaaS platform.

  -----------------------------------------------------------------------
  Page                                Main functionality
  ----------------------------------- -----------------------------------
  Dashboard                           Overview of owners, organizations,
                                      properties, and users

  PG Owners                           View and manage registered PG
                                      owners

  Organizations                       View and manage organizations

  Properties                          View registered PG properties

  Account Status                      Activate, deactivate, or suspend
                                      accounts/organizations

  Settings                            Platform-level settings
  -----------------------------------------------------------------------

Super Admin access is platform-wide. Super Admin registration must not
be publicly available; create the initial account through a secure seed
script.

### 3.2 PG Owner Panel

The PG Owner manages their own organization and PG properties.

  Page                 Main functionality
  -------------------- -------------------------------------------------------
  Dashboard            Overview of tenants, rooms, beds, rent, and occupancy
  Properties           Add and manage PG properties
  Managers             Create and manage PG managers
  Tenants              View tenant information
  Rent Management      Track rent received and pending
  Deposit Management   Track deposits, deductions, and refunds
  Vacant Beds          View available and occupied beds

One PG Owner has one Organization. One Organization can have multiple
Properties.

### 3.3 PG Manager Panel

The PG Manager handles daily operations for assigned properties only.

  Page                Main functionality
  ------------------- ------------------------------------------
  Dashboard           Overview of assigned property operations
  Meter Reading       Record electricity meter readings
  Complaints          View tenant complaints
  Resolve Complaint   Update complaint status and resolution
  Add Tenant          Register a tenant
  Tenant List         View tenants in assigned properties

A Manager must not access properties outside their assigned scope.

### 3.4 Tenant Panel

The Tenant can access only their own PG-related information.

  Page               Main functionality
  ------------------ -------------------------------------------
  Dashboard          Rent, electricity bill, and stay overview
  Online Rent        View and pay rent
  Electricity Bill   View electricity bills
  Complaints         Submit and track complaints
  Food Menu          View the property's food menu

------------------------------------------------------------------------

## 4. Authentication and Account Management

### Required functionality

-   Common login for all roles.
-   PG Owner registration.
-   Login using email or phone and password.
-   Short-lived JWT Access Token.
-   Long-lived Refresh Token.
-   Refresh Token rotation.
-   Logout and token revocation.
-   Authenticated user profile.
-   Password hashing using bcrypt.
-   Role-based authorization.
-   Active/blocked account checks.

### Authentication APIs

  ------------------------------------------------------------------------------
  Method                  Endpoint                       Purpose
  ----------------------- ------------------------------ -----------------------
  POST                    `/api/auth/register-owner`     Register PG Owner,
                                                         Organization, and first
                                                         Property

  POST                    `/api/auth/login`              Login

  GET                     `/api/auth/profile`            Get current user's
                                                         profile

  POST                    `/api/auth/logout`             Logout and revoke
                                                         refresh token

  POST                    `/api/auth/refresh-token`      Rotate refresh token
                                                         and issue a new access
                                                         token

  POST                    `/api/auth/register-manager`   Create a PG Manager

  POST                    `/api/auth/register-tenant`    Create a Tenant
  ------------------------------------------------------------------------------

The Super Admin seed must be a private server-side script, not a public
registration endpoint.

------------------------------------------------------------------------

## 5. Core Registration Workflows

### 5.1 Super Admin Creation

1.  Run a secure seed script.
2.  Create one User with role `superadmin`.
3.  Do not create an Organization or Property for Super Admin.
4.  Do not expose Super Admin creation through public registration.

### 5.2 PG Owner Registration

When a PG Owner registers, perform these operations in one MongoDB
transaction:

1.  Create a User with role `pgowner`.
2.  Create an Organization with `ownerId` equal to the new User ID.
3.  Create the first Property with the new `organizationId` and
    `ownerId`.
4.  Update the User with `organizationId` and `propertyIds`.
5.  Commit the transaction and complete registration.

If any step fails, roll back all operations.

### 5.3 Additional Property Creation

1.  Authenticate the PG Owner.
2.  Get the Owner's organization from the authenticated database record.
3.  Validate the Owner's permission.
4.  Create the Property using the server-derived `organizationId` and
    `ownerId`.
5.  Add the Property ID to the Owner's `propertyIds` if that field is
    maintained.

Never trust `organizationId` or `ownerId` sent by the client.

### 5.4 PG Manager Creation

1.  An authorized PG Owner creates a Manager account.
2.  Create a User with role `pgmanager`.
3.  Assign the correct `organizationId`.
4.  Assign only authorized `propertyIds`.
5.  Enforce the assigned property scope in every Manager API.

### 5.5 Tenant Registration

1.  An authorized Owner or Manager enters tenant details.
2.  Create a User with role `tenant`.
3.  Create the Tenant business record.
4.  Assign the correct organization and property.
5.  Assign a Room and Bed when applicable.
6.  Allow the Tenant to access only their own records.

------------------------------------------------------------------------

## 6. Database Models

The initial data model should include:

  Model             Purpose
  ----------------- -------------------------------------------
  User              Authentication, role, and user profile
  Organization      PG Owner's business organization
  Property          A PG building or branch
  Room              Rooms inside a Property
  Bed               Individual beds inside a Room
  Tenant            Tenant admission and stay details
  Rent              Rent charges and rent status
  Payment           Payment transaction records
  Deposit           Security deposit, deductions, and refunds
  MeterReading      Electricity meter readings
  ElectricityBill   Electricity bills generated from readings
  Complaint         Tenant complaints and resolution
  FoodMenu          Daily food menu for a Property

### Data Relationships

``` text
User
 ├── Organization (PG Owner)
 │    └── Property (one or many)
 │         └── Room (one or many)
 │              └── Bed (one or many)
 │                   └── Tenant assignment
 │
 ├── Manager assignments
 └── Tenant account

Tenant
 ├── Rent
 ├── Payment
 ├── Deposit
 └── Complaint

Property
 ├── MeterReading
 ├── ElectricityBill
 └── FoodMenu
```

### Data Isolation Rules

-   Every organization-owned business record must contain
    `organizationId`.
-   Property-specific records must also contain `propertyId`.
-   Super Admin can access platform-wide data according to permissions.
-   PG Owner can access only their own organization.
-   PG Manager can access only assigned properties.
-   Tenant can access only their own tenant, rent, bill, payment,
    deposit, and complaint records.
-   Enforce these rules on the backend, not only in the frontend.

------------------------------------------------------------------------

## 7. Core Business Modules

### 7.1 Property Management

-   Create and update PG properties.
-   Store property name, code, type, contact details, address,
    facilities, and images.
-   Support multiple properties under one organization.
-   Track active, inactive, and maintenance status.

### 7.2 Room and Bed Management

-   Create rooms under a property.
-   Assign room numbers and floors.
-   Define room capacity.
-   Create beds under rooms.
-   Track available and occupied beds.
-   Prevent assigning one occupied bed to multiple active tenants.

### 7.3 Tenant Management

-   Register tenants.
-   Store tenant profile and contact information.
-   Assign tenant to a property, room, and bed.
-   Track admission and move-out dates.
-   Maintain tenant status and stay history.

### 7.4 Rent Management

-   Generate monthly rent records.
-   Track amount due, due date, amount paid, and outstanding balance.
-   Track paid, pending, and overdue rent.
-   Show rent summaries to Owners and relevant information to Tenants.

### 7.5 Payment Management

-   Store payment amount, method, reference, status, and timestamps.
-   Verify online payments on the server using the payment gateway.
-   Do not mark a payment successful based only on a frontend response.
-   Maintain a reliable link between a payment and its rent or bill.

### 7.6 Deposit Management

-   Record tenant security deposits.
-   Track deductions with reasons.
-   Track refunds and outstanding deposit balances.
-   Maintain a transaction history.

### 7.7 Electricity Management

-   Record previous and current meter readings.
-   Calculate consumed units.
-   Apply the configured per-unit rate and applicable charges.
-   Generate electricity bills.
-   Make bills available to the relevant tenants.

### 7.8 Complaint Management

-   Allow tenants to submit complaints.
-   Track complaint category, description, status, and timestamps.
-   Allow assigned Managers to update and resolve complaints.
-   Allow Tenants to view their own complaint history.

### 7.9 Food Menu

-   Add and update daily food menus for a Property.
-   Allow Tenants assigned to that Property to view the menu.

------------------------------------------------------------------------

## 8. API Module Structure

Base URL: `/api`

  Module              Endpoint prefix
  ------------------- ----------------------
  Authentication      `/auth`
  Users               `/users`
  Organizations       `/organizations`
  Properties          `/properties`
  Rooms               `/rooms`
  Beds                `/beds`
  Tenants             `/tenants`
  Rent                `/rents`
  Payments            `/payments`
  Deposits            `/deposits`
  Meter Readings      `/meter-readings`
  Electricity Bills   `/electricity-bills`
  Complaints          `/complaints`
  Food Menu           `/food-menu`
  Dashboards          `/dashboard`

All protected routes must use authentication middleware and appropriate
role/property authorization.

------------------------------------------------------------------------

## 9. Non-Functional Requirements

### Security

-   Hash passwords using bcrypt.
-   Store only a hash of refresh tokens.
-   Use HTTP-only cookies for refresh tokens.
-   Use Secure cookies in production and configure SameSite
    appropriately.
-   Keep JWT secrets in environment variables.
-   Validate and sanitize request data.
-   Handle duplicate key errors.
-   Never expose password hashes or refresh token hashes in API
    responses.
-   Enforce organization and property isolation on the backend.
-   Protect against unauthorized role changes and privilege escalation.

### Reliability

-   Use MongoDB transactions for multi-document registration workflows.
-   Verify payment gateway callbacks/webhooks server-side.
-   Maintain consistent rent, payment, and deposit records.
-   Use centralized error handling.

### Performance and Maintainability

-   Add indexes for frequently queried fields.
-   Add pagination to listing APIs.
-   Use filtering and sorting where appropriate.
-   Keep controllers thin and business logic in services.
-   Keep models, validators, routes, controllers, and middleware
    separate.

------------------------------------------------------------------------

## 10. MVP Development Phases

### Phase 1 -- Foundation and Authentication

-   Project setup and database connection.
-   User Model.
-   Organization Model.
-   Property Model.
-   Role constants and middleware.
-   Super Admin seed.
-   Owner registration.
-   Login, profile, logout, and refresh token.

### Phase 2 -- PG Structure

-   Property CRUD.
-   Room Model and APIs.
-   Bed Model and APIs.
-   Manager creation and property assignment.

### Phase 3 -- Tenant Management

-   Tenant Model.
-   Tenant registration.
-   Room and bed assignment.
-   Tenant list and tenant dashboard.

### Phase 4 -- Financial Management

-   Rent management.
-   Payment records and gateway integration.
-   Deposit management.
-   Electricity meter readings and billing.

### Phase 5 -- Operations and Dashboards

-   Complaint management.
-   Food menu.
-   Owner dashboard.
-   Manager dashboard.
-   Tenant dashboard.
-   Super Admin dashboard.

### Phase 6 -- Pilot Testing

-   Role and permission testing.
-   Organization isolation testing.
-   Property isolation testing.
-   Payment verification testing.
-   Registration and authentication testing.
-   Responsive UI testing.
-   Testing with real PG owners and tenants.

------------------------------------------------------------------------

## 11. MVP Acceptance Criteria

The pilot is ready when:

1.  Super Admin can securely access the platform administration panel.
2.  PG Owner registration creates User, Organization, and the first
    Property atomically.
3.  One Organization can have multiple Properties.
4.  Owner can manage their own properties and business records.
5.  Manager can access only assigned properties.
6.  Tenant can access only their own records.
7.  Rooms and Beds can be created and assigned correctly.
8.  A bed cannot be assigned to multiple active tenants at the same
    time.
9.  Rent paid and pending amounts are tracked accurately.
10. Deposits, deductions, and refunds are recorded.
11. Electricity readings and bills are generated correctly.
12. Tenants can submit complaints and Managers can resolve them.
13. Super Admin can view and manage platform-level organizations and
    properties.
14. Cross-organization data access is blocked and tested.

------------------------------------------------------------------------

## 12. Out of Scope for Initial Pilot

Do not include these features in the first MVP unless separately
approved:

-   PG marketplace or public property discovery.
-   Public booking system.
-   Franchise management.
-   Mobile applications.
-   AI chatbot.
-   Payroll and staff attendance.
-   Advanced accounting integrations.
-   Advanced analytics and forecasting.

------------------------------------------------------------------------

## 13. Final Product Scope

PGPilot MVP will focus on four roles:

-   Super Admin
-   PG Owner
-   PG Manager
-   Tenant

The core business hierarchy is:

``` text
Organization
  └── Property
       └── Room
            └── Bed
                 └── Tenant
```

The recommended implementation order is:

**Authentication → Organization → Property → Room → Bed → Tenant → Rent
→ Payment → Deposit → Electricity → Complaints → Food Menu →
Dashboards.**

Build and test organization-level and property-level authorization from
the beginning. It is a foundational requirement for a multi-tenant SaaS
product.
