# Lucky Main — Four-Dashboard Navigation and Module Repair

## Scope reviewed

Source archive: `lucky-main-next-stage-2.zip` (Stage 2 project). The repair covers the learner/user, expert, administrator and institution dashboard frontends and their shared module loading path.

## Root causes found

1. **Two incompatible frontend module contracts were mixed.** Older dashboard pages return HTML from role-specific render functions. Newer generated pages export asynchronous `render(container, context)` or `mount(container, apiClient)` functions. The four dashboards did not consistently register, dispatch or mount the newer modules.
2. **Registration hooks were missing.** Generated module files called `registerUserDashboardModule`, `registerExpertDashboardModule`, `registerAdminDashboardModule` or `registerInstitutionDashboardModule`, but the matching global functions were not reliably present when those scripts executed. The modules wrote to `EHDashboardModules`, but dashboard renderers did not consistently consume that registry.
3. **Navigation did not expose the full registered module set.** Expert and institution renderers only mapped their original core tabs. Additional learner, expert, admin and institution modules existed as files but were not added to their role navigation/dispatchers.
4. **Admin module placeholders were not real mounts.** The prior harmonizer could add placeholder admin navigation for some `ExpertHubModules` entries without invoking their actual `mount()` function.
5. **Generated module API paths did not match the server routes.** 106 generated modules requested `/api/{role}/{module}` endpoints. Those dedicated endpoints were not present as a complete set. Lucky already has a shared role-scoped workspace API at `/api/workspace/:domain`, implemented for both normal database mode and demo mode.
6. **Generated modules bypassed the main authenticated API client.** Their direct `fetch()` calls did not consistently attach the bearer token used by Lucky's `apiCall()` function. This could cause unauthorised responses even when the normal dashboard was signed in.
7. **The existing loader checker was too weak.** `scripts/check-dashboard-loaders.js` only checks that files exist and are not tiny placeholders. It does not verify navigation registration, mount contracts, authentication or route compatibility.

## Changes applied

### New shared module bridge

- `public/js/bootstrap/dashboard-module-bridge.js` added.
- Loaded from `public/index.html` immediately before `js/15-router.js`, after dashboard modules have been declared.
- Supports both `render(container, context)` and `mount(container, apiClient)` module contracts.
- Provides role-aware module lookup, navigation entries, mount points, retryable error UI and authenticated API adapters.
- Defines the missing role registration hooks for learner, expert, admin and institution modules.
- Registers generated admin modules in `AdminDash` so they appear in the real admin navigation and mount their real UI.

### Four dashboard dispatchers updated

- `public/js/11-user.js`: learner modules are now discoverable from the registry, shown in the additional-modules navigation section and mounted when selected. The error handler no longer throws a second error if an optional `reportError` hook is absent.
- `public/dashboards/expert/index.js`: expert generated modules are added to navigation and mounted through the bridge; core legacy tabs keep their existing render functions.
- `public/js/dashboards/institution/index.js`: generated institution modules are added to navigation and mounted; the default dispatcher now checks the module registry before falling back to the overview.
- `public/js/09-admin.js`: mountable admin modules are mounted after the admin shell renders.
- `public/js/14-actions.js`: shared tab rerender now mounts the active bridged module after navigation.
- `public/js/15-router.js`: active bridged module is mounted on initial dashboard load; hydration failures are logged with role/tab detail and displayed in the page rather than silently disappearing.

### API path and authentication repair

- 106 generated module files across `public/dashboards/user/`, `public/dashboards/expert/`, `public/js/dashboards/admin/` and `public/js/dashboards/institution/` now use the existing `/api/workspace/{learner|expert|admin|institution}?feature={module-id}` API.
- Their create requests now submit `feature: MODULE_ID`, which is required by the existing workspace route.
- Their network requests use `window.EHDashboardApi.fetch()`, which delegates to Lucky's `apiCall()` and therefore uses the signed-in bearer token, configured API base and the same backend route in demo and database modes.
- This generic workspace contract provides list/create operations for the generated operational record modules. It does **not** magically replace dedicated business workflows such as real assessment grading, payout approval or course entitlement; those continue to use their dedicated domain APIs and require separate functional verification.

