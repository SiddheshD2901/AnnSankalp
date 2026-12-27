AnnSankalp V2 — database compatibility patch
Apply AFTER the full AnnSankalp_V2_Update.zip.
Stop dev server. Back up project and database. Extract this archive into the
existing annsankalp project root, replacing the listed files only.
Open supabase/annsankalp_v2.sql and run its entire contents in ONE new
Supabase SQL Editor query. Do not rerun old SQL queries or the first V2 migration.
If it fails, stop and send the exact error, without credentials.
Keep .env.local private. The server requires SUPABASE_SERVICE_ROLE_KEY
(not prefixed NEXT_PUBLIC); rotate previously shared private keys.
Run npm.cmd run build then npm.cmd run dev.
Use fictional data and verified demo accounts only. This is not real food
safety certification. TypeScript check passed; database migration NOT live tested.
The missing editor query is not required if the respective objects already exist.
