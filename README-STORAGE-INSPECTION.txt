AnnSankalp V2 — simplified screening and conditional claims
Apply after the V2 database and UI patches.
1. Stop dev server. Extract this archive into existing project root, replacing files.
2. Supabase SQL Editor > New Query > paste the full contents of
   supabase/annsankalp_inspection_requests.sql > Run.
   Do not re-run previous SQL. This adds a table and RPC, without deleting old data.
3. Keep existing .env.local unchanged. npm.cmd run dev.
4. Test a NEW fictional cooked donation: prepared 15 minutes ago, pickup deadline
   25 minutes from now, actual storage choice Room Temperature, known allergens
   e.g. wheat for a fictional wheat pasta, unserved/protected checked. No degrees.
5. Verified demo NGO > Find Food. Green can claim. Yellow has an inspector
   dropdown and Claim pending inspection, creating a persisted intention.
   Admin > Pending Food Reviews can view the requests and re-screen yellow
   with documented evidence. Final claim is available once green.
   A conditional claim does not reserve the stock or assign a volunteer automatically.
   Red cannot be claimed.
6. Existing yellow reports are preserved. Admin can re-screen with evidence,
   but an excessively late deadline requires a new accurate demo listing.
TypeScript and 10 screening test cases passed locally; live SQL execution untested.
This is preliminary prototype screening, not a safety certificate.
