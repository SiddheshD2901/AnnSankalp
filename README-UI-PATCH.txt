AnnSankalp V2 UI and screening follow-up
Apply after the earlier full V2 update and Database Patch. No new SQL.
Stop dev server, back up your source, extract into the same project root,
and replace files when prompted. Keep .env.local, .git and node_modules.
In the existing .env.local, add SUPABASE_SERVICE_ROLE_KEY with the actual
private service_role value from your own Supabase project. Never share it,
prefix with NEXT_PUBLIC, or commit it. Restart npm.cmd run dev.
Donor > My Donations > Run screening (for pending donations).
Verified demo NGO > Find Food: report appears automatically; claim below.
Only green, unexpired, available fictional donations can be claimed.
Yellow/red are shown in a separate holds list; not claimable.
Four role-specific generated photos, benefits in the left column.
TypeScript check passed; live runtime and Gemini not verified on your laptop.
