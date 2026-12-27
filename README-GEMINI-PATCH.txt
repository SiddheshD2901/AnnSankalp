Apply AFTER all previous AnnSankalp V2 patches (including the inspection SQL).
Stop dev server, back up, extract into existing project root and replace.
No additional SQL. Keep .env.local private. npm.cmd run dev.
Donor/NGO/rescue/sponsor dashboards now display benefits in the left panel.
Donor ingredients are click/tap multi-select, no Ctrl.
Quality reports contain recorded food details, status, Gemini-selected inspection
priorities, and next step. Gemini selects validated action IDs, not safety decisions.
Known allergen metadata remains separate from AI content; unresolved listing details
still need confirmation. The server screening rules are unchanged.
For existing donations, donor or administrator: View Quality Report > Generate
detailed Gemini report. This refreshes explanation only, not the claim status.
If configured Gemini model is unavailable, discover compatible Flash models using
the configured key. If quota, invalid key, or network fails, error is shown; no
fake Gemini response. Fresh donations still get a labeled rule-based report.
TypeScript passed; mock Gemini response/fallback tests passed. Live key and browser
layout testing needed. Prototype, not safety certification.
