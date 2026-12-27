Apply after previous V2 patches.
This includes the earlier inspection table/function setup even if that SQL was missed.
1. Stop the dev server. Back up project and extract files into existing root; replace.
2. Run ALL contents of supabase/annsankalp_partner_inspection.sql in a NEW Supabase SQL Editor query.
   It is additive, reloads the schema cache, and preserves old inspection requests.
   If SQL fails, send error, do not rerun old queries.
3. npm.cmd run dev.
4. Donor makes a fictional yellow donation. Verified demo NGO > Find Food > choose NGO worker
   or rescue partner > Claim pending inspection.
5. NGO worker sees the inspection evidence form after saving. For rescue workflow:
   verified rescue partner > Food Inspections > Accept inspection > submit evidence/re-screen.
   Administrator approval is not needed. Red remains suspended. If review yields green, NGO
   refreshes Find Food and claims the cleared listing. The ordinary pickup/delivery queue
   remains separate; NGO requests rescue delivery after final claim.
6. Admin monitors the donations and inspection requests. Existing demo account-level
   enablement and optional service credit verification remain separate.
No real food or real logistics. No automatic stock reservation or transport assignment
from a conditional claim. The inspector must document evidence; long chilled holding
requires reviewed cold-chain and shelf-life records, not a smell check.
TypeScript and 5 screening rule checks passed. SQL has not been executed against live Supabase.
