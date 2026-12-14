# Backend Audit & Fixes Report

Is document me `PRD.md`, `TechStack.md`, aur `Rules.md` ke hisab se backend ke poore audit me mili galtiyon (Before) aur kiye gaye fixes (After) ka record hai.

---

## 1. Routes Mounting (`src/app.routes.js`)
- **Pehle kya galti thi:**
  - `src/app.routes.js` me sirf `/health` aur `/users` mounted the. Baaki saare 11 modules (`pg`, `managerAssignment`, `room`, `bed`, `tenant`, `rent`, `meterReading`, `electricBill`, `payment`, `Complaint`, `foodMenu`) mounted hi nahi the, isliye unke endpoints 404 dete.
- **Abhi kya thik kiya:**
  - Sabhi 13 modules ko `AllRoutes` (`/api/v1`) par mount kar diya hai:
    - `/api/v1/health`
    - `/api/v1/users`
    - `/api/v1/pgs`
    - `/api/v1/manager-assignments`
    - `/api/v1/rooms`
    - `/api/v1/beds`
    - `/api/v1/tenants`
    - `/api/v1/rents`
    - `/api/v1/meter-readings`
    - `/api/v1/electric-bills`
    - `/api/v1/payments`
    - `/api/v1/complaints`
    - `/api/v1/food-menus`

---

## 2. `organizationId` & `propertyId` Removal + `pgId` & `ownerId` Linking
- **Pehle kya galti thi:**
  - Modules (`managerAssignment`, `room`, `bed`, `tenant`, `rent`, `meterReading`, `electricBill`, `payment`, `Complaint`, `foodMenu`) me purane `Property` aur `Organization` models aur `propertyAccess.js` ke references the, jabki codebase me ye modules exist hi nahi karte the — jisse runtime crash hota.
  - `pg` module (`pg.controller.js`, `pg.service.js`, `pg.validate.js`, `pg.route.js`) empty tha.
  - `rent.service.js` me `recordRentPaymentService` `Payment.create` ko `ownerId` / `pgId` pass nahi kar raha tha.
- **Abhi kya thik kiya:**
  - Sabhi modules se `Property`, `Organization`, aur `propertyAccess.js` ke references hata diye.
  - `pg` module implement kiya jisme `ownerId` automatically `PG_OWNER` se set hota hai aur `pgCode` (`PG-XXXXXX`) + `slug` auto-generate hote hain.
  - Har PG-level module (`room`, `bed`, `tenant`, `rent`, `meterReading`, `electricBill`, `payment`, `Complaint`, `foodMenu`) me `ownerId` (`ref: 'User'`) aur `pgId` (`ref: 'PG'`) add kiye gaye with proper access control (`PG_OWNER` + `ManagerAssignment` ke through assigned `PG_MANAGER` + `SUPER_ADMIN`).
  - `Complaint` se `assignedTo` / `assignedBy` hata diya — tenant ki complaint seedha owner aur assigned managers dono ko dikhti hai.

---

## 3. Room & Bed Capacity + Upcoming Vacancy (`room`, `bed`, `tenant`)
- **Pehle kya galti thi:**
  - `Bed` me sirf single occupancy (`available` / `occupied`) tha aur `Tenant` model me `{ bedId: 1 }` par unique active index laga tha, jisse ek bed par 2 ya 3 log nahi reh sakte the.
  - `Room` API response me frontend ke liye direct seat-map summary (`totalBeds`, `totalCapacity`, `occupiedCount`, `availableSlots`, `hasVacancy`, `beds`) aur upcoming vacancy info (`expectedCheckOutDate`) nahi tha.
- **Abhi kya thik kiya:**
  - `Bed` model me `capacity` (default `2`, min `1`, max `3`) aur `occupiedCount` add kiya, saath me `availableSlots` aur `isAvailable` virtuals add kiye.
  - `Tenant` model se `bedId` ka unique active index hata kar `{ bedId: 1, status: 1 }` index lagaya, aur check-in / vacate / transfer me `reserveBedSlot` / `releaseBedSlot` helpers se `Bed.occupiedCount` aur `status` atomically sync hote hain.
  - `room.service.js` me `attachBedSummaryToRooms` ab har room ke saath `totalBeds`, `availableBeds`, `occupiedBeds`, `totalCapacity`, `occupiedCount`, `availableSlots`, `hasVacancy`, `nextVacancyDate`, `upcomingVacancies` (notice period / expected checkout tenants), aur `beds` array return karta hai.

---

## 4. Payment & Razorpay Integration (`payment`)
- **Pehle kya galti thi:**
  - `payment.service.js` non-existent `../../services/payment.service.js` ko import kar raha tha, jisse server startup par `ERR_MODULE_NOT_FOUND` crash hota.
- **Abhi kya thik kiya:**
  - Missing import hata kar built-in `globalThis.fetch` based `razorPaycreateOrder` aur `razorPayfetchPayment` helpers add kiye (jo `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` hone par Razorpay REST API call karte hain, aur na hone par clean `503` error dete hain).
  - Manual payment (`cash`, `upi`, `bank_transfer`, `card`), Razorpay order/verify/webhook, aur refund flows sabhi `Rent` aur `ElectricityBill` balances ke saath transactionally sync hote hain.

---

## 5. User Module & Auth Security (`user`)
- **Pehle kya galti thi:**
  - `user.service.js` (`updateUserByAuthorityService`) me line 90 par broken boolean spread `...(payload.isActive !== undefined || payload.isBlocked !== undefined)` tha, jisse account block/deactivate karne par `sessionVersion` increment nahi hota tha aur purana JWT access token active rehta tha.
  - `Super Admin` ke liye owners/managers/tenants ki list dekhne ke liye `GET /api/v1/users` endpoint missing tha.
- **Abhi kya thik kiya:**
  - Broken spread ko `{ $inc: { sessionVersion: 1 } }` se fix kiya taaki account block/deactivate hote hi active tokens revoke ho jayein.
  - `GET /api/v1/users` (`getUsersService` + `getUsersQueryValidation`) add kiya jisse `SUPER_ADMIN` role/status/search ke hisab se users dekh sakta hai aur `PG_OWNER` managers dekh sakta hai.
  - `sessionVersion` ko User schema aur signed access-token claim se wire karke middleware me persisted value verify ki; logout, password change, aur account-status change ab existing access tokens bhi revoke karte hain.
  - Owner ke `GET /api/v1/users` results ko us owner ke `ManagerAssignment` records tak scope kiya, taaki doosre owners ke manager accounts expose na hon.
  - Tenant check-in controller se request-body logging hata di, taaki credentials aur tenant details logs me na likhe jayen.

---

## 6. Code Quality & Verification
- `app.middleware.js` aur `error.middlewares.js` ke unused parameter warnings (`_res`, `_next`) clean kiye.
- `npx eslint src/` poori `backend/src/` directory par **0 errors aur 0 warnings** ke saath pass hua.
