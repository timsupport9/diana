'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('public/js/bootstrap/dashboard-module-bridge.js', 'utf8');
const root = { innerHTML: '', querySelector(sel) { return sel === '#eh-dashboard-module-root' ? this : null; }, setAttribute() {} };
const adminRegs = [];
const window = {
  EHDashboardModules: {
    'learner:adaptive-learning': { id: 'adaptive-learning', title: 'Adaptive Learning', async render(el, ctx) { el.innerHTML = 'mounted'; assert.equal(ctx.role, 'learner'); } },
    'expert:affiliate-performance': { id: 'affiliate-performance', title: 'Affiliate Performance', async render(el) { el.innerHTML = 'expert-mounted'; } },
    'admin:accounting-management': { id: 'accounting-management', title: 'Accounting Management', async render(el) { el.innerHTML = 'admin-mounted'; } },
    'institution:academic-intervention': { id: 'academic-intervention', title: 'Academic Intervention', async render(el) { el.innerHTML = 'institution-mounted'; } },
  },
  ExpertHubModules: {},
  AdminDash: { modules: {}, reg(id, mod) { this.modules[id] = mod; adminRegs.push(id); } },
  CONFIG: { API_BASE: '' },
  currentUser: { id: 1 }, S: {},
  async apiCall(endpoint, method, body) { return { endpoint, method, body }; },
};
const context = { window, document: {}, console, URLSearchParams, activeTab: 'dashboard' };
vm.createContext(context);
vm.runInContext(source, context);
const bridge = window.DashboardModuleBridge;
assert.equal(bridge.has('learner', 'adaptive-learning'), true);
assert.equal(bridge.has('expert', 'affiliate-performance'), true);
assert.equal(bridge.has('admin', 'accounting-management'), true);
assert.equal(bridge.has('institution', 'academic-intervention'), true);
assert.match(bridge.navHtml('learner'), /adaptive-learning/);
assert.match(bridge.navHtml('institution'), /academic-intervention/);
assert.ok(adminRegs.includes('accounting-management'));
(async () => {
  assert.equal(await bridge.mount('learner', 'adaptive-learning', root), true);
  assert.equal(root.innerHTML, 'mounted');
  const response = await bridge.authenticatedFetch('/api/test', { method: 'POST', body: JSON.stringify({ a: 1 }) });
  assert.equal(response.ok, true);
  assert.equal(JSON.stringify(await response.json()), JSON.stringify({ endpoint: '/api/test', method: 'POST', body: { a: 1 } }));
  console.log('PASS: dashboard-module-bridge.test.js');
})().catch(err => { console.error(err); process.exit(1); });
