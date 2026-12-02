#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const root = process.cwd();
const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
const bridgeAt = html.indexOf('js/bootstrap/dashboard-module-bridge.js');
const routerAt = html.indexOf('js/15-router.js');
const errors = [];
if (bridgeAt < 0 || routerAt < 0 || bridgeAt > routerAt) errors.push('Dashboard module bridge must load before 15-router.js.');
const roles = [
  ['learner', 'public/dashboards/user', 'user:'],
  ['expert', 'public/dashboards/expert', 'expert:'],
  ['admin', 'public/js/dashboards/admin', 'admin:'],
  ['institution', 'public/js/dashboards/institution', 'institution:'],
];
const loaded = new Set([...html.matchAll(/<script\s+src=["']([^"']+)["']/g)].map(m => m[1].replace(/^\//, '')));
let checked = 0;
for (const [role, folder, keyPrefix] of roles) {
  const dir = path.join(root, folder);
  if (!fs.existsSync(dir)) { errors.push(`Missing ${role} module folder: ${folder}`); continue; }
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'index.js' && f !== 'actions.js' && f !== 'helpers.js' && f !== 'modals.js' && f !== 'config.js' && f !== 'state.js')) {
    checked++;
    const full = path.join(dir, file);
    const body = fs.readFileSync(full, 'utf8');
    const publicPath = path.relative(path.join(root, 'public'), full).replace(/\\/g, '/');
    if (!loaded.has(publicPath) && !loaded.has('/' + publicPath)) errors.push(`Module not loaded by public/index.html: ${publicPath}`);
    if (/EHDashboardModules\s*\[/.test(body) && !body.includes('EHDashboardApi.fetch(') && /fetch\(/.test(body)) errors.push(`Generated module still uses unauthenticated fetch(): ${publicPath}`);
  }
}
const routes = fs.readFileSync(path.join(root, 'src/routes/index.js'), 'utf8');
const demoRouter = fs.readFileSync(path.join(root, 'src/demo/router.js'), 'utf8');
const demoWorkspace = fs.readFileSync(path.join(root, 'src/demo/workspace.js'), 'utf8');
if (!routes.includes("app.use('/api/workspace', requireDBSwitch, workspaceRoutes)")) errors.push('Actual mode does not mount the shared /api/workspace route.');
if (!demoRouter.includes("require('./workspace')")) errors.push('Demo mode does not register the shared workspace handler.');
if (!demoWorkspace.includes('workspaceRecords') || !demoWorkspace.includes('req.method')) errors.push('Demo workspace handler does not implement workspace endpoints.');
const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
if (!(server.indexOf('mountDemoRouter(app)') >= 0 && server.indexOf('mountRoutes(app)') > server.indexOf('mountDemoRouter(app)'))) errors.push('Demo API router must be mounted before the regular API routes.');
const bridge = fs.readFileSync(path.join(root, 'public/js/bootstrap/dashboard-module-bridge.js'), 'utf8');
for (const token of ['registerUserDashboardModule','registerExpertDashboardModule','registerAdminDashboardModule','registerInstitutionDashboardModule','mountActive','authenticatedFetch']) {
  if (!bridge.includes(token)) errors.push(`Bridge missing required integration: ${token}`);
}
const workspaceModules = [];
for (const [role, folder] of [['learner','public/dashboards/user'],['expert','public/dashboards/expert'],['admin','public/js/dashboards/admin'],['institution','public/js/dashboards/institution']]) {
  for (const file of fs.readdirSync(path.join(root, folder)).filter(f => f.endsWith('.js'))) {
    const body = fs.readFileSync(path.join(root, folder, file), 'utf8');
    if (body.includes('EHDashboardModules') && /const API_ENDPOINT\s*=/.test(body)) {
      workspaceModules.push({ role, file });
      if (!body.includes(`/api/workspace/${role}?feature=`)) errors.push(`Generated module does not use the shared workspace API: ${folder}/${file}`);
      if (!body.includes('{ title: value, feature: MODULE_ID }')) errors.push(`Generated module does not submit its feature key: ${folder}/${file}`);
    }
  }
}
const result = { ok: errors.length === 0, checkedDashboardFiles: checked, generatedWorkspaceModules: workspaceModules.length, errors };
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
