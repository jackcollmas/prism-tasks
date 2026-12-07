// ==========================================
// CLOUD SYNC (Upstash Redis via /api/sync)
// ==========================================
(() => {
    const PIN_KEY = 'prism_sync_pin';
    const syncBtn = document.getElementById('cloudSyncBtn');
    if (!syncBtn) return;

    function getPin() {
        let pin = localStorage.getItem(PIN_KEY);
        if (!pin) {
            pin = prompt('Enter your Sync PIN (set in Vercel SYNC_PIN):');
            if (pin) localStorage.setItem(PIN_KEY, pin.trim());
        }
        return pin;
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

    syncBtn.addEventListener('click', async () => {
        const action = prompt('Cloud Sync:\nType "push" to upload this device\nType "pull" to download from cloud', 'push');
        if (!action) return;
        const mode = action.trim().toLowerCase();
        if (mode !== 'push' && mode !== 'pull') return;

        const pin = getPin();
        if (!pin) return;

        syncBtn.disabled = true;
        try {
            if (mode === 'push') {
                const res = await fetch('/api/sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-sync-pin': pin },
                    body: JSON.stringify({ data: collectPrismData() })
                });
                const json = await res.json();
                if (!res.ok) {
                    if (res.status === 401) localStorage.removeItem(PIN_KEY);
                    throw new Error(json.error || 'Push failed');
                }
                alert('Pushed to cloud! Open your phone/iPad and tap Cloud Sync -> pull.');
            } else {
                const res = await fetch('/api/sync', {
                    method: 'GET',
                    headers: { 'x-sync-pin': pin }
                });
                const json = await res.json();
                if (!res.ok) {
                    if (res.status === 401) localStorage.removeItem(PIN_KEY);
                    throw new Error(json.error || 'Pull failed');
                }
                if (!json.data) {
                    alert('No cloud backup found yet. Push from your laptop first.');
                    return;
                }
                restorePrismData(json.data);
                location.reload();
            }
        } catch (err) {
            alert(`Sync error: ${err.message}`);
        } finally {
            syncBtn.disabled = false;
        }
    });
})();
