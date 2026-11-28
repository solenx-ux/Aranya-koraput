# ARANYA KORAPUT website — revised project

## New whole-floor package
- Entire 1st Floor: ₹10,500 per booking.
- Includes 2 AC rooms, 2 Non-AC rooms, dormitory for 10 individuals, main hall with TV and sofa set, common puja room and kitchen.
- This is an enquiry option, not an instant booking/payment. Guest group size and details should be described in Notes.

## Guest booking
- AC private room ₹2,000/night; Non-AC private room ₹1,500/night.
- Three guest compositions; room limit max 4. Extra person surcharge ₹500, but the individual-room max remains 4. The full-floor enquiry is separate.
- Veg meal ₹100/person; non-veg meal ₹120/person.
- Notes field retained for special requests.

## Portal login
- Owner: passwordless email OTP/magic link. This is secure email verification, not an unprotected email-only bypass. `ARANYA_OWNER_EMAIL` must match the owner email and the auth user must have role `owner` in `user_roles`.
- Agent: email/password. Agent account must be created in Supabase Auth and role assigned by owner.
- Customer: create account with email/password; customer role is assigned on registration and customers can view their own bookings when logged in.
- Phone/password sign-in requires Supabase Phone Auth + SMS provider configuration; phone/password login is supported by the form but requires Supabase Phone Auth and an SMS provider to be enabled and configured.

## Supabase setup
1. Create/choose a Supabase project.
2. SQL Editor: run `schema.sql`.
3. Project Settings → API: copy Project URL and anon/publishable key.
4. Put URL and public key in `config.js`. Add the registered owner email to `ARANYA_OWNER_EMAIL`.
5. Supabase Authentication: create owner user with the exact email. Enable email OTP/magic links and configure Site URL + Redirect URLs to your deployed website.
6. Copy owner auth UUID, then run the owner INSERT example at bottom of `schema.sql`.
7. Create agent users in Auth, then assign each role `agent` using the SQL example.
8. Customer self-sign-up is supported. Confirm email verification settings.
9. Deploy all files in this folder to HTTPS hosting. `index.html`, `admin.html`, and `config.js` must be at same level.

## Booking availability and production safeguards
- Enquiries are saved to Supabase. Staff checks availability and confirms.
- Current database guard blocks overlapping confirmed reservations in the same room category. It is intentionally conservative because there is not yet a specific room-number allocation interface for 3 AC + 3 Non-AC rooms. It can reject a valid second room booking in the same category; do not treat it as a complete six-room inventory engine.
- Entire-floor confirmed booking blocks any overlapping confirmed booking across the property.
- No online payment gateway, automatic payment verification, invoice numbering/tax computation, or WhatsApp Business API automation is connected. Admin portal prepares a WhatsApp receipt message for manual review/send.
- Test using dummy accounts and dummy enquiries before accepting live bookings.

## Brand and visual design
- The supplied ARANYA KORAPUT premium homestay artwork is installed at `assets/aranya-koraput-logo.png` and appears in the guest navigation and portal header.
- Guest and portal interfaces use a forest-green, warm ivory and muted-gold palette with high-contrast solid surfaces, clear text and form controls, rounded cards, touch ripple feedback, swipe-friendly gallery and subtle motion. No frosted-glass or blur effects are used.
- Keep the logo asset in the `assets` folder when deploying; do not rename or separate it from the HTML files.


## Current readiness note
This package is an integration-ready website starter, not a live booking service yet. Supabase project URL/key, Auth configuration, owner/agent role setup, HTTPS deployment, and end-to-end booking tests are required. Phone/password login additionally requires Supabase Phone Auth and an SMS provider. No payment gateway or automated WhatsApp invoice delivery is configured.

## Supabase project values already entered
- Project URL: `https://cdwxufiglrzivlwpjled.supabase.co`
- Browser key: publishable key supplied by the owner (stored in `config.js`).
- Owner email: `hello.highwayhome@gmail.com`
- The key is public-client configuration only. Never add a `service_role` or secret key to the website.

## Database setup (current schema)
1. Open the Supabase project SQL Editor.
2. Open `schema.sql` from this package, copy the complete contents and run it once.
3. In Authentication → Users, create/invite `hello.highwayhome@gmail.com` (or request the owner magic link once redirect URLs are set).
4. Copy the owner's Auth user UUID and run the owner role INSERT at the bottom of `schema.sql`, replacing the placeholder UUID.
5. Create agent Auth users and assign each the `agent` role using the second SQL example at the bottom.
6. In Authentication → URL Configuration, set Site URL to the final deployed HTTPS URL and add both `/admin.html` and the root URL to Redirect URLs.
7. Enable email OTP/magic links. Customer signup uses email/password and receives the `customer` role from the database trigger.

The Supabase project `cdwxufiglrzivlwpjled` has been migrated directly. Both `public.bookings` and `public.user_roles` were verified with RLS enabled. The owner Auth account still needs to be created by signing in through the Owner tab after the production redirect URL is configured.


## Current Supabase deployment state (2026-11-28)
- Project is active and database migration `aranya_booking_portal_schema` plus owner/helper hardening migration have been applied.
- Verified tables: `public.bookings`, `public.user_roles`; both have RLS enabled.
- No Auth users or booking records existed at the time of verification.
- Owner email trigger: exact `hello.highwayhome@gmail.com` receives role `owner`; other new users receive `customer`.
- Agent roles require manual assignment by the owner.
- Vercel project `aranya-koraput` has been created; source deployment is not yet complete.
