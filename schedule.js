// ==========================================
// SCHEDULE TAB: 4 BLOCKS + HOURLY LOGS + PRISM AI
// ==========================================
(() => {
    const MODE_KEY = 'prism_schedule_mode';
    const DATA_KEY = 'prism_schedule_blocks_v2';
    const DATE_KEY = 'prism_schedule_date';
    const AI_CACHE_KEY = 'prism_schedule_ai_cache';
    const CHAT_KEY = 'prism_schedule_chat';
    const CHAT_OPEN_KEY = 'prism_schedule_chat_open';
    const DEBTS_KEY = 'prism_time_debts';
    const BLOCK_ACCOUNTS_KEY = 'prism_block_accounts';

    let activeAbortController = null;
    let isAiLoading = false;
    let expandedBlock = null;
    let showBorrowForm = false;

    const BLOCK_META = [
        { id: 0, short: 'B1', name: 'Early Morning · Learn', time: '3:00 AM – 7:00 AM', color: '#b047ff' },
        { id: 1, short: 'B2', name: 'Morning Block · Code', time: '7:00 AM – 1:00 PM', color: '#e8ff47' },
        { id: 2, short: 'B3', name: 'Afternoon Block · Updates', time: '1:00 PM – 7:00 PM', color: '#ff6b35' },
        { id: 3, short: 'B4', name: 'Night Block · Edit Videos', time: '7:00 PM – 12:00 AM', color: '#47c4ff' }
    ];

    const PRESETS = {
        home: {
            0: [
                { id: 'h0_0', time: '4:00 AM–4:30 AM', type: 'life', text: 'Pray', done: false },
                { id: 'h0_0b', time: '4:30 AM–5:30 AM', type: 'life', text: 'Read', done: false },
                { id: 'h0_1', time: '5:30 AM–7:00 AM', type: 'life', text: 'Astral Projection / Wake', done: false }
            ],
            1: [
                { id: 'h1_1', time: '7:00 AM–10:00 AM', type: 'ai', text: 'BLANK', done: false },
                { id: 'h1_2', time: '10:00 AM–10:30 AM', type: 'life', text: 'Break + Bath', done: false },
                { id: 'h1_3', time: '10:30 AM–12:00 PM', type: 'ai', text: 'BLANK', done: false }
            ],
            2: [
                { id: 'h2_1', time: '12:00 PM–2:00 PM', type: 'life', text: 'Lunch + Movies/Games', done: false },
                { id: 'h2_2', time: '2:00 PM–3:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'h2_3', time: '3:00 PM–4:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'h2_4', time: '4:00 PM–5:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'h2_5', time: '5:00 PM–6:00 PM', type: 'ai', text: 'BLANK', done: false }
            ],
            3: [
                { id: 'h3_1', time: '6:00 PM–8:00 PM', type: 'life', text: 'Dinner + Life', done: false },
                { id: 'h3_2', time: '8:00 PM–9:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'h3_3', time: '9:00 PM–11:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'h3_4', time: '11:00 PM–12:30 AM', type: 'life', text: 'Movies/Games', done: false }
            ]
        },
        work: {
            0: [
                { id: 'w0_0', time: '4:00 AM–4:30 AM', type: 'life', text: 'Pray', done: false },
                { id: 'w0_0b', time: '4:30 AM–5:30 AM', type: 'life', text: 'Read', done: false },
                { id: 'w0_1', time: '5:30 AM–7:00 AM', type: 'life', text: 'Astral Projection / Wake', done: false }
            ],
            1: [
                { id: 'w1_1', time: '7:00 AM–8:30 AM', type: 'ai', text: 'BLANK', done: false },
                { id: 'w1_2', time: '8:30 AM–11:00 AM', type: 'life', text: 'Prepare, Cook, Bath & Commute to Work', done: false },
                { id: 'w1_3', time: '11:00 AM–1:00 PM', type: 'ai', text: 'BLANK', done: false }
            ],
            2: [
                { id: 'w2_1', time: '1:00 PM–2:20 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'w2_1b', time: '2:20 PM–2:40 PM', type: 'life', text: 'Micro Break', done: false },
                { id: 'w2_2', time: '2:40 PM–4:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'w2_2b', time: '4:00 PM–4:20 PM', type: 'life', text: 'Micro Break', done: false },
                { id: 'w2_3', time: '4:20 PM–5:30 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'w2_4', time: '5:30 PM–6:30 PM', type: 'life', text: 'Commute Home', done: false },
                { id: 'w2_5', time: '6:30 PM–8:30 PM', type: 'life', text: 'Dinner + Chill', done: false }
            ],
            3: [
                { id: 'w3_1', time: '8:30 PM–10:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'w3_2', time: '10:00 PM–11:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'w3_3', time: '11:00 PM–12:30 AM', type: 'life', text: 'Movies/Games', done: false }
            ]
        },
        church: {
            0: [
                { id: 'c0_0', time: '4:00 AM–4:30 AM', type: 'life', text: 'Pray', done: false },
                { id: 'c0_0b', time: '4:30 AM–5:30 AM', type: 'life', text: 'Read', done: false },
                { id: 'c0_1', time: '5:30 AM–7:00 AM', type: 'life', text: 'Astral Projection / Wake', done: false }
            ],
            1: [
                { id: 'c1_1', time: '7:00 AM–8:00 AM', type: 'ai', text: 'BLANK', done: false },
                { id: 'c1_2', time: '8:00 AM–1:00 PM', type: 'life', text: 'Church + Commute Home', done: false }
            ],
            2: [
                { id: 'c2_1', time: '1:00 PM–2:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'c2_2', time: '2:00 PM–4:00 PM', type: 'life', text: 'Eat + Chill / Nap', done: false },
                { id: 'c2_3', time: '4:00 PM–5:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'c2_4', time: '5:00 PM–6:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'c2_5', time: '6:00 PM–7:00 PM', type: 'ai', text: 'BLANK', done: false }
            ],
            3: [
                { id: 'c3_1', time: '7:00 PM–8:30 PM', type: 'life', text: 'Dinner + Life', done: false },
                { id: 'c3_2', time: '8:30 PM–11:00 PM', type: 'ai', text: 'BLANK', done: false },
                { id: 'c3_3', time: '11:00 PM–12:30 AM', type: 'life', text: 'Movies/Games', done: false }
            ]
        }
    };

    function ensureContainer() {
        let el = document.getElementById('scheduleView');
        if (!el) {
            el = document.createElement('div');
            el.id = 'scheduleView';
            el.style.display = 'none';
            document.getElementById('app')?.appendChild(el);
        }
        return el;
    }

    function getMode() {
        checkDailyReset();
        return localStorage.getItem(MODE_KEY) || getAutoModeForToday();
    }

    function setMode(mode) {
        localStorage.setItem(MODE_KEY, mode);
    }

    function getAutoModeForToday() {
        const day = new Date().getDay();
        if (day === 0) return 'church';
        if (day >= 2 && day <= 4) return 'work';
        return 'home';
    }

    function checkDailyReset() {
        const today = new Date().toISOString().slice(0, 10);
        const last = localStorage.getItem(DATE_KEY);
        if (last !== today) {
            localStorage.setItem(DATE_KEY, today);
            localStorage.setItem(MODE_KEY, getAutoModeForToday());
            localStorage.removeItem(DATA_KEY);
            localStorage.removeItem(AI_CACHE_KEY);
        }
    }

    function loadBlocks(mode) {
        checkDailyReset();
        try {
            const all = JSON.parse(localStorage.getItem(DATA_KEY)) || {};
            if (all[mode]) return all[mode];
        } catch {}
        return JSON.parse(JSON.stringify(PRESETS[mode] || PRESETS.home));
    }

    function saveBlocks(mode, blocks) {
        let all = {};
        try { all = JSON.parse(localStorage.getItem(DATA_KEY)) || {}; } catch {}
        all[mode] = blocks;
        localStorage.setItem(DATA_KEY, JSON.stringify(all));
    }

    function loadAiCache() {
        try { return JSON.parse(localStorage.getItem(AI_CACHE_KEY)) || { queues: {} }; }
        catch { return { queues: {} }; }
    }

    function saveAiCache(cache) {
        localStorage.setItem(AI_CACHE_KEY, JSON.stringify(cache));
    }

    function loadBlockAccounts() {
        try { return JSON.parse(localStorage.getItem(BLOCK_ACCOUNTS_KEY)) || {}; }
        catch { return {}; }
    }

    function saveBlockAccounts(map) {
        localStorage.setItem(BLOCK_ACCOUNTS_KEY, JSON.stringify(map));
    }

    function loadDebts() {
        try { return JSON.parse(localStorage.getItem(DEBTS_KEY)) || []; }
        catch { return []; }
    }

    function saveDebts(debts) {
        localStorage.setItem(DEBTS_KEY, JSON.stringify(debts));
    }

    function addTimeDebt(fromBlockId, toBlockId, minutes) {
        const mins = Number(minutes);
        if (!Number.isFinite(mins) || mins <= 0 || fromBlockId === toBlockId) return;
        const debts = loadDebts();
        const existing = debts.find(d => d.fromBlockId === fromBlockId && d.toBlockId === toBlockId);
        if (existing) {
            existing.minutes += mins;
        } else {
            debts.push({ id: 'debt_' + Date.now(), fromBlockId, toBlockId, minutes: mins });
        }
        saveDebts(debts);
    }

    function loadChat() {
        try { return JSON.parse(localStorage.getItem(CHAT_KEY)) || []; }
        catch { return []; }
    }

    function saveChat(messages) {
        localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-20)));
    }

    function getOpenTasksForProfile(profileId) {
        const list = profileId === activeProfileId
            ? todos
            : (JSON.parse(localStorage.getItem(getProfileKey(STORAGE_KEY, profileId))) || []);
        const pOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return list
            .filter(t => !t.completed && t.status !== 'completed' && t.status !== 'pending')
            .sort((a, b) => (pOrder[a.priority] ?? 2) - (pOrder[b.priority] ?? 2));
    }

    function getAiTaskForItem(item, aiCache, blockId) {
        const q = aiCache.queues?.[item.id];
        if (Array.isArray(q) && q.length > 0) {
            const resolved = [];
            for (const entry of q) {
                const open = getOpenTasksForProfile(entry.profileId);
                const found = open.find(t => String(t.id) === String(entry.taskId));
                if (found) {
                    const prof = profiles.find(p => p.id === entry.profileId);
                    resolved.push({ task: found, profileId: entry.profileId, profileName: prof?.name || '', reason: entry.reason || '' });
                }
            }
            if (resolved.length > 0) return { current: resolved[0] || null, upcoming: resolved[1] || null };
        }

        // Fallback: if AI didn't fill this slot, pull top tasks from accounts assigned to this block
        const assigned = profiles.filter(p => p.blockId === blockId);
        const fallback = [];
        assigned.forEach(p => {
            getOpenTasksForProfile(p.id).forEach(t => {
                fallback.push({ task: t, profileId: p.id, profileName: p.name, reason: 'Top priority in block account' });
            });
        });
        return { current: fallback[0] || null, upcoming: fallback[1] || null };
    }

    function completeTaskInProfile(profileId, taskId) {
        if (profileId === activeProfileId) {
            const idx = todos.findIndex(t => String(t.id) === String(taskId));
            if (idx !== -1) {
                todos[idx].completed = true;
                todos[idx].status = 'completed';
                todos[idx].completedAt = Date.now();
                saveTodos();
            }
        } else {
            const key = getProfileKey(STORAGE_KEY, profileId);
            const list = JSON.parse(localStorage.getItem(key)) || [];
            const idx = list.findIndex(t => String(t.id) === String(taskId));
            if (idx !== -1) {
                list[idx].completed = true;
                list[idx].status = 'completed';
                list[idx].completedAt = Date.now();
                localStorage.setItem(key, JSON.stringify(list));
            }
        }
    }

    function skipAiItem(itemId, taskId) {
        const aiCache = loadAiCache();
        const q = aiCache.queues?.[itemId];
        if (!Array.isArray(q) || q.length === 0) return;

        // If AI only gave 1 task, append remaining open tasks from that profile so Skip always works
        if (q.length === 1 && q[0].profileId) {
            const open = getOpenTasksForProfile(q[0].profileId);
            open.forEach(t => {
                if (String(t.id) !== String(q[0].taskId)) {
                    q.push({ profileId: q[0].profileId, taskId: t.id, reason: 'Next in account' });
                }
            });
        }
        if (q.length < 2) return;

        const idx = q.findIndex(x => String(x.taskId) === String(taskId));
        if (idx !== -1) {
            const [skipped] = q.splice(idx, 1);
            q.push(skipped);
            saveAiCache(aiCache);
            window.renderScheduleView();
        }
    }

    function getCurrentBlockIndex() {
        const h = new Date().getHours();
        if (h >= 3 && h < 7) return 0;
        if (h >= 7 && h < 13) return 1;
        if (h >= 13 && h < 19) return 2;
        return 3;
    }

    function parseTimeToMinutes(str) {
        const m = str.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
        if (!m) return null;
        let h = parseInt(m[1], 10);
        const min = parseInt(m[2], 10);
        const ampm = m[3].toUpperCase();
        if (ampm === 'AM' && h === 12) h = 0;
        if (ampm === 'PM' && h !== 12) h += 12;
        return h * 60 + min;
    }

    function getSlotTimeState(timeRange) {
        const parts = String(timeRange || '').split(/[–-]/);
        if (parts.length < 2) return 'future';
        const start = parseTimeToMinutes(parts[0]);
        let end = parseTimeToMinutes(parts[1]);
        if (start === null || end === null) return 'future';
        if (end <= start) end += 24 * 60; // crosses midnight (e.g. 11:00 PM–12:30 AM)

        const now = new Date();
        let nowMins = now.getHours() * 60 + now.getMinutes();
        if (nowMins < 3 * 60) nowMins += 24 * 60; // treat 12am-3am as end of day

        if (nowMins >= end) return 'past';
        if (nowMins >= start && nowMins < end) return 'current';
        return 'future';
    }

    function esc(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    async function sendChatMessage(text) {
        const msg = text.trim();
        if (!msg || isAiLoading) return;

        const mode = getMode();
        const blocks = loadBlocks(mode);
        const blankSlots = [];
        Object.keys(blocks).forEach(bId => {
            const matchedProfileIds = profiles.filter(p => p.blockId === Number(bId)).map(p => p.id);
            (blocks[bId] || []).forEach(item => {
                if (item.type === 'ai') {
                    blankSlots.push({
                        id: item.id,
                        blockId: Number(bId),
                        timeRange: item.time,
                        label: item.text,
                        profileIds: matchedProfileIds
                    });
                }
            });
        });

        const chat = loadChat();
        chat.push({ role: 'user', content: msg });
        saveChat(chat);
        isAiLoading = true;
        activeAbortController = new AbortController();
        window.renderScheduleView();

        const tasksByProfile = {};
        profiles.forEach(p => {
            tasksByProfile[p.id] = {
                name: p.name,
                tasks: getOpenTasksForProfile(p.id).slice(0, 25).map(t => ({
                    id: t.id, text: t.text, priority: t.priority, tag: t.tag
                }))
            };
        });

        try {
            const res = await fetch('/api/plan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: activeAbortController.signal,
                body: JSON.stringify({
                    currentTime: new Date().toLocaleString(),
                    currentBlockId: getCurrentBlockIndex(),
                    debts: loadDebts(),
                    contextNote: `Mode: ${mode.toUpperCase()}. ${msg}`,
                    messages: chat.slice(-10),
                    slots: blankSlots,
                    blocks,
                    currentQueues: loadAiCache().queues,
                    tasksByProfile
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'AI request failed');

            if (data.borrowTime && data.borrowTime.minutes) {
                addTimeDebt(Number(data.borrowTime.fromBlockId), Number(data.borrowTime.toBlockId), Number(data.borrowTime.minutes));
            }
            if (data.updatedBlocks && typeof data.updatedBlocks === 'object') {
                Object.keys(data.updatedBlocks).forEach(bId => {
                    if (Array.isArray(data.updatedBlocks[bId])) {
                        blocks[bId] = data.updatedBlocks[bId];
                    }
                });
                saveBlocks(mode, blocks);
            }
            if (data.queues && Object.keys(data.queues).length > 0) {
                const existing = loadAiCache();
                saveAiCache({ queues: { ...(existing.queues || {}), ...data.queues } });
            }
            chat.push({ role: 'assistant', content: data.reply || 'Updated your BLANK slots!' });
            saveChat(chat);
        } catch (err) {
            chat.push({ role: 'assistant', content: err.name === 'AbortError' ? 'Cancelled.' : `Error: ${err.message}` });
            saveChat(chat);
        } finally {
            isAiLoading = false;
            activeAbortController = null;
            window.renderScheduleView();
        }
    }

    window.renderScheduleView = function renderScheduleView() {
        const container = ensureContainer();
        const mode = getMode();
        const blocks = loadBlocks(mode);
        const aiCache = loadAiCache();
        const chat = loadChat();
        const isChatOpen = localStorage.getItem(CHAT_OPEN_KEY) === 'true';
        const currentIdx = getCurrentBlockIndex();
        if (expandedBlock === null) expandedBlock = currentIdx;

        let totalItems = 0;
        let pastItems = 0;
        const allSlotStates = [];
        BLOCK_META.forEach(b => {
            const items = blocks[b.id] || [];
            items.forEach(item => {
                const st = getSlotTimeState(item.time);
                allSlotStates.push(st);
                totalItems++;
                if (st === 'past') pastItems++;
            });
        });
        const pct = totalItems ? Math.round((pastItems / totalItems) * 100) : 0;
        const squaresHtml = allSlotStates.map((st, idx) => {
            const hue = Math.round((idx / Math.max(1, totalItems - 1)) * 280 + 260) % 360;
            const style = st === 'past'
                ? `background: hsl(${hue}, 85%, 62%); border-color: hsl(${hue}, 85%, 62%);`
                : st === 'current'
                ? `border-color: hsl(${hue}, 85%, 62%); box-shadow: 0 0 6px hsla(${hue}, 85%, 62%, 0.5);`
                : '';
            return `<div class="sched-seg-square ${st}" style="${style}"></div>`;
        }).join('');

        const chatHtml = (chat.length > 0
            ? chat.map((m, idx) => {
                const isErr = m.role === 'assistant' && String(m.content || '').startsWith('Error:');
                const retryBtn = isErr ? ` <button class="sched-retry-btn" data-retry-idx="${idx}">Retry</button>` : '';
                return `<div class="sched-msg ${m.role === 'user' ? 'user' : 'ai'}" ${m.role === 'user' ? 'title="Click to edit & resend"' : ''}>${esc(m.content)}${retryBtn}</div>`;
            }).join('')
            : `<div class="sched-msg ai">Hey, I'm <strong>Prism</strong>. Tell me your vibe or ask me to fill your <code>BLANK</code> slots!</div>`)
            + (isAiLoading ? `<div class="sched-msg ai sched-loading-msg"><i class="fa-solid fa-spinner fa-spin"></i> Prism is thinking...</div>` : '');

        const debts = loadDebts();
        const blocksHtml = BLOCK_META.map(b => {
            const items = blocks[b.id] || [];
            const bPast = items.filter(i => getSlotTimeState(i.time) === 'past').length;
            const status = b.id < currentIdx ? 'PAST' : (b.id === currentIdx ? 'CURRENT' : 'UPCOMING');
            const isOpen = expandedBlock === b.id;
            const blockDebts = debts.filter(d => d.toBlockId === b.id);
            const debtsHtml = blockDebts.map(d => {
                const fromName = BLOCK_META.find(m => m.id === d.fromBlockId)?.name?.split('·')[1]?.trim() || `B${d.fromBlockId + 1}`;
                return `
                    <div class="sched-debt-bar">
                        <span>⏱ Repay <strong>${d.minutes}m</strong> → ${esc(fromName)}</span>
                        <div style="display:flex;gap:6px;">
                            <button class="sched-btn-done" data-debt-clear="${d.id}">Paid</button>
                            <button class="sched-btn-skip" data-debt-clear="${d.id}">Cancel</button>
                        </div>
                    </div>
                `;
            }).join('');

            const itemsHtml = items.map(item => {
                const slotState = getSlotTimeState(item.time);
                if (item.type === 'life') {
                    return `
                        <div class="sched-hour-ai-box state-${slotState}">
                            <div class="sched-hour-row">
                                <span class="sched-life-dot"></span>
                                <span class="sched-hour-time">${esc(item.time)}</span>
                                <span class="sched-hour-text">${esc(item.text)}</span>
                            </div>
                        </div>
                    `;
                }
                const { current, upcoming } = getAiTaskForItem(item, aiCache, b.id);
                return `
                    <div class="sched-hour-ai-box state-${slotState}">
                        <div class="sched-hour-row">
                            <span class="sched-ai-badge">AI</span>
                            <span class="sched-hour-time">${esc(item.time)}</span>
                            <span class="sched-hour-text">${current ? esc(current.task.text) : '<em style="opacity:0.6">BLANK — Ask Prism to fill</em>'}</span>
                            ${current ? `
                                <button class="sched-btn-done" data-ai-done="${item.id}" data-profile="${current.profileId}" data-task="${current.task.id}">Done</button>
                                <button class="sched-btn-skip" data-ai-skip="${item.id}" data-task="${current.task.id}">Skip</button>
                            ` : ''}
                        </div>
                        ${current ? `<div class="sched-task-meta" style="padding-left:34px;">${esc(current.profileName)} · ${esc(current.reason)}</div>` : ''}
                        ${upcoming ? `<div class="sched-upcoming-task" style="padding-left:34px;"><span class="sched-upcoming-label">NEXT:</span> ${esc(upcoming.task.text)}</div>` : ''}
                    </div>
                `;
            }).join('');

            return `
                <div class="sched-block-card ${status === 'CURRENT' ? 'is-current' : ''}" style="--block-color: ${b.color};">
                    <div class="sched-block-top" data-toggle-block="${b.id}" style="cursor:pointer;">
                        <span class="sched-block-badge">${b.short}</span>
                        <div style="flex:1;">
                            <div style="font-weight:700;font-size:0.9rem;">${b.name}</div>
                            <div style="font-size:0.74rem;color:var(--text-muted);">${b.time} · ${bPast}/${items.length}</div>
                        </div>
                        <span class="sched-status-pill ${status.toLowerCase()}">${status}</span>
                    </div>
                    ${isOpen ? `<div class="sched-hour-list">${debtsHtml}${itemsHtml}</div>` : (debtsHtml ? `<div class="sched-hour-list">${debtsHtml}</div>` : '')}
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="sched-container">
                <div class="sched-mode-bar">
                    ${['home', 'work', 'church'].map(m =>
                        `<button class="sched-mode-btn ${mode === m ? 'active' : ''}" data-mode="${m}">${m.toUpperCase()}</button>`
                    ).join('')}
                    <button id="resetSchedBtn" class="sched-prism-toggle" style="margin-left:auto;border-color:rgba(239,68,68,0.45);color:#fca5a5;background:rgba(239,68,68,0.12);" title="Reset AI fills & blocks to default">
                        ↺ Reset
                    </button>
                    <button id="toggleBorrowBtn" class="sched-prism-toggle" style="border-color:rgba(255,107,53,0.45);color:#fdba74;background:rgba(255,107,53,0.12);">
                        ⇄ Borrow
                    </button>
                    <button id="togglePrismChatBtn" class="sched-prism-toggle">
                        <i class="fa-solid fa-wand-magic-sparkles"></i> ${isChatOpen ? 'Close Prism' : 'Chat with Prism'}
                    </button>
                </div>

                <div class="sched-debt-bar" style="display:${showBorrowForm ? 'flex' : 'none'};flex-wrap:wrap;gap:8px;">
                    <select id="borrowFromSel" class="sched-select-profile">
                        ${BLOCK_META.map(b => `<option value="${b.id}" ${b.id === currentIdx ? 'selected' : ''}>From: ${b.short} (${b.name.split('·')[1]?.trim() || b.name})</option>`).join('')}
                    </select>
                    <select id="borrowToSel" class="sched-select-profile">
                        ${BLOCK_META.map(b => `<option value="${b.id}">Owe: ${b.short} (${b.name.split('·')[1]?.trim() || b.name})</option>`).join('')}
                    </select>
                    <input type="number" id="borrowHoursInput" class="sched-num-input" value="0" min="0" placeholder="hr">
                    <span style="font-size:0.75rem;color:var(--text-muted);">hr</span>
                    <input type="number" id="borrowMinsInput" class="sched-num-input" value="30" min="0" placeholder="min">
                    <span style="font-size:0.75rem;color:var(--text-muted);">min</span>
                    <button id="borrowSubmitBtn" class="sched-btn-done">Add</button>
                </div>

                <div class="sched-progress-card">
                    <div class="sched-progress-top">
                        <span class="sched-progress-label">DAY PROGRESS · ${pastItems}/${totalItems} HOURS</span>
                        <span class="sched-progress-pct">${pct}%</span>
                    </div>
                    <div class="sched-seg-bar">${squaresHtml}</div>
                </div>

                <div class="sched-chat-card" style="display:${isChatOpen ? 'flex' : 'none'};">
                    <div class="sched-chat-header">
                        <span><i class="fa-solid fa-wand-magic-sparkles"></i> Prism AI</span>
                        <button id="schedClearChatBtn" class="sched-clear-chat-btn">Clear</button>
                    </div>
                    <div class="sched-chips">
                        <button class="sched-chip" data-ctx="Fill my BLANK slots for today">Fill BLANKs</button>
                        <button class="sched-chip" data-ctx="I woke up late, adjust my tasks">Woke up late</button>
                        <button class="sched-chip" data-ctx="When should I play games today?">When to game?</button>
                    </div>
                    <div class="sched-chat-messages" id="schedChatMessages">${chatHtml}</div>
                    <div class="sched-chat-input-row">
                        <input type="text" id="schedChatInput" autocomplete="off" placeholder="Tell Prism what changed..." ${isAiLoading ? 'disabled' : ''}>
                        ${isAiLoading
                            ? `<button class="sched-chat-cancel" id="schedChatCancel">Cancel</button>`
                            : `<button class="sched-chat-send" id="schedChatSend">Send</button>`}
                    </div>
                </div>

                <div class="sched-blocks">${blocksHtml}</div>
            </div>
        `;

        const chatBox = document.getElementById('schedChatMessages');
        if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

        container.querySelectorAll('[data-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                setMode(btn.dataset.mode);
                window.renderScheduleView();
            });
        });

        container.querySelectorAll('[data-toggle-block]').forEach(el => {
            el.addEventListener('click', () => {
                const id = Number(el.dataset.toggleBlock);
                expandedBlock = expandedBlock === id ? -1 : id;
                window.renderScheduleView();
            });
        });

        container.querySelectorAll('[data-life-id]').forEach(cb => {
            cb.addEventListener('change', () => {
                const bId = Number(cb.dataset.lifeBlock);
                const item = (blocks[bId] || []).find(x => x.id === cb.dataset.lifeId);
                if (item) {
                    item.done = cb.checked;
                    saveBlocks(mode, blocks);
                    window.renderScheduleView();
                }
            });
        });

        container.querySelectorAll('[data-ai-done]').forEach(btn => {
            btn.addEventListener('click', () => {
                completeTaskInProfile(btn.dataset.profile, btn.dataset.task);
                window.renderScheduleView();
            });
        });

        container.querySelectorAll('[data-tag-block]').forEach(btn => {
            btn.addEventListener('click', () => {
                const bId = btn.dataset.tagBlock;
                const pId = btn.dataset.tagProf;
                const map = loadBlockAccounts();
                const list = map[bId] || [];
                map[bId] = list.includes(pId) ? list.filter(x => x !== pId) : [...list, pId];
                saveBlockAccounts(map);
                window.renderScheduleView();
            });
        });

        container.querySelectorAll('[data-debt-clear]').forEach(btn => {
            btn.addEventListener('click', () => {
                saveDebts(loadDebts().filter(d => d.id !== btn.dataset.debtClear));
                window.renderScheduleView();
            });
        });

        container.querySelectorAll('[data-ai-skip]').forEach(btn => {
            btn.addEventListener('click', () => skipAiItem(btn.dataset.aiSkip, btn.dataset.task));
        });

        document.getElementById('resetSchedBtn')?.addEventListener('click', () => {
            localStorage.removeItem(AI_CACHE_KEY);
            localStorage.removeItem(DATA_KEY);
            window.renderScheduleView();
        });
        document.getElementById('toggleBorrowBtn')?.addEventListener('click', () => {
            showBorrowForm = !showBorrowForm;
            window.renderScheduleView();
        });
        document.getElementById('borrowSubmitBtn')?.addEventListener('click', () => {
            const fromId = Number(document.getElementById('borrowFromSel').value);
            const toId = Number(document.getElementById('borrowToSel').value);
            const hrs = Number(document.getElementById('borrowHoursInput').value) || 0;
            const mins = Number(document.getElementById('borrowMinsInput').value) || 0;
            addTimeDebt(fromId, toId, hrs * 60 + mins);
            showBorrowForm = false;
            window.renderScheduleView();
        });
        document.getElementById('togglePrismChatBtn')?.addEventListener('click', () => {
            localStorage.setItem(CHAT_OPEN_KEY, isChatOpen ? 'false' : 'true');
            window.renderScheduleView();
        });
        document.getElementById('schedClearChatBtn')?.addEventListener('click', () => {
            localStorage.removeItem(CHAT_KEY);
            window.renderScheduleView();
        });

        const chatInput = document.getElementById('schedChatInput');
        document.getElementById('schedChatSend')?.addEventListener('click', () => sendChatMessage(chatInput.value));
        document.getElementById('schedChatCancel')?.addEventListener('click', () => activeAbortController?.abort());
        chatInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChatMessage(chatInput.value); });
        container.querySelectorAll('.sched-chip').forEach(chip => {
            chip.addEventListener('click', () => { if (chatInput) { chatInput.value = chip.dataset.ctx || ''; chatInput.focus(); } });
        });
        container.querySelectorAll('.sched-msg.user').forEach(m => {
            m.addEventListener('click', () => { if (chatInput && !isAiLoading) { chatInput.value = m.textContent || ''; chatInput.focus(); } });
        });
        container.querySelectorAll('.sched-retry-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (isAiLoading) return;
                const c = loadChat();
                const lastUser = [...c].reverse().find(x => x.role === 'user');
                if (lastUser) sendChatMessage(lastUser.content);
            });
        });
    };
})();
