/* Lucky dashboard module bridge
 * Unifies legacy HTML renderers with asynchronous mount(container, context)
 * modules. Uses apiCall so bearer-token auth and demo-mode API routing work.
 */
(function (global) {
  'use strict';
  const mounted = new WeakMap();
  const known = {
    expert: ['AccreditationCredentialsModule', 'IpAndContentRightsModule'],
    admin: ['DeveloperPortalAdminModule', 'DigitalTrustConsoleModule', 'ExperimentsConsoleModule', 'IncidentCommandModule', 'InfrastructureCostsModule', 'MultiRegionControlModule'],
    institution: ['ExamProctoringModule', 'OrganizationHierarchyModule', 'ResearchProjectsModule', 'TimetableOptimizerModule'],
    learner: ['OfflineSyncCenterModule', 'VirtualLabsModule'],
  };
  const titleCase = s => String(s || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  function slug(s) { return String(s || '').replace(/Module$/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase(); }
  function apiClient() {
    return {
      get: path => global.apiCall(path, 'GET'),
      post: (path, body) => global.apiCall(path, 'POST', body),
      put: (path, body) => global.apiCall(path, 'PUT', body),
      delete: path => global.apiCall(path, 'DELETE'),
    };
  }
  // A Response-like adapter for newer generated modules that call fetch() directly.
  async function authenticatedFetch(url, options = {}) {
    const base = global.CONFIG && global.CONFIG.API_BASE ? global.CONFIG.API_BASE : '';
    let endpoint = String(url || '');
    if (base && endpoint.startsWith(base)) endpoint = endpoint.slice(base.length);
    if (/^https?:\/\//i.test(endpoint)) throw new Error('External module API URLs are not permitted through the dashboard API bridge.');
    const method = String(options.method || 'GET').toUpperCase();
    let body = null;
    if (options.body != null) {
      try { body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body; }
      catch (_) { body = options.body; }
    }
    try {
      const data = await global.apiCall(endpoint, method, body);
      return { ok: true, status: 200, json: async () => data, text: async () => JSON.stringify(data) };
    } catch (err) {
      return { ok: false, status: err.status || 500, json: async () => ({ error: err.message }), text: async () => err.message };
    }
  }
  global.EHDashboardApi = { fetch: authenticatedFetch, client: apiClient };

  function getModule(role, tab) {
    const all = global.EHDashboardModules || {};
    const roleKey = role === 'user' ? 'learner' : role;
    if (all[roleKey + ':' + tab]) return all[roleKey + ':' + tab];
    const special = (known[roleKey] || []).find(k => slug(k) === tab);
    if (special && global.ExpertHubModules && global.ExpertHubModules[special]) return global.ExpertHubModules[special];
    return null;
  }
  function extraModules(role) {
    const roleKey = role === 'user' ? 'learner' : role;
    const result = [];
    Object.keys(global.EHDashboardModules || {}).forEach(key => {
      const prefix = roleKey + ':';
      if (key.startsWith(prefix)) {
        const id = key.slice(prefix.length), mod = global.EHDashboardModules[key];
        if (mod && typeof mod.render === 'function') result.push({ id, title: mod.title || titleCase(id), icon: 'fa-cubes' });
      }
    });
    (known[roleKey] || []).forEach(k => {
      const mod = global.ExpertHubModules && global.ExpertHubModules[k];
      if (mod && typeof mod.mount === 'function') result.push({ id: slug(k), title: titleCase(k), icon: 'fa-puzzle-piece' });
    });
    return result.sort((a,b) => a.title.localeCompare(b.title));
  }
  function navHtml(role) {
    const items = extraModules(role);
    if (!items.length) return '';
    return '<div class="sidebar-section-title">Additional modules</div>' + items.map(x =>
      `<button class="sidebar-item ${(typeof activeTab !== 'undefined' ? activeTab : '') === x.id ? 'sidebar-item-active' : ''}" data-tab="${x.id}"><i class="fas ${x.icon} sidebar-icon"></i><span class="sidebar-label">${x.title}</span></button>`
    ).join('');
  }
  function has(role, tab) { return !!getModule(role, tab); }
  function placeholder(role, tab) {
    const mod = getModule(role, tab);
    const title = mod && mod.title ? mod.title : titleCase(tab);
    return `<section class="panel eh-bridged-module"><div id="eh-dashboard-module-root" data-eh-module-role="${role}" data-eh-module-tab="${tab}"><p class="text-muted">Loading ${title}…</p></div></section>`;
  }
  async function mount(role, tab, host) {
    if (!host || !has(role, tab)) return false;
    const root = host.querySelector('#eh-dashboard-module-root') || host.querySelector('[data-eh-module-root]');
    if (!root) return false;
    const mod = getModule(role, tab);
    if (mounted.get(root) === mod) return true;
    mounted.set(root, mod);
    root.innerHTML = '<p class="text-muted">Loading module…</p>';
    try {
      const context = { role, tab, user: global.currentUser || null, state: global.S || {}, api: apiClient(), apiClient: apiClient(), demoMode: !!(global.CONFIG && global.CONFIG.DEMO_MODE) };
      if (typeof mod.render === 'function') await mod.render(root, context);
      else if (typeof mod.mount === 'function') await mod.mount(root, apiClient(), context);
      else throw new Error('Module has no render(container) or mount(container) function.');
      return true;
    } catch (err) {
      console.error('[dashboard-module-bridge]', role, tab, err);
      root.innerHTML = `<div class="alert alert-danger"><strong>Module failed to load.</strong><p>${String(err && err.message || err).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</p><button type="button" class="btn btn-secondary" data-eh-module-retry>Retry</button></div>`;
      const retry = root.querySelector('[data-eh-module-retry]');
      if (retry) retry.addEventListener('click', () => { mounted.delete(root); mount(role, tab, host); });
      return false;
    }
  }
  function mountActive(role, tab, host) { return mount(role, tab, host || document.getElementById('role-content')); }

  // The legacy-generated module files call these registration hooks. Keep a
  // registry even if their load order changes; actual module objects are read
  // from EHDashboardModules once all scripts have loaded.
  global.registerUserDashboardModule = function (id, mod) {
    global.EHDashboardModules = global.EHDashboardModules || {};
    if (mod) global.EHDashboardModules['learner:' + id] = mod;
  };
  global.registerInstitutionDashboardModule = function (id, mod) {
    global.EHDashboardModules = global.EHDashboardModules || {};
    if (mod) global.EHDashboardModules['institution:' + id] = mod;
  };
  global.registerExpertDashboardModule = function (id, mod) {
    global.EHDashboardModules = global.EHDashboardModules || {};
    if (mod) global.EHDashboardModules['expert:' + id] = mod;
  };
  global.registerAdminDashboardModule = function (id, mod) {
    global.EHDashboardModules = global.EHDashboardModules || {};
    if (mod) global.EHDashboardModules['admin:' + id] = mod;
  };

  // Register all generated admin modules in the real AdminDash navigation.
  Object.keys(global.EHDashboardModules || {}).filter(k => k.startsWith('admin:')).forEach(key => {
    const id = key.slice('admin:'.length);
    if (global.AdminDash && !global.AdminDash.modules[id]) {
      global.AdminDash.reg(id, { nav: { label: (global.EHDashboardModules[key].title || titleCase(id)), icon: 'fa-puzzle-piece' }, render: () => placeholder('admin', id) });
    }
  });

  // Mountable admin modules are added to the AdminDash registry with real
  // mount points; they are not just decorative placeholder navigation items.
  (known.admin || []).forEach(k => {
    const mod = global.ExpertHubModules && global.ExpertHubModules[k];
    if (!mod || !global.AdminDash || global.AdminDash.modules[slug(k)]) return;
    const id = slug(k);
    global.AdminDash.reg(id, { nav: { label: titleCase(k), icon: 'fa-puzzle-piece' }, render: () => placeholder('admin', id) });
  });

  global.DashboardModuleBridge = { getModule, extraModules, navHtml, has, placeholder, mount, mountActive, authenticatedFetch };
})(window);
