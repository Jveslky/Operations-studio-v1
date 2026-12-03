(function () {
    "use strict";

    const NOTES_KEY = "trackRightDevelopmentNotesV1";
    const repository = "Jveslky/Operations-studio-v1";
    const rootPrefix = document.documentElement.dataset.rootPrefix || "";
    const project = {
        pages: 57,
        protectedPages: 28,
        nextMove: {
            module: "Shop Operations",
            title: "Start the guided Shop Btest",
            task: "Open the Test run desk, record the deployed build, then work through retry, contention, permissions, documents and layout scenarios with evidence.",
            dependency: "Blocked gates: full offline queue/sync, inventory-inclusive restore, and ambiguous AP bill-create recovery. Live migrations and real supplier layouts still need verification.",
            lastCompleted: "Grouped Shop navigation, prebuilt pricing and stock lifecycle, upload-only document OCR, visual polish and reusable Btest journal verified in Test.",
            href: "https://test-shop-combined.long-shift-test.pages.dev/pages/Shop/btest"
        },
        modules: [
            { name: "Platform & Access", description: "Shared identity, protected routing, membership, recovery, and production delivery.", href: "pages/Admin/personal-fleet-invites.html", gates: [{ name: "Build", status: "complete" }, { name: "Database / RLS", status: "complete" }, { name: "Responsive", status: "complete" }, { name: "Internal test", status: "complete" }, { name: "External pilot", status: "complete" }, { name: "Launch approval", status: "pending" }], stages: [
                { name: "Identity foundation", checks: [{ label: "Authentication", status: "complete" }, { label: "Password recovery", status: "complete" }, { label: "Protected routes", status: "complete" }, { label: "Workspace routing", status: "complete" }] },
                { name: "Access control", checks: [{ label: "Shop membership", status: "complete" }, { label: "Personal Fleet invitations", status: "complete" }, { label: "Role presets", status: "complete" }, { label: "Granular database enforcement", status: "complete" }] },
                { name: "Production delivery", checks: [{ label: "GitHub Pages deployment", status: "complete" }, { label: "Supabase auth configuration", status: "complete" }, { label: "Resend SMTP delivery", status: "complete" }, { label: "Infrastructure shortcuts", status: "complete" }] },
                { name: "Launch validation", checks: [{ label: "Manual auth and invitation pass", status: "complete" }, { label: "Automated auth regression suite", status: "pending", critical: true }] }
            ] },
            { name: "Shop Operations", description: "The full shop workspace from customer intake through finance and owner controls.", href: "pages/Shop/shop-dashboard.html", gates: [{ name: "Build", status: "complete" }, { name: "Database / RLS", status: "complete" }, { name: "Responsive", status: "pending" }, { name: "Internal test", status: "complete" }, { name: "External pilot", status: "pending" }, { name: "Launch approval", status: "pending" }], stages: [
                { name: "Core operations", checks: [{ label: "Customers", status: "complete" }, { label: "Units", status: "complete" }, { label: "Repair orders", status: "complete" }, { label: "Technician assignment", status: "complete" }, { label: "Invoices", status: "complete" }, { label: "Accounts payable", status: "complete" }] },
                { name: "Payment workflow", checks: [{ label: "Audited partial and split payments", status: "complete" }, { label: "Reversals and legacy Paid preservation", status: "complete" }, { label: "Invoice/customer/dashboard A/R agreement", status: "complete" }, { label: "Finished/prepaid/completed RO automation", status: "complete" }, { label: "Guided persistence and access QA", status: "complete" }, { label: "Test and Live payment migration", status: "complete" }] },
                { name: "Customer billing — PR #95", checks: [{ label: "Customer filters and billing preferences built", status: "complete" }, { label: "Four-column board and NET workflow built", status: "complete" }, { label: "13 SQL/UI regression suites passed", status: "complete" }, { label: "Guided NET/tax/invoice-preservation QA", status: "complete" }, { label: "Merge #95 and install Live billing migration", status: "complete" }] },
                { name: "Remaining baseline", checks: [{ label: "Dedicated NET Accounts workspace — PR #98, QA and Live SQL", status: "complete" }, { label: "Shared reminders", status: "pending" }, { label: "Prebuilt jobs and fixed-price work — Test QA", status: "complete" }, { label: "Inventory stock and reservations — Test QA", status: "complete" }, { label: "Held stock consumed at Ready for Payment — Test QA", status: "complete" }, { label: "Dashboard and grouped navigation polish", status: "complete" }, { label: "Final reports and responsive review", status: "pending" }] },
                { name: "Owner controls", checks: [{ label: "Shop profile and tax", status: "complete" }, { label: "Inspections and media", status: "complete" }, { label: "Requests and documents", status: "complete" }, { label: "Behavior and appearance", status: "complete" }, { label: "Data management", status: "complete" }, { label: "Users and permissions", status: "complete" }] },
                { name: "Data and security", checks: [{ label: "Explicit shop scoping", status: "complete" }, { label: "Sensitive-workflow RLS", status: "complete" }, { label: "Private media storage", status: "complete" }, { label: "Existing scoped backup recovery", status: "complete" }, { label: "Inventory-inclusive restore rehearsal", status: "pending", critical: true }, { label: "Live prebuilt/receiving migrations verified", status: "pending", critical: true }] },
                { name: "Launch validation", checks: [{ label: "Manual core workflow pass", status: "complete" }, { label: "Full phone-width review", status: "pending" }, { label: "SQL and UI regression coverage", status: "complete" }, { label: "Automated browser smoke coverage", status: "pending", critical: true }, { label: "External shop pilot", status: "pending", critical: true }] }
            ] },
            { name: "Mobile Service", description: "Field-service workflow, mobile persistence, office handoff, and technician deployment.", href: "pages/Mobile/MobileDashboard.html", gates: [{ name: "Build", status: "pending" }, { name: "Database / RLS", status: "pending" }, { name: "Responsive", status: "complete" }, { name: "Internal test", status: "complete" }, { name: "External pilot", status: "pending" }, { name: "Launch approval", status: "pending" }], stages: [
                { name: "Field workflow", checks: [{ label: "Appointments", status: "complete" }, { label: "Customers", status: "complete" }, { label: "Field jobs", status: "complete" }, { label: "Invoices", status: "complete" }, { label: "Expenses", status: "complete" }] },
                { name: "Cloud data foundation", checks: [{ label: "Supabase persistence", status: "pending", critical: true }, { label: "Tenant scoping", status: "pending", critical: true }, { label: "Shared unit history", status: "pending" }, { label: "Offline-sync strategy", status: "pending" }] },
                { name: "Office handoff", checks: [{ label: "Appointment to field job", status: "complete" }, { label: "Field job to draft invoice", status: "complete" }, { label: "Shared Shop account handoff", status: "pending" }] },
                { name: "Launch validation", checks: [{ label: "Phone layout pass", status: "complete" }, { label: "Authenticated field pilot", status: "pending", critical: true }, { label: "SQL and UI regression coverage", status: "complete" }, { label: "Automated browser smoke coverage", status: "pending", critical: true }] }
            ] },
            { name: "Personal Fleet", description: "Cloud fleet records, maintenance, repair orders, regional formats, and beta access.", href: "pages/PersonalFleet/Personaldashboard.html", gates: [{ name: "Build", status: "complete" }, { name: "Database / RLS", status: "complete" }, { name: "Responsive", status: "pending" }, { name: "Internal test", status: "complete" }, { name: "External pilot", status: "pending" }, { name: "Launch approval", status: "pending" }], stages: [
                { name: "Account and setup", checks: [{ label: "Private invitations", status: "complete" }, { label: "Cloud account records", status: "complete" }, { label: "Fleet naming", status: "complete" }, { label: "Regional units and currency", status: "complete" }] },
                { name: "Fleet management", checks: [{ label: "Create and edit units", status: "complete" }, { label: "Archive and restore", status: "complete" }, { label: "Dashboard scopes", status: "complete" }] },
                { name: "Maintenance workflow", checks: [{ label: "Service history and reminders", status: "complete" }, { label: "Repair orders", status: "complete" }, { label: "Technician assignment", status: "complete" }, { label: "Exports and backups", status: "complete" }] },
                { name: "Beta validation", checks: [{ label: "Primary invitation flow", status: "complete" }, { label: "Two feedback accounts complete", status: "pending", critical: true }, { label: "Full phone-width review", status: "pending" }, { label: "SQL and UI regression coverage", status: "complete" }, { label: "Automated browser smoke coverage", status: "pending", critical: true }] }
            ] },
            { name: "Commercial Fleet", description: "Six-page maintenance and metrics frame. Sample records stay in this browser; account access, sync, Shop/Mobile handoff, and tracking integrations are still planned.", href: "pages/CommercialFleet/index.html", concept: "Six-page metrics-first prototype · browser-local data · no authenticated commercial tenant", roadmap: true, gates: [{ name: "Production build", status: "planned" }, { name: "Database / RLS", status: "planned" }, { name: "Responsive", status: "planned" }, { name: "Internal test", status: "planned" }, { name: "External pilot", status: "planned" }, { name: "Launch approval", status: "planned" }], stages: [
                { name: "Fleet foundation", checks: [{ label: "Organization and division model", status: "planned", critical: true }, { label: "Commercial unit registry", status: "planned" }, { label: "Driver and operator assignments", status: "planned" }, { label: "Bulk fleet import and onboarding", status: "planned" }] },
                { name: "Maintenance operations", checks: [{ label: "Preventive-maintenance schedules", status: "planned" }, { label: "Inspections and DVIR workflow", status: "planned" }, { label: "Work orders and approvals", status: "planned" }, { label: "Downtime and availability tracking", status: "planned" }] },
                { name: "Cost and compliance", checks: [{ label: "Total cost of ownership", status: "planned" }, { label: "Cost centers and budgets", status: "planned" }, { label: "Fuel and tire tracking", status: "planned" }, { label: "Registration, insurance, and compliance", status: "planned" }, { label: "Commercial reporting", status: "planned" }] },
                { name: "Dispatch and integrations", checks: [{ label: "GPS and telematics foundation", status: "planned" }, { label: "Routing and dispatch", status: "planned" }, { label: "Shop and Mobile handoff", status: "planned" }, { label: "Accounting and API connections", status: "planned" }] },
                { name: "Deployment validation", checks: [{ label: "Commercial tenant isolation", status: "planned", critical: true }, { label: "Enterprise permissions", status: "planned", critical: true }, { label: "Fleet-data migration validation", status: "planned" }, { label: "Commercial field pilot", status: "planned", critical: true }, { label: "Automated and scale testing", status: "planned", critical: true }] }
            ] },
            { name: "Snow Desk", description: "Standalone winter operations prototype for estimates, routes, assigned people, stop priority, and manual weather planning.", href: "pages/SnowDesk/index.html", concept: "Estimator and route planner · browser-local data · no live weather, notifications, billing, or sign-in", roadmap: true, gates: [{ name: "Production build", status: "planned" }, { name: "Database / RLS", status: "planned" }, { name: "Responsive", status: "planned" }, { name: "Internal test", status: "planned" }, { name: "External pilot", status: "planned" }, { name: "Launch approval", status: "planned" }], stages: [
                { name: "Connected operations", checks: [{ label: "Account and tenant data model", status: "planned" }, { label: "Shared route schedule", status: "planned" }, { label: "Weather alerts and live feed", status: "planned" }, { label: "Billing handoff", status: "planned" }] },
                { name: "Validation", checks: [{ label: "Phone and desktop visual review", status: "planned" }, { label: "Authentication and data isolation", status: "planned", critical: true }, { label: "Winter operations field pilot", status: "planned" }] }
            ] }
        ],
        attention: [
            { title: "Shop Btest recovery blockers", detail: "Full offline queue/sync, inventory-inclusive restore and ambiguous AP creation recovery remain open. No release approval is implied.", state: "partial" },
            { title: "Shop setup clarity", detail: "PR99 merged; timezone change/revert warnings and tax/staff links verified. Full fresh-shop setup remains pending.", state: "working" },
            { title: "Operational data layer", detail: "Shop, Mobile, and Personal Fleet do not yet share one Supabase model.", state: "partial" },
            { title: "Browser automation coverage", detail: "SQL/UI regression coverage plus guided owner/writer/tech and document-upload checks are available. Btest results still require scenario evidence.", state: "partial" },
            { title: "Mobile cloud persistence", detail: "The field workflow still needs shop-scoped Supabase persistence and tenant isolation.", state: "not-connected" },
            { title: "Personal Fleet field test", detail: "Complete onboarding and real workflow feedback with both complimentary accounts.", state: "working" },
            { title: "Responsive coverage", detail: "The complete Shop and Personal Fleet page sets still need a documented phone-width pass.", state: "partial" },
            { title: "External launch validation", detail: "Shop and Mobile still need real pilot use before deployment can be marked complete.", state: "partial" }
        ],
        backlog: [
            { title: "Shared reminders", detail: "Required for pilot: one scoped reminder core linked to records across the larger modules.", state: "planned" },
            { title: "Prebuilt jobs and fixed pricing", detail: "Flat, itemized and mixed pricing, substitutions, saved versions and role access verified in Test. Live migration verification remains open.", state: "complete" },
            { title: "Inventory recovery and contention", detail: "Reservations and consumption verified in Test; run multi-connection contention, retry and inventory-inclusive restore scenarios.", state: "working" },
            { title: "Final visual verification", detail: "Dashboard, inventory and navigation polished. Verify the physical wide monitor and complete the phone-width sweep.", state: "working" },
            { title: "Move Mobile Service to Supabase", detail: "Replace local-only persistence with shop-scoped cloud records and policies.", state: "planned" },
            { title: "Pilot Shop Operations", detail: "Run the complete authenticated workflow with an external shop account.", state: "planned" },
            { title: "Field-test Personal Fleet beta", detail: "Validate invitations, cloud persistence, backups, and phone layouts with the two feedback accounts.", state: "working" },
            { title: "Add browser smoke coverage", detail: "Build on the existing SQL/UI regression suites with signed-in browser checks for auth, navigation and critical workflows.", state: "planned" },
            { title: "Complete responsive review", detail: "Verify every Shop and Personal Fleet page at phone width.", state: "partial" }
        ],
        activity: [
            { title: "Oct 22 — Guided Btest desk ready", detail: "Test-only owner/admin run journal with build references, evidence, scoped local persistence and JSON export. Twelve scenarios start without passes; three recovery gates start blocked." },
            { title: "Oct 21–22 — Shop workflow and visual QA", detail: "Grouped navigation, prebuilt pricing/substitution/stock lifecycle and writer/tech access checked. Upload-only OCR verified with a saved image and two-page PDF extraction; real supplier layouts remain pending. Dashboard colors and desktop width refined." },
            { title: "Oct 14 — First 100 PR checkpoint", detail: "PR99 setup clarity merged. PR100 records the build history and agreed pilot scope: prebuilt jobs, linked inventory, reviewed AP receiving with PO/RO allocation, confirmations/audit and reminders. Implementation remains ahead." },
            { title: "Oct 14 — NET Accounts verified and live", detail: "PR #98 merged; shared balances, partial/full payment refresh, writer payment shortcut, customer history navigation and cross-shop denial verified. Live SQL returned true/true. Automated aging boundary and access checks passed." },
            { title: "Oct 13 — Payment workflow verified and merged", detail: "PR #94: partial/split payments, audited history, reversals, legacy Paid entries, consistent A/R and safe pickup automation. Guided QA passed; payment SQL installed in Test and Live." },
            { title: "Oct 13 — Technician redirect loop fixed", detail: "Normalized Cloudflare extensionless routes; tech invoice access redirects back to a stable dashboard. Cross-shop invoice access denied in guided QA." },
            { title: "Oct 14 — Customer billing verified and live", detail: "PR #95 merged with 13 passing suites. Guided QA passed NET/PO/hold/pickup, immutable issued terms, tax, local due dates, writer access, A/R filters, document persistence and cross-shop invoice denial. Live SQL confirmed true/true; payment shortcut and unavailable-invoice UI verified." },
            { title: "Oct 13 — Customer desk verified and merged", detail: "PR #91: scoped search, selectable page length, preserved return state and customer history. Two-shop checks passed; customer desk SQL confirmed in Live." },
            { title: "Oct 12 — Development line counter connected", detail: "PRs #92/#93: module and total source counters update from repository snapshots, with tests, generated files and dependencies separated." },
            { title: "Snow Desk and Commercial Fleet frames merged", detail: "Snow Desk estimator and route planner plus the six-page Commercial Fleet metrics frame are available as browser-local concepts." },
            { title: "Long Shift branding merged", detail: "Public and workspace names now use Long Shift; legacy URLs and backup identifiers remain compatible." },
            { title: "Shop navigation completed", detail: "The shared settings hamburger is now available across authenticated Shop pages." },
            { title: "Granular permissions enforced", detail: "Role presets and sensitive actions are protected in both the interface and database." },
            { title: "Shop data recovery connected", detail: "Scoped exports, validated backups, and protected restore are available in Data Management." },
            { title: "Personal Fleet beta connected", detail: "Cloud records, manual service entries, feature access, 20-unit limits, and complimentary invitations are wired." },
            { title: "Mobile Service workflow completed", detail: "Appointments now flow into jobs and draft invoices." }
        ]
    };

    const byId = (id) => document.getElementById(id);
    const labelForState = (state) => ({ live: "Live", complete: "Complete", working: "Working", partial: "Partial", planned: "Planned", pending: "Pending", blocked: "Blocked", error: "Error", "not-connected": "Not connected" }[state] || state);
    const flattenChecks = (module) => module.stages.flatMap((stage) => stage.checks);
    const completedChecks = (checks) => checks.filter((check) => check.status === "complete").length;
    const completionPercent = (checks) => checks.length ? Math.round((completedChecks(checks) / checks.length) * 100) : 0;
    const moduleState = (progress, roadmap) => roadmap ? "planned" : progress === 100 ? "live" : progress >= 75 ? "working" : "partial";
    const passedGates = (module) => module.gates.filter((gate) => gate.status === "complete").length;

    function gateMarkup(gate) {
        return `<li class="${gate.status}" title="${gate.name}: ${labelForState(gate.status)}"><span aria-hidden="true"></span><strong>${gate.name}</strong><small>${labelForState(gate.status)}</small></li>`;
    }

    function stageMarkup(stage) {
        const done = completedChecks(stage.checks);
        const progress = completionPercent(stage.checks);
        const state = progress === 100 ? "complete" : progress === 0 ? "planned" : "working";
        return `<details class="stage-row" ${progress < 100 ? "open" : ""}>
            <summary><span><strong>${stage.name}</strong><small>${done}/${stage.checks.length} checks</small></span><span class="stage-progress"><b>${progress}%</b><i><em style="width:${progress}%"></em></i></span></summary>
            <ul>${stage.checks.map((check) => `<li class="${check.status}"><span aria-hidden="true"></span><span>${check.label}${check.critical && check.status !== "complete" ? " <b>Launch blocker</b>" : ""}</span><small>${labelForState(check.status)}</small></li>`).join("")}</ul>
            <span class="visually-hidden">${labelForState(state)}</span>
        </details>`;
    }

    function renderProject() {
        const activeModules = project.modules.filter((module) => !module.roadmap);
        const roadmapModules = project.modules.filter((module) => module.roadmap);
        const allChecks = activeModules.flatMap(flattenChecks);
        const allStages = activeModules.flatMap((module) => module.stages);
        const roadmapStages = roadmapModules.flatMap((module) => module.stages);
        const activeGates = activeModules.flatMap((module) => module.gates);
        const gatesPassed = activeGates.filter((gate) => gate.status === "complete").length;
        const checksDone = completedChecks(allChecks);
        const stagesDone = allStages.filter((stage) => completionPercent(stage.checks) === 100).length;
        const openChecks = allChecks.length - checksDone;
        const blockers = allChecks.filter((check) => check.critical && check.status !== "complete").length;
        const overallProgress = completionPercent(allChecks);
        byId("metric-readiness").textContent = `${overallProgress}%`;
        byId("metric-readiness-detail").textContent = `${checksDone} of ${allChecks.length} checks complete`;
        byId("metric-modules").textContent = String(project.modules.length);
        byId("metric-modules-detail").textContent = `${stagesDone} of ${allStages.length} active stages complete · ${roadmapStages.length} roadmap stages`;
        byId("metric-protected").textContent = String(project.protectedPages);
        byId("metric-protected-detail").textContent = `${project.pages - project.protectedPages} not counted as protected; includes public and concept pages`;
        byId("metric-open-checks").textContent = String(openChecks);
        byId("metric-open-checks-detail").textContent = `${blockers} launch blockers`;
        byId("attention-count").textContent = String(project.attention.length);
        byId("backlog-count").textContent = String(project.backlog.length);

        byId("attention-list").innerHTML = project.attention.map((item) => `
            <div class="attention-item ${item.state}"><span class="attention-icon" aria-hidden="true"></span>
                <div><strong>${item.title}</strong><small>${item.detail}</small></div><span class="state-label">${labelForState(item.state)}</span></div>`).join("");

        byId("deployment-summary").innerHTML = `<div><span>Active-release completion</span><strong>${overallProgress}%</strong></div><div class="progress-track" role="progressbar" aria-label="Active-release completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${overallProgress}"><span style="width:${overallProgress}%"></span></div><small>${checksDone} complete · ${openChecks} open · ${blockers} launch blockers · ${gatesPassed}/${activeGates.length} launch gates passed · Commercial Fleet and Snow Desk tracked as concepts outside active-release readiness</small>`;

        byId("module-grid").innerHTML = project.modules.map((module, index) => {
            const checks = flattenChecks(module);
            const done = completedChecks(checks);
            const progress = completionPercent(checks);
            const blockers = checks.filter((check) => check.critical && check.status !== "complete").length;
            const state = moduleState(progress, module.roadmap);
            return `<article class="module-card"><div class="module-card-top"><span class="module-index">${String(index + 1).padStart(2, "0")}</span><span class="status-chip ${state}">${labelForState(state)}</span></div>
                <h3>${module.name}</h3><p>${module.description}</p>${module.concept ? `<p class="concept-note"><strong>Concept available:</strong> ${module.concept}</p>` : ""}
                <div class="module-progress"><div><span>Deployment readiness</span><strong>${progress}%</strong></div><div class="progress-track" role="progressbar" aria-label="${module.name} deployment readiness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span style="width:${progress}%"></span></div></div>
                <div class="module-metrics"><span><b>${module.stages.length}</b> stages</span><span><b>${done}/${checks.length}</b> checks</span><span><b>${passedGates(module)}/${module.gates.length}</b> gates</span><span><b>${blockers}</b> blockers</span>${module.scope ? `<span><b>${module.scope}</b> scope</span>` : ""}</div>
                <div class="launch-gates"><div><span>Launch gates</span><strong>${passedGates(module)}/${module.gates.length} passed</strong></div><ul>${module.gates.map(gateMarkup).join("")}</ul></div>
                <div class="stage-list">${module.stages.map(stageMarkup).join("")}</div>${module.href ? `<a href="${rootPrefix}${module.href}">${module.concept ? "Open concept →" : "Open module →"}</a>` : '<span class="roadmap-label">No workspace available yet</span>'}</article>`;
        }).join("");

        byId("backlog-list").innerHTML = project.backlog.map((item) => `<li><div><strong>${item.title}</strong><small>${item.detail}</small></div><span class="status-chip ${item.state}">${labelForState(item.state)}</span></li>`).join("");
        byId("activity-list").innerHTML = project.activity.map((item) => `<div class="activity-item"><strong>${item.title}</strong><span>${item.detail}</span></div>`).join("");
        byId("current-focus").textContent = "Shop pilot release preparation";
        byId("focus-detail").textContent = "Mobile accepted · Stripe deferred · release/security checks remain open";
        byId("next-move-title").textContent = project.nextMove.title;
        byId("next-move-module").textContent = project.nextMove.module;
        byId("next-move-task").textContent = project.nextMove.task;
        byId("next-move-dependency").textContent = project.nextMove.dependency;
        byId("next-move-completed").textContent = project.nextMove.lastCompleted;
        byId("next-move-link").href = /^https:\/\//.test(project.nextMove.href) ? project.nextMove.href : `${rootPrefix}${project.nextMove.href}`;
    }

    function healthCard(name, state, value, detail) {
        return `<article class="health-card"><div class="health-card-head"><h3>${name}</h3><span class="status-chip ${state}">${labelForState(state)}</span></div><p>${value}</p><small>${detail}</small></article>`;
    }

    async function checkHealth() {
        const grid = byId("health-grid");
        const refresh = byId("refresh-health");
        refresh.disabled = true;
        refresh.textContent = "Checking…";
        const context = await window.trackRightAuthReady;
        const checks = [
            healthCard("Authentication", context?.user ? "live" : "error", context?.user ? "Signed in" : "Unavailable", context?.user?.email || "No authenticated user returned"),
            healthCard("Membership", context?.membership ? "live" : "error", context?.role || "Unavailable", context?.shop?.name || "No active shop membership returned"),
            healthCard("Deployment", "live", "Online", window.location.hostname || "Local preview"),
            healthCard("Automated tests", "not-connected", "0", "No automated suite is connected yet")
        ];
        try {
            const response = await fetch(`https://api.github.com/repos/${repository}/commits?per_page=1`, { headers: { Accept: "application/vnd.github+json" } });
            if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
            const latest = (await response.json())[0];
            checks.splice(2, 0, healthCard("GitHub", "live", latest?.sha?.slice(0, 7) || "0", latest?.commit?.message?.split("\n")[0] || "No commit returned"));
        } catch (error) {
            checks.splice(2, 0, healthCard("GitHub", "error", "Unavailable", error.message));
        }
        grid.innerHTML = checks.join("");
        const hasError = checks.some((check) => check.includes("status-chip error"));
        byId("sidebar-status-dot").className = `status-dot ${hasError ? "bad" : "good"}`;
        byId("sidebar-status").textContent = hasError ? "Check system status" : "Core systems online";
        refresh.disabled = false;
        refresh.textContent = "Refresh checks";
    }

    function setupNotes() {
        const notes = byId("project-notes");
        const status = byId("notes-status");
        const count = byId("notes-count");
        let timer;
        const updateCount = () => { count.textContent = `${notes.value.length.toLocaleString()} characters`; };
        const saveNotes = () => {
            const payload = { value: notes.value, savedAt: new Date().toISOString() };
            localStorage.setItem(NOTES_KEY, JSON.stringify(payload));
            status.textContent = `Saved ${new Date(payload.savedAt).toLocaleString()}`;
        };
        try {
            const saved = JSON.parse(localStorage.getItem(NOTES_KEY));
            if (saved?.value) { notes.value = saved.value; status.textContent = `Last saved ${new Date(saved.savedAt).toLocaleString()}`; }
        } catch (error) { status.textContent = "Notes storage could not be read"; }
        updateCount();
        notes.addEventListener("input", () => { updateCount(); status.textContent = "Saving…"; window.clearTimeout(timer); timer = window.setTimeout(saveNotes, 450); });
        byId("clear-notes").addEventListener("click", () => {
            if (!notes.value || window.confirm("Clear all project notes saved in this browser?")) { notes.value = ""; localStorage.removeItem(NOTES_KEY); status.textContent = "No local notes saved yet"; updateCount(); }
        });
    }

    function setupNavigation() {
        const sidebar = document.querySelector(".dev-sidebar");
        const button = byId("mobile-menu-button");
        button.addEventListener("click", () => { const isOpen = sidebar.classList.toggle("open"); button.setAttribute("aria-expanded", String(isOpen)); });
        document.querySelectorAll(".dev-nav a").forEach((link) => link.addEventListener("click", () => sidebar.classList.remove("open")));
    }

    function renderCodeCounter(stats) {
        for (const key of ["total", "files", "application", "database", "tests"]) {
            if (!Number.isSafeInteger(stats[key]) || stats[key] < 0) throw new Error("Invalid source count");
        }
        if (stats.total !== stats.application + stats.database + stats.tests || !Number.isFinite(Date.parse(stats.updated_at))) throw new Error("Invalid source count");
        const modules = ["Shop", "Mobile", "PersonalFleet", "CommercialFleet", "SnowDesk", "Shared"];
        if (stats.modules && (modules.some(key => !Number.isSafeInteger(stats.modules[key]) || stats.modules[key] < 0) || modules.reduce((sum,key) => sum + stats.modules[key],0) !== stats.application)) throw new Error("Invalid module counts");
        for (const key of modules) byId(`code-module-${key}`).textContent = stats.modules ? stats.modules[key].toLocaleString() : "—";
        byId("code-line-total").textContent = stats.total.toLocaleString();
        byId("code-file-total").textContent = `${stats.files.toLocaleString()} source files`;
        byId("code-application-total").textContent = stats.application.toLocaleString();
        byId("code-database-total").textContent = stats.database.toLocaleString();
        byId("code-test-total").textContent = stats.tests.toLocaleString();
        byId("code-counter-status").textContent = `Counted ${new Date(stats.updated_at).toLocaleString()} · updates with code pushes`;
    }

    async function counterSnapshot(url) {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 6000);
        try {
            const response = await fetch(url, { cache: "no-store", signal: controller.signal });
            if (!response.ok) throw new Error("Source count unavailable");
            return await response.json();
        } finally { window.clearTimeout(timer); }
    }

    async function refreshCodeCounter() {
        const button = byId("refresh-code-counter"), status = byId("code-counter-status");
        if (button.disabled) return;
        button.disabled = true;
        try {
            const stats = await counterSnapshot("../../data/code-stats.json");
            renderCodeCounter(stats);
            const branch = window.location.hostname.endsWith(".pages.dev") ? stats.branch : "master";
            if (typeof branch === "string" && branch !== "HEAD") {
                try {
                    renderCodeCounter(await counterSnapshot(`https://raw.githubusercontent.com/Jveslky/Operations-studio-v1/${encodeURIComponent(branch)}/data/code-stats.json?t=${Date.now()}`));
                } catch (_) { /* The deployed count is already visible. */ }
            }
        } catch (error) {
            byId("code-file-total").textContent = byId("code-line-total").textContent === "—" ? "Source count unavailable" : byId("code-file-total").textContent;
            status.textContent = "Could not refresh source count. Try again shortly.";
        } finally { button.disabled = false; }
    }

    async function initialize() {
        const context = await window.trackRightAuthReady;
        if (!context) return;
        if (context.platformRole !== "platform_owner" && context.platformRole !== "platform_admin") {
            byId("development-dashboard").hidden = true;
            document.querySelector(".dev-sidebar").hidden = true;
            byId("development-access-denied").hidden = false;
            return;
        }
        byId("current-date").textContent = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
        byId("refresh-code-counter").addEventListener("click", refreshCodeCounter);
        refreshCodeCounter();
        window.setInterval(() => { if (!document.hidden) refreshCodeCounter(); }, 300000);
        renderProject(); setupNotes(); setupNavigation();
        byId("refresh-health").addEventListener("click", checkHealth);
        await checkHealth();
    }

    initialize().catch((error) => {
        console.error("Development dashboard failed to initialize:", error);
        byId("sidebar-status-dot")?.classList.add("bad");
        if (byId("sidebar-status")) byId("sidebar-status").textContent = "Dashboard error";
    });
})();
