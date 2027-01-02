// ==========================================
// CLOUD SYNC (Upstash Redis via /api/sync)
// ==========================================
const PIN_KEY = 'prism_sync_pin';
(() => {
    const syncBtn = document.getElementById('cloudSyncBtn');
    console.log('[sync] init, cloudSyncBtn =', syncBtn);
    if (!syncBtn) return;

    function ensureModal() {
        let modal = document.getElementById('cloudSyncModal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'cloudSyncModal';
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 420px; text-align: left;">
                <h3 style="margin-top:0;"><i class="fa-solid fa-cloud" style="color: var(--theme-blue);"></i> Cloud Sync</h3>
                <p style="color: var(--text-muted); font-size: 0.82rem; margin-bottom: 14px;">
                    Auto-syncs all accounts, tasks, projects, notes, and your schedule across devices.
                </p>
                <div style="margin-bottom: 14px;">
                    <label style="display:block; font-size:0.75rem; color:var(--text-muted); margin-bottom:6px;">SYNC PIN</label>
                    <input type="password" id="syncPinInput" placeholder="Enter your SYNC_PIN"
                        style="width:100%; background:#2a2a2a; color:var(--text-main); border:1px solid var(--border-color); border-radius:8px; padding:10px; font-family:'Space Mono',monospace; outline:none; box-sizing:border-box;">
                </div>
                <div id="syncStatusMsg" style="font-size:0.8rem; margin-bottom:14px; display:none;"></div>
                <div class="modal-actions" style="justify-content: space-between; gap: 8px;">
                    <button id="syncSaveBtn" class="modal-btn" style="flex:1; background: var(--theme-blue); color: #fff; font-weight:700;">
                        <i class="fa-solid fa-cloud-arrow-up"></i> Push
                    </button>
                    <button id="syncPullBtn" class="modal-btn" style="flex:1; background: #22c55e; color: #000; font-weight:700;">
                        <i class="fa-solid fa-cloud-arrow-down"></i> Pull
                    </button>
                    <button id="syncCloseBtn" class="modal-btn cancel">Close</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
                modal.style.display = 'none';
                modal.style.opacity = '0';
                modal.style.pointerEvents = 'none';
            }
        });
        document.getElementById('syncCloseBtn').addEventListener('click', () => {
            modal.classList.remove('active');
            modal.style.display = 'none';
            modal.style.opacity = '0';
            modal.style.pointerEvents = 'none';
        });
        document.getElementById('syncSaveBtn').addEventListener('click', async () => {
            const btn = document.getElementById('syncSaveBtn');
            const pin = (document.getElementById('syncPinInput')?.value || '').trim();
            if (!pin) {
                setStatus('Please enter your Sync PIN.', '#ef4444');
                return;
            }
            localStorage.setItem(PIN_KEY, pin);
            btn.disabled = true;
            setStatus('Pushing to cloud...', '#d8b4fe');
            setCloudBadge('syncing');
            try {
                await autoPush();
                localStorage.removeItem('prism_sync_dirty');
                setCloudBadge('synced');
                setStatus('Pushed to cloud!', '#22c55e');
            } catch (err) {
                setCloudBadge('error');
                setStatus(`Error: ${err.message}`, '#ef4444');
            } finally {
                btn.disabled = false;
            }
        });
        document.getElementById('syncPullBtn').addEventListener('click', async () => {
            const btn = document.getElementById('syncPullBtn');
            const pin = (document.getElementById('syncPinInput')?.value || '').trim();
            if (!pin) {
                setStatus('Please enter your Sync PIN.', '#ef4444');
                return;
            }
            localStorage.setItem(PIN_KEY, pin);
            btn.disabled = true;
            setStatus('Pulling from cloud...', '#d8b4fe');
            try {
                const res = await fetch('/api/sync', { method: 'GET', headers: { 'x-sync-pin': pin } });
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Pull failed');
                if (!json.data) {
                    setStatus('No cloud backup found.', '#f59e0b');
                    return;
                }
                isRestoring = true;
                restorePrismData(json.data);
                setStatus('Pulled! Reloading...', '#22c55e');
                setTimeout(() => location.reload(), 400);
            } catch (err) {
                setStatus(`Error: ${err.message}`, '#ef4444');
            } finally {
                btn.disabled = false;
            }
        });
        return modal;
    }

    function setStatus(msg, color = 'var(--text-muted)') {
        const el = document.getElementById('syncStatusMsg');
        if (!el) return;
        el.textContent = msg;
        el.style.color = color;
        el.style.display = 'block';
    }

    function collectPrismData() {
        const snapshot = {};
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('prism_') && k !== PIN_KEY) {
                snapshot[k] = localStorage.getItem(k);
            }
        }
        return snapshot;
    }

    function restorePrismData(snapshot) {
        if (!snapshot || typeof snapshot !== 'object') return;
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('prism_') && k !== PIN_KEY) {
                keysToRemove.push(k);
            }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
        Object.entries(snapshot).forEach(([k, v]) => {
            if (typeof v === 'string') localStorage.setItem(k, v);
        });
    }

    async function runSync(mode) {
        const pinInput = document.getElementById('syncPinInput');
        const pin = (pinInput?.value || '').trim();
        if (!pin) {
            setStatus('Please enter your Sync PIN.', '#ef4444');
            return;
        }
        localStorage.setItem(PIN_KEY, pin);

        const pushBtn = document.getElementById('syncPushBtn');
        const pullBtn = document.getElementById('syncPullBtn');
        pushBtn.disabled = true;
        pullBtn.disabled = true;
        setStatus(mode === 'push' ? 'Pushing to cloud...' : 'Pulling from cloud...', '#d8b4fe');

        try {
            if (mode === 'push') {
                const payload = collectPrismData();
                console.log('[sync] pushing keys:', Object.keys(payload).length, Object.keys(payload));
                const res = await fetch('/api/sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-sync-pin': pin },
                    body: JSON.stringify({ data: payload })
                });
                const json = await res.json();
                console.log('[sync] push response:', res.status, json);
                if (!res.ok) throw new Error(json.error || 'Push failed');
                setStatus(`Pushed ${Object.keys(payload).length} keys to cloud!`, '#22c55e');
            } else {
                const res = await fetch('/api/sync', {
                    method: 'GET',
                    headers: { 'x-sync-pin': pin }
                });
                const json = await res.json();
                console.log('[sync] pull response:', res.status, 'keys:', json.data ? Object.keys(json.data).length : 0);
                if (!res.ok) throw new Error(json.error || 'Pull failed');
                if (!json.data) {
                    setStatus('No cloud backup found yet. Push from your laptop first.', '#f59e0b');
                    return;
                }
                restorePrismData(json.data);
                setStatus('Pulled! Reloading...', '#22c55e');
                setTimeout(() => location.reload(), 500);
            }
        } catch (err) {
            setStatus(`Error: ${err.message}`, '#ef4444');
        } finally {
            pushBtn.disabled = false;
            pullBtn.disabled = false;
        }
    }

    syncBtn.addEventListener('click', () => {
        console.log('[sync] cloudSyncBtn clicked');
        const modal = ensureModal();
        const pinInput = document.getElementById('syncPinInput');
        if (pinInput) pinInput.value = localStorage.getItem(PIN_KEY) || '';
        const status = document.getElementById('syncStatusMsg');
        if (status) status.style.display = 'none';
        modal.classList.add('active');
        modal.style.display = 'flex';
        modal.style.opacity = '1';
        modal.style.pointerEvents = 'auto';
        modal.style.zIndex = '9999';
        console.log('[sync] modal opened, display =', modal.style.display);
    });


    // ==========================================
    // AUTO-SYNC (Auto-Pull on load + Auto-Push on change)
    // ==========================================
    let autoPushTimer = null;
    let isRestoring = false;

    function getLocalHash() {
        const data = collectPrismData();
        const sorted = Object.keys(data).sort().map(k => `${k}:${data[k]}`).join('|');
        return sorted;
    }

    function setCloudBadge(state) {
        if (!syncBtn) return;
        syncBtn.style.position = 'relative';
        let dot = syncBtn.querySelector('.sync-dot');
        if (!dot) {
            dot = document.createElement('span');
            dot.className = 'sync-dot';
            dot.style.cssText = 'position:absolute;top:2px;right:2px;width:7px;height:7px;border-radius:50%;pointer-events:none;';
            syncBtn.appendChild(dot);
        }
        if (state === 'syncing') {
            dot.style.background = '#f59e0b';
            syncBtn.title = 'Cloud Sync: Pushing...';
        } else if (state === 'synced') {
            dot.style.background = '#22c55e';
            syncBtn.title = 'Cloud Sync: All changes pushed ✓';
        } else if (state === 'unsaved') {
            dot.style.background = '#ef4444';
            syncBtn.title = 'Cloud Sync: Unsaved local changes';
        } else if (state === 'error') {
            dot.style.background = '#b047ff';
            syncBtn.title = 'Cloud Sync: Push failed';
        }
    }

    async function autoPush() {
        const pin = localStorage.getItem(PIN_KEY);
        if (!pin || isRestoring) return;
        setCloudBadge('syncing');
        try {
            const payload = collectPrismData();
            const res = await fetch('/api/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-sync-pin': pin },
                body: JSON.stringify({ data: payload })
            });
            if (res.ok) {
                console.log('[sync] auto-pushed', Object.keys(payload).length, 'keys');
                setCloudBadge('synced');
            } else {
                setCloudBadge('error');
            }
        } catch (err) {
            console.warn('[sync] auto-push failed:', err.message);
            setCloudBadge('error');
        }
    }

    function scheduleAutoPush() {
        if (isRestoring || !localStorage.getItem(PIN_KEY)) return;
        setCloudBadge('syncing');
        clearTimeout(autoPushTimer);
        autoPushTimer = setTimeout(autoPush, 2000);
    }

    const origSetItem = localStorage.setItem.bind(localStorage);
    const origRemoveItem = localStorage.removeItem.bind(localStorage);

    localStorage.setItem = function (key, value) {
        origSetItem(key, value);
        if (key && key.startsWith('prism_') && key !== PIN_KEY && key !== 'prism_sync_dirty') {
            origSetItem('prism_sync_dirty', '1');
            setCloudBadge('unsaved');
        }
    };

    localStorage.removeItem = function (key) {
        origRemoveItem(key);
        if (key && key.startsWith('prism_') && key !== PIN_KEY && key !== 'prism_sync_dirty') {
            origSetItem('prism_sync_dirty', '1');
            setCloudBadge('unsaved');
        }
    };

    async function autoPullOnLoad() {
        if (sessionStorage.getItem('prism_just_pulled')) {
            sessionStorage.removeItem('prism_just_pulled');
            return;
        }
        const pin = localStorage.getItem(PIN_KEY);
        if (!pin) return;
        try {
            const res = await fetch('/api/sync', {
                method: 'GET',
                headers: { 'x-sync-pin': pin }
            });
            if (!res.ok) return;
            const json = await res.json();
            if (!json.data) return;

            const cloudSorted = Object.keys(json.data).sort().map(k => `${k}:${json.data[k]}`).join('|');
            if (cloudSorted && cloudSorted !== getLocalHash()) {
                console.log('[sync] cloud data differs, auto-pulling & reloading...');
                isRestoring = true;
                restorePrismData(json.data);
                sessionStorage.setItem('prism_just_pulled', '1');
                location.reload();
            } else {
                setCloudBadge('synced');
            }
        } catch (err) {
            console.warn('[sync] auto-pull failed:', err.message);
        }
    }

    setCloudBadge(localStorage.getItem('prism_sync_dirty') ? 'unsaved' : 'synced');
})();
