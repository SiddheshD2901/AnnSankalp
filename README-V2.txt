ANNSANKALP 2.0 — INTEGRATION UPDATE
Purva Joshi & Siddhesh
==================================

IMPORTANT: This is a hackathon prototype using fictional donations, locations and
organizations. Do not use it to distribute real food or collect payments.
Your existing .env.local, .git and node_modules are not included. The uploaded
archive contained .env.local; rotate the Gemini API key and any private
Supabase secret/service-role key that it contained.

INSTALL IN YOUR EXISTING PROJECT (Windows)
1. Stop npm run dev (Ctrl+C).
2. Back up app, lib, public and .env.local locally. Keep credentials private.
3. Extract the ZIP and copy its contents into C:\Users\HP\Desktop\annsankalp.
   Replace existing files when asked; do NOT delete .git, node_modules or .env.local.
4. Review and back up your Supabase database before applying migration.
   Supabase SQL Editor > New query > paste all of supabase/annsankalp_v2.sql > Run.
   If SQL fails, stop and send the exact error (no keys or data). The migration
   was inferred from source calls, not validated against your remote schema.
5. Add the server-only SUPABASE_SERVICE_ROLE_KEY to the existing .env.local
   (obtain privately from your own Supabase project settings). NEVER prefix with
   NEXT_PUBLIC, never paste it into chat, and never commit .env.local.
   Keep the existing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
   GEMINI_API_KEY and GEMINI_MODEL. If Gemini is unavailable the app displays
   rule-based guidance rather than pretending AI responded.
   Optional NEXT_PUBLIC_ANN_SPONSOR_CONTACT = a PUBLIC project support contact,
   only if you have consent to publish it.
6. Run npm.cmd run build, then npm.cmd run dev.
7. Open http://localhost:3000 and test below.

NEW DEMO TEST SEQUENCE
- Public home -> Donate Food / Join as NGO / Rescue Partner / Sponsor.
  All now have distinct information pages and a role-specific sign-in.
- Use existing accounts or manually create confirmed fictional test accounts
  in the demo Supabase project. Do not turn off authentication or verification
  for real accounts. Existing NGO/rescue organization verification still applies.
- NGO: /smart-matching -> set fictional area Nerul, unit meals, quantity 30,
  a future deadline. This is capacity, not a public request.
- Donor: /dashboard -> Donate Food. Submit a fictional 50-meal batch, prepared
  15 minutes ago, pickup deadline 30 minutes in the future; choose room-temperature,
  documented uninterrupted storage, unserved/protected checkbox, onion + tomato,
  known allergens (none known if the fictional data says so), Nerul map area.
  The server's conservative demo rules should create a GREEN report.
  This is NOT actual food safety approval.
- NGO: Find Food > Refresh, open report, claim 30. Remaining should be 20;
  current NGO need should become 0. A second verified NGO can claim the remainder.
- Try a fictional old room-temperature donation or expired packaged donation:
  red / suspended, cannot claim. Unknown storage: yellow / verification hold.
  Admin can review documented evidence and re-screen yellow reports. Red is not
  overridden. No food should be judged safe based solely on smell or appearance.
- Packaged individual: choose donor category Individual packaged donor, original
  label expiry, intact seal, appropriate storage. An eligible listing is intended
  to be claimed as an entire batch by the first successful NGO; SQL guard prevents
  subsequent inserts on that batch.
- Packaging: /packaging. Request containers against an eligible demo donation.
  Sponsor can pledge containers and Admin retains inventory/allocation controls.
- Food Map: /operations?tab=map, choose demo donation and area, Add Location.
  Actual Leaflet map uses approximate demo coordinates (not live GPS); needs internet.
- Sponsor: /sponsor. Submit a resource pledge; admin /admin > Sponsors & Volunteers
  can acknowledge it. No real payments.
- Rescue: /rescue. Existing delivery RPCs remain. Completed demo rescues earn
  display points. Submit self-reported minutes with an activity note; Admin
  reviews before hours are counted. Download a service report as HTML; open it
  and print to PDF if needed. College credit is subject to mentor approval.
- Donor overview: recurring preferences (not automatic donations); logo/publicity
  opportunities are described, social media posting is not automated.

VALIDATION
TypeScript noEmit check passed using the uploaded dependency types.
Six deterministic food screening tests passed.
The Windows Next.js native build tools cannot be executed in this Linux workspace.
The production build, live Supabase migration / RLS and actual Gemini/role workflow
must still be tested on your laptop. Existing SQL RPCs are not included in the ZIP,
so migration compatibility is provisional. Do not publicly deploy until checked.

Known limitations:
* Public landing statistics/map pins remain labelled example data.
* Food map uses saved approximate area, no real GPS tracking.
* Volunteer time is self-reported and admin-reviewed, not automatic GPS hours.
* No automatic newsletter/social promotion, payment, official college certificates,
  or guaranteed real-world partner recognition.
* Existing demo delivery workflow, verification and map permissions still depend
  on your original Supabase functions. Rescue-party access to a particular quality
  report needs review of the original assignment schema; currently donors,
  verified NGOs and admins have report access.
* The meal capacity migration wraps the existing claim_food RPC; old clients
  invoking the old RPC directly require further security review before production.
* Packaged quantities are labeled packets in relevant UI; the legacy database
  quantity_unit stays "meals" for compatibility until constraints are reviewed.