### Automated checks added

- `scripts/check-dashboard-navigation.js` added.
- `npm run check:dashboards` added to `package.json`.
- `tests/unit/dashboard-module-bridge.test.js` added.
- The dashboard checker verifies script inclusion/order, generated module endpoint conventions, role registration hooks and presence of both actual-mode and demo-mode workspace route mounts.

## Verification performed

| Check | Result |
|---|---|
| JavaScript syntax across `public/` | 420 files checked; 0 syntax errors |
| Dashboard navigation/module checker | Passed; 264 dashboard files checked; 106 generated workspace modules verified |
| Route consistency checker | Passed |
| Build verification | Passed |
| Unit tests | Passed, including the new bridge test |
| Full integration suite | Not completed in this environment: `express` is not installed in the working environment (`Cannot find module 'express'`) |
| Browser automation / live click-through | Not completed; requires installed dependencies and a running Lucky server |

## Demo mode and actual mode

Both modes use the same browser-side authenticated API adapter and the same `/api/workspace/:domain` URL contract.

- **Demo mode:** `server.js` mounts `mountDemoRouter(app)` before normal routes; `src/demo/router.js` includes `./workspace`; `src/demo/workspace.js` handles learner, expert, admin and institution workspace records in demo memory.
- **Database mode:** `src/routes/index.js` mounts `workspaceRoutes` at `/api/workspace`; `src/routes/workspace.js` enforces role access and persists records through the database.

The static checker confirms this wiring exists. A live end-to-end run in each mode is still required before release.

## Files changed or added

- Added: `public/js/bootstrap/dashboard-module-bridge.js`
- Added: `scripts/check-dashboard-navigation.js`
- Added: `tests/unit/dashboard-module-bridge.test.js`
- Added: `docs/dashboard-audit/DASHBOARD_NAVIGATION_REPAIR_REPORT.md`
- Updated: `public/index.html`
- Updated: `public/js/11-user.js`
- Updated: `public/dashboards/expert/index.js`
- Updated: `public/js/dashboards/institution/index.js`
- Updated: `public/js/09-admin.js`
- Updated: `public/js/14-actions.js`
- Updated: `public/js/15-router.js`
- Updated: 106 generated dashboard module files to use authenticated shared workspace API paths
- Updated: `package.json`

## Required deployment and manual verification

1. Extract the updated project and run `npm ci` from the project root.
2. Run `npm run lint`, `npm run check:dashboards`, `npm run check:routes`, `npm run verify:build` and `npm run test:unit`.
3. Start demo mode using the project's documented demo environment configuration. Sign in with each role's demo account and open every additional-modules section.
4. For learner, expert, admin and institution roles, verify that a generated module loads, lists records, creates a record, refreshes the list and shows a useful error if the API is unavailable.
5. Start database mode against a staging database. Apply migrations, create role test accounts and repeat the same module checks.
6. Test role isolation: learner cannot read expert/admin/institution workspace records; expert cannot access another expert's records; institution data remains institution-scoped; admin access follows the admin policy.
7. Inspect browser DevTools Network and Console. There should be no dashboard module 404, missing function, missing registration, unauthorised request or uncaught render error.
8. Run the full integration and Playwright/browser suites after dependencies are installed. Do not mark production-ready until these pass.

## Important limitation

This repair addresses the shared navigation, module discovery, mount lifecycle and generated-module API contract. It does not claim every dashboard feature has been fully implemented as a domain-specific business workflow. Some older files under dashboard folders are reusable view components (not standalone pages) and should only be exposed through a page controller that supplies their required data and action callbacks. Dedicated workflow verification remains necessary for payments, bookings, course delivery, grading, tenant administration and payouts.
