(() => {
  'use strict';

  const ADMIN_EMAILS = new Set(['fluvo.p@gmail.com', 'robertmoya217@gmail.com']);
  const STORAGE_KEY = 'fluvo_admin_supabase_cfg_v1';
  const IS_LOCAL_HOST = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  const DEFAULT_SUPABASE_CFG = {
    url: 'https://svdieszbrxwkqlmhztwr.supabase.co',
    anonKey: 'sb_publishable_0F3uxcLsKVgDng5msof6Qw_8uhSL_4x',
  };

  const state = {
    sb: null,
    session: null,
    leads: [],
    excluded: [],
    messages: [],
    settings: {
      founder_phone: '+584242220172',
      operating_start_hour: 9,
      operating_end_hour: 20,
      min_typing_ms: 2200,
      max_typing_ms: 7000,
      system_prompt:
        'Eres asesor comercial de Fluvo (fluvo.org) hablando con dueños de negocio en Venezuela. Tono calmado, directo, sin jerga técnica. Nunca des precios finales sin aprobación previa de Robert al +584242220172.',
      teleprompter_notes:
        '1) Validar interés y tipo de web requerida. 2) Evaluar trayectoria (reseñas/zona). 3) Consultar monto sugerido a Robert al +584242220172. 4) Responder solo tras su aprobación.',
    },
    activeLeadId: null,
  };

  const el = {
    modeBadge: document.getElementById('modeBadge'),
    userEmailLabel: document.getElementById('userEmailLabel'),
    btnOpenConfig: document.getElementById('btnOpenConfig'),
    btnSignOut: document.getElementById('btnSignOut'),
    statusAnnouncer: document.getElementById('statusAnnouncer'),
    authGate: document.getElementById('authGate'),
    btnGoogleSignIn: document.getElementById('btnGoogleSignIn'),
    adminApp: document.getElementById('adminApp'),
    kpiTotal: document.getElementById('kpiTotal'),
    kpiMobiles: document.getElementById('kpiMobiles'),
    kpiPending: document.getElementById('kpiPending'),
    kpiExcluded: document.getElementById('kpiExcluded'),
    filterForm: document.getElementById('filterForm'),
    searchInput: document.getElementById('searchInput'),
    nicheFilter: document.getElementById('nicheFilter'),
    channelFilter: document.getElementById('channelFilter'),
    leadsTableBody: document.getElementById('leadsTableBody'),
    chatLeadList: document.getElementById('chatLeadList'),
    activeLeadName: document.getElementById('activeLeadName'),
    activeLeadMeta: document.getElementById('activeLeadMeta'),
    btnToggleBot: document.getElementById('btnToggleBot'),
    approvalBar: document.getElementById('approvalBar'),
    approvalRationale: document.getElementById('approvalRationale'),
    approvalForm: document.getElementById('approvalForm'),
    approvedUsdInput: document.getElementById('approvedUsdInput'),
    btnRejectQuote: document.getElementById('btnRejectQuote'),
    messageThread: document.getElementById('messageThread'),
    manualReplyForm: document.getElementById('manualReplyForm'),
    manualReplyInput: document.getElementById('manualReplyInput'),
    settingsForm: document.getElementById('settingsForm'),
    founderPhoneInput: document.getElementById('founderPhoneInput'),
    startHourInput: document.getElementById('startHourInput'),
    endHourInput: document.getElementById('endHourInput'),
    minTypingInput: document.getElementById('minTypingInput'),
    maxTypingInput: document.getElementById('maxTypingInput'),
    systemPromptInput: document.getElementById('systemPromptInput'),
    teleprompterInput: document.getElementById('teleprompterInput'),
    excludeForm: document.getElementById('excludeForm'),
    excludePhoneInput: document.getElementById('excludePhoneInput'),
    excludeLabelInput: document.getElementById('excludeLabelInput'),
    excludedList: document.getElementById('excludedList'),
    configDialog: document.getElementById('configDialog'),
    supabaseConfigForm: document.getElementById('supabaseConfigForm'),
    btnCloseConfig: document.getElementById('btnCloseConfig'),
    btnClearConfig: document.getElementById('btnClearConfig'),
    sbUrlInput: document.getElementById('sbUrlInput'),
    sbAnonInput: document.getElementById('sbAnonInput'),
    btnOpenQr: document.getElementById('btnOpenQr'),
    btnAuthOpenQr: document.getElementById('btnAuthOpenQr'),
    qrDialog: document.getElementById('qrDialog'),
    btnCloseQr: document.getElementById('btnCloseQr'),
    btnRefreshQr: document.getElementById('btnRefreshQr'),
    waQrBadge: document.getElementById('waQrBadge'),
    waQrImg: document.getElementById('waQrImg'),
    waQrPlaceholder: document.getElementById('waQrPlaceholder'),
  };

  let qrPollTimer = null;

  function announce(msg, tone = 'ok') {
    el.statusAnnouncer.textContent = msg;
    el.statusAnnouncer.dataset.tone = tone;
    el.statusAnnouncer.hidden = false;
  }

  function clearEl(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function loadStoredConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage read error
    }
    return DEFAULT_SUPABASE_CFG;
  }

  function initSupabaseClient() {
    const cfg = loadStoredConfig();
    if (!cfg?.url || !cfg?.anonKey || !window.supabase) {
      state.sb = null;
      return false;
    }
    state.sb = window.supabase.createClient(cfg.url, cfg.anonKey);
    el.sbUrlInput.value = cfg.url;
    el.sbAnonInput.value = cfg.anonKey;
    return true;
  }

  function setupTabs() {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

    function activate(tab) {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((p) => {
        p.hidden = p.id !== tab.getAttribute('aria-controls');
      });
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          const next = tabs[(idx + 1) % tabs.length];
          next.focus();
          activate(next);
        } else if (e.key === 'ArrowLeft') {
          const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
          prev.focus();
          activate(prev);
        }
      });
    });
  }

  function renderKpis() {
    const noWeb = state.leads.filter((l) => l.website_status !== 'web_ok');
    el.kpiTotal.textContent = String(noWeb.length);
    el.kpiMobiles.textContent = String(noWeb.filter((l) => l.preferred_channel === 'whatsapp').length);
    el.kpiPending.textContent = String(noWeb.filter((l) => l.approval_status === 'pending_founder').length);
    el.kpiExcluded.textContent = String(state.excluded.length);
  }

  function getFilteredLeads() {
    const q = el.searchInput.value.trim().toLowerCase();
    const niche = el.nicheFilter.value;
    const chan = el.channelFilter.value;
    return state.leads.filter((l) => {
      if (niche !== 'all' && l.niche !== niche) return false;
      if (chan !== 'all' && l.preferred_channel !== chan) return false;
      if (q) {
        const hay = `${l.business_name} ${l.zone} ${l.niche} ${l.phone_normalized || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderLeadsTable() {
    clearEl(el.leadsTableBody);
    const list = getFilteredLeads();
    if (list.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 8;
      td.textContent = 'No hay leads que coincidan con el filtro.';
      tr.appendChild(td);
      el.leadsTableBody.appendChild(tr);
      return;
    }

    for (const lead of list) {
      const tr = document.createElement('tr');

      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = lead.business_name;

      const tdNiche = document.createElement('td');
      tdNiche.textContent = lead.niche;

      const tdZone = document.createElement('td');
      tdZone.textContent = lead.zone;

      const tdPhone = document.createElement('td');
      if (lead.preferred_channel === 'whatsapp' && lead.phone_normalized) {
        const a = document.createElement('a');
        a.href = `https://wa.me/${lead.phone_normalized.replace(/\D/g, '')}`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = lead.phone_normalized;
        tdPhone.appendChild(a);
      } else {
        tdPhone.textContent = lead.phone_normalized || '—';
      }

      const tdWeb = document.createElement('td');
      tdWeb.textContent = lead.website_status === 'sin_web' ? 'Sin web' : 'Solo red social';

      const tdRev = document.createElement('td');
      tdRev.className = 'num-cell';
      tdRev.textContent = String(lead.reviews_count ?? 0);

      const tdStatus = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = 'status-tag';
      if (lead.bot_paused) {
        badge.classList.add('status-tag--paused');
        badge.textContent = 'Pausado';
      } else if (lead.approval_status === 'pending_founder') {
        badge.classList.add('status-tag--pending');
        badge.textContent = `Aprobar $${lead.proposed_price_usd || '?'}`;
      } else if (lead.approval_status === 'approved') {
        badge.classList.add('status-tag--approved');
        badge.textContent = `Aprobado $${lead.approved_price_usd}`;
      } else {
        badge.textContent = lead.status || 'queued';
      }
      tdStatus.appendChild(badge);

      const tdAct = document.createElement('td');
      const wrap = document.createElement('div');
      wrap.className = 'row-actions';

      const btnChat = document.createElement('button');
      btnChat.type = 'button';
      btnChat.className = 'btn btn--sm btn--ghost';
      btnChat.textContent = 'Chat';
      btnChat.addEventListener('click', () => {
        state.activeLeadId = lead.id || lead.place_id;
        renderChatPane();
        document.getElementById('tab-chat').click();
      });

      const btnExcl = document.createElement('button');
      btnExcl.type = 'button';
      btnExcl.className = 'btn btn--sm btn--danger';
      btnExcl.textContent = 'Excluir';
      btnExcl.addEventListener('click', () => excludePhone(lead.phone_normalized, lead.business_name));

      wrap.append(btnChat, btnExcl);
      tdAct.appendChild(wrap);
      tr.append(th, tdNiche, tdZone, tdPhone, tdWeb, tdRev, tdStatus, tdAct);
      el.leadsTableBody.appendChild(tr);
    }
  }

  function getActiveLead() {
    return state.leads.find((l) => (l.id || l.place_id) === state.activeLeadId) || state.leads[0] || null;
  }

  function renderChatPane() {
    clearEl(el.chatLeadList);
    const active = getActiveLead();
    if (active) state.activeLeadId = active.id || active.place_id;

    for (const lead of state.leads.filter((l) => l.preferred_channel === 'whatsapp')) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lead-list__btn';
      const id = lead.id || lead.place_id;
      if (id === state.activeLeadId) btn.setAttribute('aria-current', 'true');

      const t = document.createElement('span');
      t.className = 'lead-list__title';
      t.textContent = lead.business_name;

      const s = document.createElement('span');
      s.className = 'lead-list__sub';
      s.textContent = `${lead.phone_normalized} · ${lead.zone}`;

      btn.append(t, s);
      btn.addEventListener('click', () => {
        state.activeLeadId = id;
        renderChatPane();
      });
      li.appendChild(btn);
      el.chatLeadList.appendChild(li);
    }

    if (!active) {
      el.activeLeadName.textContent = 'Sin leads cargados';
      el.activeLeadMeta.textContent = 'Importa leads en Supabase o usa vista previa.';
      el.btnToggleBot.disabled = true;
      el.approvalBar.hidden = true;
      clearEl(el.messageThread);
      return;
    }

    el.activeLeadName.textContent = active.business_name;
    el.activeLeadMeta.textContent = `${active.niche} · ${active.zone} · ${active.reviews_count ?? 0} reseñas · ${active.phone_normalized || 'fijo'}`;
    el.btnToggleBot.disabled = false;
    el.btnToggleBot.textContent = active.bot_paused ? 'Reanudar bot' : 'Pausar bot';

    if (active.approval_status === 'pending_founder') {
      el.approvalBar.hidden = false;
      el.approvalRationale.textContent =
        active.price_rationale ||
        `Propuesta sugerida según trayectoria (${active.reviews_count ?? 0} reseñas en ${active.zone}).`;
      el.approvedUsdInput.value = String(active.proposed_price_usd || 500);
    } else {
      el.approvalBar.hidden = true;
    }

    clearEl(el.messageThread);
    const msgs = state.messages.filter(
      (m) => m.lead_id === active.id || m.phone_normalized === active.phone_normalized
    );

    if (msgs.length === 0) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'Sin mensajes registrados todavía para este lead.';
      el.messageThread.appendChild(p);
      return;
    }

    for (const m of msgs) {
      const div = document.createElement('div');
      div.className = 'msg';
      if (m.direction === 'inbound') div.classList.add('msg--inbound');
      else if (m.direction === 'outbound') div.classList.add('msg--outbound');
      else div.classList.add('msg--founder');

      const meta = document.createElement('span');
      meta.className = 'msg__meta';
      meta.textContent = `${m.direction} · ${m.created_at ? new Date(m.created_at).toLocaleString('es-VE') : 'local'}`;

      const body = document.createElement('div');
      body.textContent = m.body;

      div.append(meta, body);
      el.messageThread.appendChild(div);
    }
  }

  function renderExclusions() {
    clearEl(el.excludedList);
    if (state.excluded.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Lista blanca activa: solo se responde a tus leads de Maps. Tus chats personales quedan ignorados.';
      el.excludedList.appendChild(li);
      return;
    }

    for (const item of state.excluded) {
      const li = document.createElement('li');
      const info = document.createElement('span');
      info.textContent = `${item.phone_normalized} — ${item.label || 'Privado'}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--sm btn--ghost';
      btn.textContent = 'Quitar';
      btn.addEventListener('click', () => removeExclusion(item.phone_normalized));

      li.append(info, btn);
      el.excludedList.appendChild(li);
    }
  }

  function renderSettingsForm() {
    el.founderPhoneInput.value = state.settings.founder_phone || '+584242220172';
    el.startHourInput.value = String(state.settings.operating_start_hour ?? 9);
    el.endHourInput.value = String(state.settings.operating_end_hour ?? 20);
    el.minTypingInput.value = String(state.settings.min_typing_ms ?? 2200);
    el.maxTypingInput.value = String(state.settings.max_typing_ms ?? 7000);
    el.systemPromptInput.value = state.settings.system_prompt || '';
    el.teleprompterInput.value = state.settings.teleprompter_notes || '';
  }

  function renderAll() {
    renderKpis();
    renderLeadsTable();
    renderChatPane();
    renderExclusions();
    renderSettingsForm();
  }

  async function loadLiveData() {
    if (!state.sb) return;
    const [leadsRes, exclRes, msgRes, setRes] = await Promise.all([
      state.sb.from('leads').select('*').order('score', { ascending: false }).limit(200),
      state.sb.from('excluded_numbers').select('*').order('created_at', { ascending: false }),
      state.sb.from('whatsapp_messages').select('*').order('created_at', { ascending: true }).limit(300),
      state.sb.from('admin_settings').select('*').eq('id', 'default').maybeSingle(),
    ]);

    if (leadsRes.error) {
      announce(`Error leyendo Supabase: ${leadsRes.error.message}`, 'error');
      return;
    }

    state.leads = leadsRes.data || [];
    state.excluded = exclRes.data || [];
    state.messages = msgRes.data || [];
    if (setRes.data) state.settings = setRes.data;
    renderAll();
  }

  async function excludePhone(phone, label) {
    if (!phone || !state.sb || !state.session) return;
    const { error } = await state.sb
      .from('excluded_numbers')
      .upsert({ phone_normalized: phone, label: label || 'Silenciado desde admin' });
    if (error) {
      announce(`Error al silenciar: ${error.message}`, 'error');
      return;
    }
    await loadLiveData();
    announce(`Número ${phone} silenciado en Supabase.`);
  }

  async function removeExclusion(phone) {
    if (!state.sb || !state.session) return;
    const { error } = await state.sb.from('excluded_numbers').delete().eq('phone_normalized', phone);
    if (error) {
      announce(`Error al quitar bloqueo: ${error.message}`, 'error');
      return;
    }
    await loadLiveData();
    announce(`Número ${phone} reactivado.`);
  }

  async function checkSession() {
    if (!initSupabaseClient()) return;
    const { data } = await state.sb.auth.getSession();
    const session = data?.session || null;
    if (!session) {
      el.modeBadge.textContent = 'SOLO ADMIN · GOOGLE AUTH';
      return;
    }

    const email = String(session.user?.email || '').toLowerCase();
    if (!ADMIN_EMAILS.has(email)) {
      await state.sb.auth.signOut();
      announce('Acceso denegado: cuenta no autorizada.', 'error');
      return;
    }

    state.session = session;
    el.modeBadge.textContent = 'SESIÓN ADMIN ACTIVA';
    el.modeBadge.classList.add('badge--live');
    el.userEmailLabel.textContent = email;
    el.userEmailLabel.hidden = false;
    el.btnSignOut.hidden = false;
    el.authGate.hidden = true;
    el.adminApp.hidden = false;
    await loadLiveData();
  }

  async function pollWaQr() {
    if (!el.qrDialog.open) return;
    try {
      const res = await fetch('/api/wa/status?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const st = await res.json();
        if (st.connected) {
          el.waQrBadge.textContent = 'WhatsApp vinculado correctamente';
          el.waQrImg.hidden = true;
          el.waQrPlaceholder.hidden = false;
          el.waQrPlaceholder.textContent = 'Sesión guardada en .wa-auth/. Ya puedes cerrar esta ventana.';
          return;
        }
        if (st.status === 'waiting_qr' && st.qrReady) {
          el.waQrBadge.textContent = 'Escanea el código desde WhatsApp';
          el.waQrImg.src = '/admin/wa-qr.svg?t=' + encodeURIComponent(st.updatedAt || Date.now());
          el.waQrImg.hidden = false;
          el.waQrPlaceholder.hidden = true;
        } else if (st.status === 'error') {
          el.waQrBadge.textContent = 'Expirado o con error — pulsa Refrescar QR';
          el.waQrImg.hidden = true;
          el.waQrPlaceholder.hidden = false;
          el.waQrPlaceholder.textContent = st.error || 'Pulsa Generar / Refrescar QR';
        } else {
          el.waQrBadge.textContent = 'Generando código QR...';
        }
      }
    } catch {
      el.waQrBadge.textContent = 'Abre http://127.0.0.1:4173/admin/ en servidor local';
    }
    qrPollTimer = setTimeout(pollWaQr, 1500);
  }

  async function openQrModal(forceRestart = false) {
    if (!el.qrDialog.open) el.qrDialog.showModal();
    clearTimeout(qrPollTimer);
    el.waQrBadge.textContent = 'Iniciando sesión Baileys...';
    el.waQrImg.hidden = true;
    el.waQrPlaceholder.hidden = false;
    el.waQrPlaceholder.textContent = 'Generando código QR...';
    try {
      await fetch('/api/wa/start' + (forceRestart ? '?force=1' : ''), { method: 'POST' });
    } catch {
      // handled in pollWaQr
    }
    pollWaQr();
  }

  function wireEvents() {
    setupTabs();

    if (IS_LOCAL_HOST) {
      el.btnOpenQr.hidden = false;
      el.btnAuthOpenQr.hidden = false;
    }

    el.btnOpenQr.addEventListener('click', () => openQrModal(false));
    el.btnAuthOpenQr.addEventListener('click', () => openQrModal(false));
    el.btnRefreshQr.addEventListener('click', () => openQrModal(true));
    el.btnCloseQr.addEventListener('click', () => {
      clearTimeout(qrPollTimer);
      el.qrDialog.close();
    });
    el.qrDialog.addEventListener('close', () => clearTimeout(qrPollTimer));

    el.btnOpenConfig.addEventListener('click', () => el.configDialog.showModal());
    el.btnCloseConfig.addEventListener('click', () => el.configDialog.close());
    el.btnClearConfig.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      el.sbUrlInput.value = '';
      el.sbAnonInput.value = '';
      el.configDialog.close();
      announce('Configuración local restablecida.');
    });

    el.supabaseConfigForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!el.supabaseConfigForm.reportValidity()) return;
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          url: el.sbUrlInput.value.trim(),
          anonKey: el.sbAnonInput.value.trim(),
        })
      );
      el.configDialog.close();
      initSupabaseClient();
      announce('Conexión Supabase guardada.');
      checkSession();
    });

    el.btnGoogleSignIn.addEventListener('click', async () => {
      if (!state.sb && !initSupabaseClient()) {
        el.configDialog.showModal();
        announce('Configura primero SUPABASE_URL y ANON KEY.', 'error');
        return;
      }
      const { error } = await state.sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + '/admin/' },
      });
      if (error) announce(`Error Google Auth: ${error.message}`, 'error');
    });

    el.btnSignOut.addEventListener('click', async () => {
      if (state.sb && state.session) await state.sb.auth.signOut();
      state.session = null;
      state.leads = [];
      state.excluded = [];
      state.messages = [];
      el.adminApp.hidden = true;
      el.authGate.hidden = false;
      el.btnSignOut.hidden = true;
      el.userEmailLabel.hidden = true;
      el.modeBadge.textContent = 'SOLO ADMIN · GOOGLE AUTH';
      el.modeBadge.classList.remove('badge--live');
    });

    el.filterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      renderLeadsTable();
    });

    el.btnToggleBot.addEventListener('click', async () => {
      const lead = getActiveLead();
      if (!lead || !state.sb || !state.session || !lead.id) return;
      const nextPaused = !lead.bot_paused;
      await state.sb.from('leads').update({ bot_paused: nextPaused }).eq('id', lead.id);
      await loadLiveData();
      announce(`${lead.business_name}: bot ${nextPaused ? 'pausado' : 'activo'}.`);
    });

    el.approvalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!el.approvalForm.reportValidity()) return;
      const lead = getActiveLead();
      const amount = Number(el.approvedUsdInput.value);
      if (!lead || !Number.isFinite(amount) || !state.sb || !state.session || !lead.id) return;
      await state.sb
        .from('leads')
        .update({ approval_status: 'approved', approved_price_usd: amount })
        .eq('id', lead.id);
      await loadLiveData();
      announce(`Presupuesto aprobado para ${lead.business_name}: $${amount} USD.`);
    });

    el.btnRejectQuote.addEventListener('click', async () => {
      const lead = getActiveLead();
      if (!lead || !state.sb || !state.session || !lead.id) return;
      await state.sb.from('leads').update({ approval_status: 'rejected' }).eq('id', lead.id);
      await loadLiveData();
      announce(`Propuesta rechazada para ${lead.business_name}.`);
    });

    el.manualReplyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const lead = getActiveLead();
      const body = el.manualReplyInput.value.trim();
      if (!lead || !body || !state.sb || !state.session || !lead.id) return;
      await state.sb.from('whatsapp_messages').insert({
        lead_id: lead.id,
        phone_normalized: lead.phone_normalized,
        direction: 'queued_outbound',
        body,
        provider: 'admin_queue',
      });
      await loadLiveData();
      el.manualReplyInput.value = '';
      announce('Mensaje encolado para envío por WhatsApp con efecto escribiendo.');
    });

    el.settingsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!el.settingsForm.reportValidity() || !state.sb || !state.session) return;
      const updated = {
        id: 'default',
        founder_phone: el.founderPhoneInput.value.trim(),
        operating_start_hour: Number(el.startHourInput.value),
        operating_end_hour: Number(el.endHourInput.value),
        min_typing_ms: Number(el.minTypingInput.value),
        max_typing_ms: Number(el.maxTypingInput.value),
        system_prompt: el.systemPromptInput.value.trim(),
        teleprompter_notes: el.teleprompterInput.value.trim(),
      };
      const { error } = await state.sb.from('admin_settings').upsert(updated);
      if (error) {
        announce(`Error guardando ajustes: ${error.message}`, 'error');
        return;
      }
      state.settings = updated;
      announce('Teleprompter y políticas de humanización guardadas.');
    });

    el.excludeForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!el.excludeForm.reportValidity()) return;
      await excludePhone(el.excludePhoneInput.value.trim(), el.excludeLabelInput.value.trim());
      el.excludePhoneInput.value = '';
      el.excludeLabelInput.value = '';
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    wireEvents();
    checkSession();
  });
})();
