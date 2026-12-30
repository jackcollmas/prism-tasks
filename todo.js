// Multi-Profile / Multi-Account Workspace Support
const PROFILES_LIST_KEY = 'prism_profiles';
const ACTIVE_PROFILE_KEY = 'prism_active_profile_id';

let profiles = JSON.parse(localStorage.getItem(PROFILES_LIST_KEY));
let activeProfileId = localStorage.getItem(ACTIVE_PROFILE_KEY);

if (!profiles || !Array.isArray(profiles) || profiles.length === 0) {
    profiles = [{ id: 'default', name: 'Personal' }];
    localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(profiles));
}

if (!activeProfileId || !profiles.some(p => p.id === activeProfileId)) {
    activeProfileId = profiles[0].id;
    localStorage.setItem(ACTIVE_PROFILE_KEY, activeProfileId);
}

function getProfileKey(baseKey, profileId = activeProfileId) {
    return profileId === 'default' ? baseKey : `${baseKey}_${profileId}`;
}

const STORAGE_KEY = 'prism_todos';
const HISTORY_KEY = 'prism_history';
const ARCHIVE_KEY = 'prism_archive';
const PROJECTS_KEY = 'prism_projects';
const NOTES_KEY = 'prism_notes';
const RECURRING_KEY = 'prism_recurring';

function loadProfileData(profileId) {
    const sKey = getProfileKey(STORAGE_KEY, profileId);
    const hKey = getProfileKey(HISTORY_KEY, profileId);
    const aKey = getProfileKey(ARCHIVE_KEY, profileId);
    const pKey = getProfileKey(PROJECTS_KEY, profileId);
    const nKey = getProfileKey(NOTES_KEY, profileId);
    const rKey = getProfileKey(RECURRING_KEY, profileId);

    return {
        todos: JSON.parse(localStorage.getItem(sKey)) || [],
        historyLog: JSON.parse(localStorage.getItem(hKey)) || [],
        archiveTodos: JSON.parse(localStorage.getItem(aKey)) || [],
        managedProjects: JSON.parse(localStorage.getItem(pKey)) || [],
        notes: JSON.parse(localStorage.getItem(nKey)) || [],
        recurring: JSON.parse(localStorage.getItem(rKey)) || []
    };
}

let initialData = loadProfileData(activeProfileId);
let todos = initialData.todos;
let historyLog = initialData.historyLog;
let archiveTodos = initialData.archiveTodos;
let managedProjects = initialData.managedProjects;
let notes = initialData.notes;
let recurringTasks = initialData.recurring;
let currentTab = 'normal';
let editingId = null;
let editingTaskProfileId = null; // profile that owns the task currently being edited
let recurringSelectedPriority = 'medium';
let selectedPriority = 'medium'; // default for new tasks
let selectedTag = 'FEAT'; // default for new tasks
let currentSort = 'newest'; // newest, oldest, priority
let currentProject = null; // null = all, 'none' = no project, otherwise project string
let selectedNewTaskProject = null; // project assigned to next new task
let currentPage = 1;
let selectedTaskIds = new Set();
const ITEMS_PER_PAGE = 10;

// Migrate old tasks to explicitly have project and tag
todos.forEach(t => {
    if (t.project === undefined) {
        const match = managedProjects.find(p => t.text.includes(p));
        if (match) {
            t.project = match;
            t.text = t.text.replace(match, '').trim();
        } else {
            t.project = null;
        }
    }
    if (t.tag === undefined) {
        t.tag = 'FEAT';
    }
    if (t.dueDate === undefined) {
        t.dueDate = null; // null means no due date
    }
    if (t.taskNote === undefined) {
        t.taskNote = null; // null means no note attached
    }
});
archiveTodos.forEach(t => {
    if (t.project === undefined) {
        const match = managedProjects.find(p => t.text.includes(p));
        if (match) {
            t.project = match;
            t.text = t.text.replace(match, '').trim();
        } else {
            t.project = null;
        }
    }
    if (t.tag === undefined) {
        t.tag = 'FEAT';
    }
    if (t.dueDate === undefined) {
        t.dueDate = null;
    }
    if (t.taskNote === undefined) {
        t.taskNote = null;
    }
});
saveTodos();
saveArchive();

const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const listSection = document.getElementById('listSection');
const emptyState = document.getElementById('emptyState');
const tabBtns = document.querySelectorAll('.tab-btn');
const appContainer = document.getElementById('app');

// Search elements
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const searchSection = document.getElementById('searchSection');
const searchToggleBtn = document.getElementById('searchToggleBtn');
let searchQuery = '';
let searchVisible = false;

// Priority circle buttons (input row)
const priorityDots = document.querySelectorAll('.priority-btns .priority-dot');

// Tag select (input row)
const tagSelect = document.getElementById('tagSelect');

// Priority circle buttons (edit modal)
const editPriorityDots = document.querySelectorAll('.edit-priority-row .priority-dot');
let editSelectedPriority = 'medium';

// Edit tag select
const editTagSelect = document.getElementById('editTagSelect');

// Sort elements
const sortBtn = document.getElementById('sortBtn');
const sortDropdown = document.getElementById('sortDropdown');
const sortOptions = document.querySelectorAll('.sort-option');

// Modal elements
const confirmModal = document.getElementById('confirmModal');
const resetBtn = document.getElementById('resetBtn');
const cancelReset = document.getElementById('cancelReset');
const confirmResetBtn = document.getElementById('confirmReset');

// Import elements
const importModal = document.getElementById('importModal');
const importBtn = document.getElementById('importBtn');
const cancelImport = document.getElementById('cancelImport');
const confirmImportBtn = document.getElementById('confirmImport');
const importText = document.getElementById('importText');

// Edit elements
const editModal = document.getElementById('editModal');
const editText = document.getElementById('editText');
const editProjectSelect = document.getElementById('editProjectSelect');
const cancelEdit = document.getElementById('cancelEdit');
const confirmEdit = document.getElementById('confirmEdit');

// Copy elements
const copyBtn = document.getElementById('copyBtn');
const copyToast = document.getElementById('copyToast');

// Manage Projects elements
const manageProjectsBtn = document.getElementById('manageProjectsBtn');
const projectsModal = document.getElementById('projectsModal');
const closeProjectsModal = document.getElementById('closeProjectsModal');
const newProjectInput = document.getElementById('newProjectInput');
const addProjectBtn = document.getElementById('addProjectBtn');
const projectList = document.getElementById('projectList');

// Notes elements
const notesBtn = document.getElementById('notesBtn');
const notesModal = document.getElementById('notesModal');
const closeNotesModal = document.getElementById('closeNotesModal');
const newNoteText = document.getElementById('newNoteText');
const addNoteBtn = document.getElementById('addNoteBtn');
const notesList = document.getElementById('notesList');
const notesBadge = document.getElementById('notesBadge');

// Task Note Editor elements
const noteModal = document.getElementById('noteModal');
const noteEditorTextarea = document.getElementById('noteEditorTextarea');
const cancelNote = document.getElementById('cancelNote');
const confirmNote = document.getElementById('confirmNote');
let editingNoteId = null;
let editingNoteProfileId = null;

// Recurring elements
const recurringBtn = document.getElementById('recurringBtn');
const recurringModal = document.getElementById('recurringModal');
const closeRecurringModal = document.getElementById('closeRecurringModal');
const recurringTextInput = document.getElementById('recurringTextInput');
const recurringFreqSelect = document.getElementById('recurringFreqSelect');
const recurringTagSelect = document.getElementById('recurringTagSelect');
const recurringProjectSelect = document.getElementById('recurringProjectSelect');
const addRecurringBtn = document.getElementById('addRecurringBtn');
const recurringList = document.getElementById('recurringList');
const recurringPriorityDots = document.querySelectorAll('#recurringPriorityBtns .priority-dot');

// Date Picker elements
const datePickerModal = document.getElementById('datePickerModal');
const calendarGrid = document.getElementById('calendarGrid');
const currentMonthYear = document.getElementById('currentMonthYear');
const prevMonthBtn = document.getElementById('prevMonthBtn');
const nextMonthBtn = document.getElementById('nextMonthBtn');
const clearDueDateBtn = document.getElementById('clearDueDateBtn');
const cancelDatePickerBtn = document.getElementById('cancelDatePickerBtn');
const dueDateBtn = document.getElementById('dueDateBtn');
const editDueDateBtn = document.getElementById('editDueDateBtn');
const editDueDateDisplay = document.getElementById('editDueDateDisplay');

// Date picker state
let datePickerCurrentDate = new Date();
let datePickerSelectedDate = null;
let datePickerCallback = null; // Function to call when date is selected
let selectedNewTaskDueDate = null; // Due date for new tasks
let editingTaskDueDate = null; // Due date being edited

// Profile elements
const profileSelectorBtn = document.getElementById('profileSelectorBtn');
const profileDropdown = document.getElementById('profileDropdown');
const currentProfileName = document.getElementById('currentProfileName');
const profileDot = document.getElementById('profileDot');
const taskCountBadge = document.getElementById('taskCountBadge');
const profileList = document.getElementById('profileList');
const openNewProfileModalBtn = document.getElementById('openNewProfileModalBtn');
const profileModal = document.getElementById('profileModal');
const profileModalTitle = document.getElementById('profileModalTitle');
const profileNameInput = document.getElementById('profileNameInput');
const cancelProfileBtn = document.getElementById('cancelProfileBtn');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const profileColorBtn = document.getElementById('profileColorBtn');
const profileColorDropdown = document.getElementById('profileColorDropdown');
const colorSwatches = document.getElementById('colorSwatches');

function saveProjects() {
    localStorage.setItem(getProfileKey(PROJECTS_KEY), JSON.stringify(managedProjects));
}

function saveTodos() {
    localStorage.setItem(getProfileKey(STORAGE_KEY), JSON.stringify(todos));
}

function saveHistory() {
    localStorage.setItem(getProfileKey(HISTORY_KEY), JSON.stringify(historyLog));
}

function saveArchive() {
    localStorage.setItem(getProfileKey(ARCHIVE_KEY), JSON.stringify(archiveTodos));
}

function saveNotes() {
    localStorage.setItem(getProfileKey(NOTES_KEY), JSON.stringify(notes));
}

function saveRecurring() {
    localStorage.setItem(getProfileKey(RECURRING_KEY), JSON.stringify(recurringTasks));
}

// Cross-profile helpers (used by the unified Pending hub)
function getTodosArrayFor(profileId) {
    if (profileId === activeProfileId) return todos;
    return JSON.parse(localStorage.getItem(getProfileKey(STORAGE_KEY, profileId))) || [];
}

function setTodosArrayFor(profileId, arr) {
    if (profileId === activeProfileId) {
        todos = arr;
        saveTodos();
    } else {
        localStorage.setItem(getProfileKey(STORAGE_KEY, profileId), JSON.stringify(arr));
    }
}

function logActivityFor(profileId, action, text) {
    if (profileId === activeProfileId) {
        logActivity(action, text);
        return;
    }
    const hKey = getProfileKey(HISTORY_KEY, profileId);
    const log = JSON.parse(localStorage.getItem(hKey)) || [];
    log.unshift({ action, text, timestamp: Date.now() });
    if (log.length > 20) log.length = 20;
    localStorage.setItem(hKey, JSON.stringify(log));
}

function logActivity(action, text) {
    historyLog.unshift({ action, text, timestamp: Date.now() });
    if (historyLog.length > 20) historyLog.length = 20;
    saveHistory();
    if (currentTab === 'history') render();
}

function formatTimeAgo(ts) {
    if (!ts) return '';
    const diff = Math.floor((Date.now() - ts) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff/60)}h ago`;
    return `${Math.floor(diff/1440)}d ago`;
}

function getDueDateStatus(dueDate) {
    if (!dueDate) return null;
    
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
        return { status: 'overdue', text: `${Math.abs(diffDays)}d overdue`, days: diffDays };
    } else if (diffDays === 0) {
        return { status: 'warning', text: 'Due today', days: diffDays };
    } else if (diffDays === 1) {
        return { status: 'warning', text: 'Due tomorrow', days: diffDays };
    } else if (diffDays <= 3) {
        return { status: 'warning', text: `Due in ${diffDays} days`, days: diffDays };
    } else if (diffDays <= 7) {
        return { status: 'safe', text: `Due in ${diffDays} days`, days: diffDays };
    } else {
        const date = new Date(dueDate);
        return { status: 'safe', text: `Due ${date.toLocaleDateString()}`, days: diffDays };
    }
}

function getPriorityScore(priority) {
    if (priority === 'critical') return 4;
    if (priority === 'high') return 3;
    if (priority === 'medium') return 2;
    if (priority === 'low') return 1;
    return 0; // fallback
}

function getPriorityTag(priority) {
    if (priority === 'critical') return '[!!!CRITICAL] ';
    if (priority === 'high') return '[!HIGH] ';
    if (priority === 'medium') return '[~MED] ';
    if (priority === 'low') return '[LOW] ';
    return '';
}

// â”€â”€ Recurring tasks â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function getPeriodStart(date, freq) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    if (freq === 'weekly') {
        const day = (d.getDay() + 6) % 7; // Monday = 0
        d.setDate(d.getDate() - day);
    } else if (freq === 'monthly') {
        d.setDate(1);
    }
    return d;
}

function getPeriodKey(date, freq) {
    const d = getPeriodStart(date, freq);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    if (freq === 'monthly') return `${y}-${m}`;
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function nextPeriodStart(date, freq) {
    const d = new Date(date);
    if (freq === 'weekly') d.setDate(d.getDate() + 7);
    else if (freq === 'monthly') d.setMonth(d.getMonth() + 1);
    else d.setDate(d.getDate() + 1);
    return d;
}

// Fills in every missed period since the series was last advanced. Each period
// becomes a Normal task so unhandled periods pile up instead of being skipped.
// Tracks the last generated period so deleting an instance doesn't respawn it.
function generateRecurringInstances() {
    if (!recurringTasks || recurringTasks.length === 0) return false;
    let changed = false;
    let defsChanged = false;
    const now = new Date();

    recurringTasks.forEach(def => {
        const freq = def.frequency || 'daily';
        const currentKey = getPeriodKey(now, freq);

        // Already caught up to the current period; nothing to do.
        if (def.lastPeriodKey === currentKey) return;

        let cursor = def.lastPeriodAt
            ? nextPeriodStart(new Date(def.lastPeriodAt), freq)
            : getPeriodStart(new Date(def.createdAt || Date.now()), freq);

        let guard = 0;
        while (guard++ < 1000) {
            const key = getPeriodKey(cursor, freq);
            const exists = todos.some(t => t.recurringId === def.id && t.periodKey === key);
            if (!exists) {
                todos.push({
                    id: `rec_${def.id}_${key}`,
                    text: def.text,
                    status: 'normal',
                    priority: def.priority || 'medium',
                    tag: def.tag || 'FEAT',
                    project: def.project || null,
                    addedAt: cursor.getTime(),
                    recurringId: def.id,
                    periodKey: key
                });
                changed = true;
            }
            def.lastPeriodAt = cursor.getTime();
            if (key === currentKey) break;
            cursor = nextPeriodStart(cursor, freq);
        }
        def.lastPeriodKey = currentKey;
        defsChanged = true;
    });

    if (changed) saveTodos();
    if (defsChanged) saveRecurring();
    return changed;
}

function collectPendingTasks() {
    const result = [];
    profiles.forEach(prof => {
        const arr = getTodosArrayFor(prof.id);
        arr.filter(t => t.status === 'pending').forEach(t => {
            result.push(Object.assign({}, t, {
                _ownerProfileId: prof.id,
                _ownerName: prof.name,
                _ownerColor: prof.color || '#007aff'
            }));
        });
    });
    return result;
}

function countedPendingTotal() {
    return profiles.reduce((sum, prof) =>
        sum + getTodosArrayFor(prof.id).filter(t => t.status === 'pending').length, 0);
}

function collectCompletedTasks() {
    const result = [];
    profiles.forEach(prof => {
        const arr = getTodosArrayFor(prof.id);
        arr.filter(t => t.status === 'completed').forEach(t => {
            result.push(Object.assign({}, t, {
                _ownerProfileId: prof.id,
                _ownerName: prof.name,
                _ownerColor: prof.color || '#007aff'
            }));
        });
    });
    return result;
}

function collectArchivedTasks() {
    const result = [];
    profiles.forEach(prof => {
        const data = (prof.id === activeProfileId) 
            ? { archiveTodos }
            : loadProfileData(prof.id);
        
        data.archiveTodos.forEach(t => {
            result.push(Object.assign({}, t, {
                _ownerProfileId: prof.id,
                _ownerName: prof.name,
                _ownerColor: prof.color || '#007aff'
            }));
        });
    });
    return result;
}

function countTotalTasks() {
    // Count normal + pending (not completed or archived) across all accounts
    let total = 0;
    profiles.forEach(prof => {
        const arr = getTodosArrayFor(prof.id);
        total += arr.filter(t => t.status === 'normal' || t.status === 'pending').length;
    });
    return total;
}

function countOverdueTasks() {
    // Count overdue tasks across all accounts (normal + pending only)
    let count = 0;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    profiles.forEach(prof => {
        const arr = getTodosArrayFor(prof.id);
        arr.forEach(t => {
            if ((t.status === 'normal' || t.status === 'pending') && t.dueDate) {
                const due = new Date(t.dueDate);
                due.setHours(0, 0, 0, 0);
                if (due < now) {
                    count++;
                }
            }
        });
    });
    return count;
}

function render() {
    // Update profile header with task count
    updateProfileHeader();
    
    // Clear current list except empty state
    const items = listSection.querySelectorAll('.todo-item, .completed-actions-bar, .pagination-controls, .group-header');
    items.forEach(item => item.remove());

    // Update tab buttons to show counts
    const overdueCount = countOverdueTasks();
    tabBtns.forEach(btn => {
        const tab = btn.dataset.tab;
        let count = 0;
        if (tab === 'history') {
            count = historyLog.length;
        } else if (tab === 'archive') {
            count = collectArchivedTasks().length;
        } else if (tab === 'pending') {
            count = countedPendingTotal();
        } else if (tab === 'completed') {
            count = collectCompletedTasks().length;
        } else {
            count = todos.filter(t => t.status === tab).length;
        }
        // Update button text to include count
        const originalText = btn.textContent.trim().split(' ')[0];
        const icon = btn.querySelector('i');
        
        // Add overdue indicator to Normal and Pending tabs
        let overdueIndicator = '';
        if ((tab === 'normal' || tab === 'pending') && overdueCount > 0) {
            overdueIndicator = `<span style="margin-left: 4px; font-size: 0.7rem; color: var(--theme-red); font-weight: bold;" title="${overdueCount} overdue task(s)">⚠ ${overdueCount}</span>`;
        }
        
        if (tab === 'schedule') {
            btn.innerHTML = `${icon.outerHTML} ${originalText}`;
        } else {
            btn.innerHTML = `${icon.outerHTML} ${originalText} <span style="font-size: 0.75rem; opacity: 0.7;">(${count})</span>${overdueIndicator}`;
        }
    });

    const scheduleView = document.getElementById('scheduleView');
    if (currentTab === 'schedule') {
        document.getElementById('inputSection').style.display = 'none';
        listSection.style.display = 'none';
        emptyState.style.display = 'none';
        if (scheduleView) {
            scheduleView.style.display = 'block';
            if (typeof window.renderScheduleView === 'function') {
                window.renderScheduleView();
            }
        }
        return;
    } else {
        listSection.style.display = '';
        if (scheduleView) scheduleView.style.display = 'none';
    }

    if (currentTab === 'history') {
        document.getElementById('inputSection').style.display = 'none';
        if (historyLog.length === 0) {
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';
            historyLog.forEach((log, index) => {
                const el = document.createElement('div');
                el.className = 'todo-item normal'; // reuse base styling
                
                let icon = 'fa-plus';
                let color = 'var(--theme-blue)';
                if (log.action === 'ADD') { icon = 'fa-plus'; color = 'var(--theme-blue)'; }
                if (log.action === 'START') { icon = 'fa-play'; color = 'var(--theme-orange)'; }
                if (log.action === 'COMPLETE') { icon = 'fa-check'; color = 'var(--theme-green)'; }
                if (log.action === 'DELETE') { icon = 'fa-trash-can'; color = 'var(--theme-red)'; }
                if (log.action === 'EDIT') { icon = 'fa-pen'; color = 'var(--theme-indigo)'; }
                if (log.action === 'UNDO') { icon = 'fa-rotate-left'; color = 'var(--theme-yellow)'; }
                
                el.innerHTML = `
                    <div class="todo-number">${index + 1}</div>
                    <div style="color: ${color}; width: 30px; text-align: center;"><i class="fa-solid ${icon}"></i></div>
                    <div class="todo-text" style="color: var(--text-muted); font-size: 0.9rem;">
                        ${escapeHtml(log.action)} <strong style="color: var(--text-main);">${escapeHtml(log.text)}</strong>
                    </div>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">${formatTimeAgo(log.timestamp)}</div>
                `;
                listSection.appendChild(el);
            });
        }
    } else {
        document.getElementById('inputSection').style.display = 'flex';
        
        // Choose source array based on tab
        // Pending is a unified hub: it aggregates pending tasks from every account.
        // Completed and Archive are now also unified across all accounts.
        let filteredTodos;
        if (currentTab === 'archive') {
            filteredTodos = collectArchivedTasks();
        } else if (currentTab === 'pending') {
            filteredTodos = collectPendingTasks();
        } else if (currentTab === 'completed') {
            filteredTodos = collectCompletedTasks();
        } else {
            filteredTodos = [...todos.filter(t => t.status === currentTab)];
        }

        // Apply search filter
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filteredTodos = filteredTodos.filter(t => t.text.toLowerCase().includes(query));
        }
        
        // Apply project filter
        if (currentProject !== null) {
            if (currentProject === 'none') {
                filteredTodos = filteredTodos.filter(t => !t.project);
            } else {
                filteredTodos = filteredTodos.filter(t => t.project === currentProject);
            }
        }

        // Sorting logic
        const getTime = (t) => {
            if (t.status === 'completed') return t.completedAt || t.addedAt || 0;
            if (t.status === 'pending') return t.startedAt || t.addedAt || 0;
            return t.addedAt || 0;
        };

        filteredTodos.sort((a, b) => {
            if (currentSort === 'newest') {
                return getTime(b) - getTime(a);
            } else if (currentSort === 'oldest') {
                return getTime(a) - getTime(b);
            } else if (currentSort === 'priority') {
                const scoreA = getPriorityScore(a.priority || 'medium');
                const scoreB = getPriorityScore(b.priority || 'medium');
                if (scoreA !== scoreB) {
                    return scoreB - scoreA; // High priority first
                } else {
                    return getTime(b) - getTime(a); // Tie breaker: newest
                }
            }
            return 0;
        });

        const totalPages = Math.ceil(filteredTodos.length / ITEMS_PER_PAGE);
        if (currentPage > totalPages && totalPages > 0) currentPage = totalPages;
        
        const paginatedTodos = filteredTodos.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

        if (filteredTodos.length === 0) {
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';

            if (currentTab === 'completed') {
                const actionsBar = document.createElement('div');
                actionsBar.className = 'completed-actions-bar';
                
                const allSelected = selectedTaskIds.size > 0 && selectedTaskIds.size === filteredTodos.length;
                
                actionsBar.innerHTML = `
                    <label class="checkbox-wrapper">
                        <input type="checkbox" id="selectAllCheckbox" ${allSelected ? 'checked' : ''}>
                        Select All
                    </label>
                    <div style="display: flex; gap: 8px;">
                        <button id="deleteSelectedBtn" class="action-btn" style="padding: 5px 10px; background: var(--theme-red); color: white; border-radius: 4px; font-size: 0.8rem;" title="Delete visible completed tasks (or selected)">
                            <i class="fa-solid fa-trash-can"></i> Delete
                        </button>
                        <button id="archiveSelectedBtn" class="action-btn" style="padding: 5px 10px; background: #3a3a3a; color: white; border-radius: 4px; font-size: 0.8rem;" title="Archive visible completed tasks (or selected)">
                            <i class="fa-solid fa-box-archive"></i> Archive
                        </button>
                        <button id="copySelectedBtn" class="copy-selected-btn" ${selectedTaskIds.size === 0 ? 'disabled' : ''}>
                            <i class="fa-solid fa-copy"></i> Copy Commits (${selectedTaskIds.size})
                        </button>
                    </div>
                `;
                listSection.appendChild(actionsBar);

                const selectAllCheckbox = actionsBar.querySelector('#selectAllCheckbox');
                selectAllCheckbox.addEventListener('change', (e) => {
                    if (e.target.checked) {
                        filteredTodos.forEach(t => selectedTaskIds.add(t.id));
                    } else {
                        selectedTaskIds.clear();
                    }
                    render();
                });

                const deleteSelectedBtn = actionsBar.querySelector('#deleteSelectedBtn');
                deleteSelectedBtn.addEventListener('click', () => {
                    const toDelete = selectedTaskIds.size > 0
                        ? filteredTodos.filter(t => selectedTaskIds.has(t.id))
                        : filteredTodos;
                    if (toDelete.length === 0) return;

                    const byProf = {};
                    toDelete.forEach(t => {
                        const pid = t._profileId || activeProfileId;
                        if (!byProf[pid]) byProf[pid] = [];
                        byProf[pid].push(t);
                    });

                    Object.entries(byProf).forEach(([pid, items]) => {
                        const ids = new Set(items.map(x => x.id));
                        if (pid === activeProfileId) {
                            todos = todos.filter(t => !ids.has(t.id));
                            saveTodos();
                        } else {
                            const sKey = getProfileKey(STORAGE_KEY, pid);
                            const pTodos = JSON.parse(localStorage.getItem(sKey)) || [];
                            localStorage.setItem(sKey, JSON.stringify(pTodos.filter(t => !ids.has(t.id))));
                        }
                    });

                    selectedTaskIds.clear();
                    if (typeof logActivity === 'function') logActivity('DELETE', `${toDelete.length} tasks`);
                    render();
                    if (typeof updateProjectDropdown === 'function') updateProjectDropdown();
                });

                const archiveSelectedBtn = actionsBar.querySelector('#archiveSelectedBtn');
                archiveSelectedBtn.addEventListener('click', () => {
                    console.log('[archive] clicked, selected:', selectedTaskIds.size, 'filtered:', filteredTodos.length);
                    const toArchive = selectedTaskIds.size > 0 
                        ? filteredTodos.filter(t => selectedTaskIds.has(t.id))
                        : filteredTodos; // if none selected, archive all currently visible in this filter
                    console.log('[archive] toArchive:', toArchive.length);
                    if (toArchive.length === 0) return;
                    
                    const byProf = {};
                    toArchive.forEach(t => {
                        const pid = t._profileId || activeProfileId;
                        if (!byProf[pid]) byProf[pid] = [];
                        byProf[pid].push(t);
                    });

                    Object.entries(byProf).forEach(([pid, items]) => {
                        const ids = new Set(items.map(x => x.id));
                        if (pid === activeProfileId) {
                            archiveTodos = [...items, ...archiveTodos];
                            todos = todos.filter(t => !ids.has(t.id));
                            saveTodos();
                            saveArchive();
                        } else {
                            const sKey = getProfileKey(STORAGE_KEY, pid);
                            const aKey = getProfileKey(ARCHIVE_KEY, pid);
                            const pTodos = JSON.parse(localStorage.getItem(sKey)) || [];
                            const pArch = JSON.parse(localStorage.getItem(aKey)) || [];
                            localStorage.setItem(aKey, JSON.stringify([...items, ...pArch]));
                            localStorage.setItem(sKey, JSON.stringify(pTodos.filter(t => !ids.has(t.id))));
                        }
                    });
                    selectedTaskIds.clear();
                    if (typeof logActivity === 'function') logActivity('ARCHIVE', `${toArchive.length} tasks`);
                    render();
                    if (typeof updateProjectDropdown === 'function') updateProjectDropdown();
                });

                const copySelectedBtn = actionsBar.querySelector('#copySelectedBtn');
                copySelectedBtn.addEventListener('click', () => {
                    if (selectedTaskIds.size === 0) return;
                    
                    const selectedTodos = filteredTodos.filter(t => selectedTaskIds.has(t.id));
                    
                    const groups = {};
                    selectedTodos.forEach(t => {
                        const tag = t.tag || 'FEAT';
                        if (!groups[tag]) groups[tag] = [];
                        groups[tag].push(t.text.replace(/"/g, '\\"'));
                    });
                    
                    const parts = [];
                    const tagOrder = ['FIX', 'BOOST', 'FEAT'];
                    tagOrder.forEach(tag => {
                        if (groups[tag] && groups[tag].length > 0) {
                            parts.push(`${tag}: ${groups[tag].join(', ')}`);
                        }
                    });
                    Object.keys(groups).forEach(tag => {
                        if (!tagOrder.includes(tag)) {
                            parts.push(`${tag}: ${groups[tag].join(', ')}`);
                        }
                    });
                    
                    const commitMessage = `git commit -m "${parts.join(' --------- ')}"`;
                    
                    const originalHtml = copySelectedBtn.innerHTML;
                    navigator.clipboard.writeText(commitMessage).then(() => {
                        copySelectedBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
                        copySelectedBtn.classList.add('success');
                        setTimeout(() => {
                            if (document.body.contains(copySelectedBtn)) {
                                copySelectedBtn.innerHTML = originalHtml;
                                copySelectedBtn.classList.remove('success');
                            }
                        }, 2000);
                    });
                });
            }

            let lastGroup = null;

            paginatedTodos.forEach((todo, index) => {
                // Determine time grouping if in completed tab
                if (currentTab === 'completed' && currentSort === 'newest') {
                    const date = new Date(todo.completedAt || todo.addedAt);
                    const today = new Date();
                    const yesterday = new Date(today);
                    yesterday.setDate(yesterday.getDate() - 1);
                    
                    let group = 'Earlier';
                    if (date.toDateString() === today.toDateString()) {
                        group = 'Today';
                    } else if (date.toDateString() === yesterday.toDateString()) {
                        group = 'Yesterday';
                    }
                    
                    if (group !== lastGroup) {
                        const groupHeader = document.createElement('div');
                        groupHeader.className = 'group-header';
                        groupHeader.style.cssText = 'font-weight: bold; margin: 15px 0 5px 5px; color: var(--text-main); font-size: 0.9rem; letter-spacing: 0.5px; border-bottom: 1px solid var(--border-color); padding-bottom: 5px;';
                        groupHeader.textContent = group;
                        listSection.appendChild(groupHeader);
                        lastGroup = group;
                    }
                }

                const el = document.createElement('div');
                el.className = `todo-item ${todo.status}`;

                // In the unified Pending hub, a task may belong to another account,
                // so actions must carry its owning profile id.
                const ownerArg = (todo._ownerProfileId && todo._ownerProfileId !== activeProfileId)
                    ? `, '${todo._ownerProfileId}'` : '';

                let actionsHtml = '';
                
                if (currentTab === 'archive') {
                    actionsHtml = `
                        <button class="action-btn btn-undo" onclick="restoreFromArchive('${todo.id}'${ownerArg})" title="Restore to Pending">
                            <i class="fa-solid fa-rotate-left"></i>
                        </button>
                    `;
                } else if (todo.status === 'normal') {
                    actionsHtml = `
                        <button class="action-btn btn-start" onclick="changeStatus('${todo.id}', 'pending'${ownerArg})" title="Start Working">
                            <i class="fa-solid fa-play"></i>
                        </button>
                        <button class="action-btn btn-finish" onclick="changeStatus('${todo.id}', 'completed'${ownerArg})" title="Mark Completed">
                            <i class="fa-solid fa-check"></i>
                        </button>
                    `;
                } else if (todo.status === 'pending') {
                    actionsHtml = `
                        <button class="action-btn btn-undo" onclick="changeStatus('${todo.id}', 'normal'${ownerArg})" title="Undo (Back to Normal)">
                            <i class="fa-solid fa-arrow-left"></i>
                        </button>
                        <button class="action-btn btn-finish" onclick="changeStatus('${todo.id}', 'completed'${ownerArg})" title="Mark Completed">
                            <i class="fa-solid fa-check"></i>
                        </button>
                    `;
                } else if (todo.status === 'completed') {
                    actionsHtml = `
                        <button class="action-btn btn-undo" onclick="changeStatus('${todo.id}', 'pending'${ownerArg})" title="Undo (Back to Pending)">
                            <i class="fa-solid fa-rotate-left"></i>
                        </button>
                    `;
                }
                
                // Edit and Delete buttons for all
                actionsHtml += `
                    <button class="action-btn btn-copy" onclick="copyTodo('${todo.id}'${ownerArg})" title="Copy task">
                        <i class="fa-solid fa-copy"></i>
                    </button>
                    ${currentTab !== 'archive' ? `<button class="action-btn btn-note ${todo.taskNote ? 'has-note' : ''}" onclick="openNoteEditor('${todo.id}'${ownerArg})" title="${todo.taskNote ? 'Edit note' : 'Add note'}">
                        <i class="fa-solid fa-note-sticky"></i>
                    </button>` : ''}
                    ${currentTab === 'normal' && profiles.length > 1 ? `<div style="position:relative;display:inline-block;"><button class="action-btn" onclick="event.stopPropagation(); const m=this.nextElementSibling; document.querySelectorAll('.move-prof-menu').forEach(x=>{if(x!==m)x.style.display='none'}); m.style.display=m.style.display==='block'?'none':'block';" title="Move to another account"><i class="fa-solid fa-arrow-right-arrow-left"></i></button><div class="move-prof-menu" style="display:none;position:absolute;right:0;top:100%;z-index:200;background:#1e1e1e;border:1px solid var(--border-color);border-radius:8px;min-width:150px;padding:4px;box-shadow:0 8px 20px rgba(0,0,0,0.5);">${profiles.filter(p => p.id !== activeProfileId).map(p => `<button onclick="moveTaskToProfile('${todo.id}', '${escapeHtml(p.id)}')" style="display:block;width:100%;text-align:left;background:transparent;border:none;color:var(--text-main);padding:6px 10px;font-family:'Space Mono',monospace;font-size:0.75rem;border-radius:6px;cursor:pointer;" onmouseover="this.style.background='#2a2a2a'" onmouseout="this.style.background='transparent'">${escapeHtml(p.name)}</button>`).join('')}</div></div>` : ''}
                    ${currentTab !== 'archive' ? `<button class="action-btn btn-edit" onclick="openEdit('${todo.id}'${ownerArg})" title="Edit">
                        <i class="fa-solid fa-pen"></i>
                    </button>` : ''}
                    <button class="action-btn btn-delete" onclick="deleteTodo('${todo.id}'${ownerArg})" title="Delete">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                `;

                let timeStampHtml = '';
                if (todo.status === 'normal' && todo.addedAt) timeStampHtml = `Added ${formatTimeAgo(todo.addedAt)}`;
                if (todo.status === 'pending' && todo.startedAt) timeStampHtml = `Started ${formatTimeAgo(todo.startedAt)}`;
                if (todo.status === 'completed' && todo.completedAt) timeStampHtml = `Completed ${formatTimeAgo(todo.completedAt)}`;

                const priorityLabel = todo.priority || 'medium';
                const displayIndex = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;

                let checkboxHtml = '';
                if (todo.status === 'completed') {
                    checkboxHtml = `
                        <div class="task-checkbox-wrapper">
                            <input type="checkbox" class="task-checkbox" ${selectedTaskIds.has(todo.id) ? 'checked' : ''} onchange="toggleSelection('${todo.id}')">
                        </div>
                    `;
                }

                const profColor = getActiveProfileColor();
                const profColorBg = hexToRgba(profColor, 0.12);

                let projectTagHtml = todo.project 
                    ? `<div style="font-size: 0.75rem; color: ${profColor}; margin-top: 5px; font-weight: bold; background: ${profColorBg}; display: inline-block; padding: 2px 6px; border-radius: 4px; border: 1px solid ${hexToRgba(profColor, 0.25)};"><i class="fa-solid fa-tag"></i> ${escapeHtml(todo.project)}</div>` 
                    : '';

                let ownerTagHtml = '';
                if (todo._ownerName) {
                    const oc = todo._ownerColor || '#007aff';
                    ownerTagHtml = `<div class="pending-owner-tag" style="color: ${oc}; background: ${hexToRgba(oc, 0.12)}; border: 1px solid ${hexToRgba(oc, 0.25)};"><i class="fa-solid fa-circle-user"></i> ${escapeHtml(todo._ownerName)}</div>`;
                }

                let tagColorMap = {
                    'FIX': 'var(--theme-red)',
                    'FEAT': 'var(--theme-green)',
                    'BOOST': 'var(--theme-orange)'
                };
                const todoTag = todo.tag || 'FEAT';
                const tagBgColor = todoTag === 'FIX' ? 'rgba(255,59,48,0.1)' : todoTag === 'FEAT' ? 'rgba(40,205,65,0.1)' : 'rgba(255,149,0,0.1)';
                let tagHtml = `<div style="font-size: 0.7rem; color: ${tagColorMap[todoTag] || 'var(--theme-blue)'}; font-weight: bold; background: ${tagBgColor}; display: inline-block; padding: 2px 6px; border-radius: 4px; margin-right: 6px; vertical-align: middle; letter-spacing: 0.3px;">${escapeHtml(todoTag)}</div>`;

                // Indicator for tasks spawned by a recurring series
                let recurringBadgeHtml = '';
                if (todo.recurringId) {
                    const def = (recurringTasks || []).find(d => d.id === todo.recurringId);
                    const freq = def ? (def.frequency || 'daily') : '';
                    const freqText = freq ? ` ${freq.charAt(0).toUpperCase()}${freq.slice(1)}` : '';
                    recurringBadgeHtml = `<div class="recurring-badge" title="Repeats${freqText}"><i class="fa-solid fa-arrows-rotate"></i>${freqText}</div>`;
                }

                // Due date badge
                let dueDateBadgeHtml = '';
                if (todo.dueDate) {
                    const dueDateInfo = getDueDateStatus(todo.dueDate);
                    if (dueDateInfo) {
                        dueDateBadgeHtml = `<div class="due-date-badge ${dueDateInfo.status}" title="${dueDateInfo.text}"><i class="fa-solid fa-calendar-days"></i> ${dueDateInfo.text}</div>`;
                    }
                }

                el.innerHTML = `
                    ${checkboxHtml}
                    <div class="todo-number">${displayIndex}</div>
                    <div class="priority-badge ${priorityLabel}"></div>
                    <div class="todo-text">
                        ${tagHtml}${recurringBadgeHtml}${dueDateBadgeHtml}${escapeHtml(todo.text)}
                        ${projectTagHtml}
                        ${ownerTagHtml}
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 5px;">
                        <div class="actions">${actionsHtml}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted); opacity: 0.6;">${timeStampHtml}</div>
                    </div>
                `;

                // Clicking anywhere on a completed card toggles selection
                if (todo.status === 'completed') {
                    el.style.cursor = 'pointer';
                    el.addEventListener('click', (e) => {
                        // Don't trigger when clicking buttons or the checkbox itself
                        if (e.target.closest('button') || e.target.closest('input')) return;
                        toggleSelection(todo.id);
                    });
                }

                listSection.appendChild(el);

            });

            if (totalPages > 1) {
                const paginationEl = document.createElement('div');
                paginationEl.className = 'pagination-controls';
                paginationEl.innerHTML = `
                    <button class="page-btn" onclick="changePage(-1)" ${currentPage === 1 ? 'disabled' : ''}>
                        <i class="fa-solid fa-chevron-left"></i> Prev
                    </button>
                    <span class="page-info">Page ${currentPage} of ${totalPages}</span>
                    <button class="page-btn" onclick="changePage(1)" ${currentPage === totalPages ? 'disabled' : ''}>
                        Next <i class="fa-solid fa-chevron-right"></i>
                    </button>
                `;
                listSection.appendChild(paginationEl);
            }
        }
    }

    // Update border color based on tab
    if (currentTab === 'normal') appContainer.style.borderTopColor = 'var(--theme-red)';
    if (currentTab === 'pending') appContainer.style.borderTopColor = 'var(--theme-orange)';
    if (currentTab === 'completed') appContainer.style.borderTopColor = 'var(--theme-green)';
    if (currentTab === 'history') appContainer.style.borderTopColor = 'var(--theme-blue)';
}

function addTodo() {
    let text = todoInput.value.trim();
    if (!text) return;

    const newTodo = {
        id: Date.now().toString(),
        text: text,
        status: 'normal',
        priority: selectedPriority,
        tag: selectedTag,
        project: selectedNewTaskProject,
        dueDate: selectedNewTaskDueDate,
        addedAt: Date.now()
    };

    todos.unshift(newTodo);
    saveTodos();
    logActivity('ADD', text);
    todoInput.value = '';
    
    // Reset due date selection
    selectedNewTaskDueDate = null;
    if (dueDateBtn) {
        dueDateBtn.style.color = '';
        dueDateBtn.style.borderColor = '';
        dueDateBtn.title = 'Set due date';
    }
    
    updateProjectDropdown();

    if(currentTab !== 'normal') {
        switchTab('normal');
    } else {
        render();
    }
}

window.changeStatus = function(id, newStatus, ownerProfileId) {
    const profId = ownerProfileId || activeProfileId;
    const arr = getTodosArrayFor(profId);
    const todo = arr.find(t => t.id === id);
    if (todo) {
        const oldStatus = todo.status;
        todo.status = newStatus;
        
        let action = 'UPDATE';
        if (newStatus === 'completed') {
            action = 'COMPLETE';
            todo.completedAt = Date.now();
        } else if (newStatus === 'pending' && oldStatus === 'normal') {
            action = 'START';
            todo.startedAt = Date.now();
        } else if (newStatus === 'normal' && oldStatus === 'pending') {
            action = 'UNDO';
            delete todo.startedAt;
        }
        
        logActivityFor(profId, action, todo.text);
        setTodosArrayFor(profId, arr);
        render();
    }
}

window.deleteTodo = function(id, ownerProfileId) {
    if (currentTab === 'archive') {
        const todo = archiveTodos.find(t => t.id === id);
        if (todo) {
            logActivity('DELETE', todo.text);
            archiveTodos = archiveTodos.filter(t => t.id !== id);
            saveArchive();
            render();
        }
    } else {
        const profId = ownerProfileId || activeProfileId;
        const arr = getTodosArrayFor(profId);
        const todo = arr.find(t => t.id === id);
        if (todo) {
            logActivityFor(profId, 'DELETE', todo.text);
            setTodosArrayFor(profId, arr.filter(t => t.id !== id));
            render();
            if (profId === activeProfileId) updateProjectDropdown();
        }
    }
}

window.restoreFromArchive = function(id, ownerProfileId) {
    const profId = ownerProfileId || activeProfileId;
    
    // Load the correct profile's archive
    let targetArchive;
    let targetTodos;
    
    if (profId === activeProfileId) {
        targetArchive = archiveTodos;
        targetTodos = todos;
    } else {
        const data = loadProfileData(profId);
        targetArchive = data.archiveTodos;
        targetTodos = data.todos;
    }
    
    const todo = targetArchive.find(t => t.id === id);
    if (todo) {
        targetArchive = targetArchive.filter(t => t.id !== id);
        todo.status = 'pending';
        todo.startedAt = Date.now();
        delete todo.completedAt;
        targetTodos.unshift(todo);
        
        // Save back to the correct profile
        if (profId === activeProfileId) {
            archiveTodos = targetArchive;
            todos = targetTodos;
            saveArchive();
            saveTodos();
        } else {
            const aKey = getProfileKey(ARCHIVE_KEY, profId);
            const sKey = getProfileKey(STORAGE_KEY, profId);
            localStorage.setItem(aKey, JSON.stringify(targetArchive));
            localStorage.setItem(sKey, JSON.stringify(targetTodos));
        }
        
        logActivityFor(profId, 'UNDO', todo.text);
        render();
        updateProjectDropdown();
    }
}

window.openEdit = function(id, ownerProfileId) {
    const profId = ownerProfileId || activeProfileId;
    const arr = getTodosArrayFor(profId);
    const todo = arr.find(t => t.id === id);
    if (todo) {
        editingId = id;
        editingTaskProfileId = profId;
        editingTaskDueDate = todo.dueDate || null;
        editText.value = todo.text;
        editTagSelect.value = todo.tag || 'FEAT';
        editProjectSelect.value = todo.project || '';
        
        // Update due date display
        if (editDueDateDisplay) {
            if (todo.dueDate) {
                const date = new Date(todo.dueDate);
                editDueDateDisplay.textContent = date.toLocaleDateString();
            } else {
                editDueDateDisplay.textContent = 'No due date';
            }
        }
        
        // Pre-select the right priority circle
        editSelectedPriority = todo.priority || 'medium';
        editPriorityDots.forEach(d => {
            d.classList.toggle('selected', d.dataset.ep === editSelectedPriority);
        });
        editModal.classList.add('show');
        setTimeout(() => editText.focus(), 50);
    }
}

window.openNoteEditor = function(id, ownerProfileId) {
    const profId = ownerProfileId || activeProfileId;
    const arr = getTodosArrayFor(profId);
    const todo = arr.find(t => t.id === id);
    if (todo) {
        editingNoteId = id;
        editingNoteProfileId = profId;
        noteEditorTextarea.value = todo.taskNote || '';
        noteModal.classList.add('show');
        setTimeout(() => noteEditorTextarea.focus(), 50);
    }
}

window.copyTodo = function(id, ownerProfileId) {
    const profId = ownerProfileId || activeProfileId;
    const sourceList = currentTab === 'archive' ? archiveTodos : getTodosArrayFor(profId);
    const todo = sourceList.find(t => t.id === id);
    if (!todo) return;

    let mark = '[]  ';
    if (todo.status === 'pending')   mark = '[?] ';
    if (todo.status === 'completed') mark = currentTab === 'archive' ? '[a] ' : '[x] ';

    const prioTag = getPriorityTag(todo.priority || 'medium');
    const tagPrefix = todo.tag ? `[${todo.tag}] ` : '';

    navigator.clipboard.writeText(`${mark}${prioTag}${tagPrefix}${todo.text}`).then(() => {
        copyToast.textContent = 'Task copied!';
        copyToast.classList.add('show');
        setTimeout(() => {
            copyToast.classList.remove('show');
            setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
        }, 1800);
    });
}

window.toggleSelection = function(id) {
    if (selectedTaskIds.has(id)) {
        selectedTaskIds.delete(id);
    } else {
        selectedTaskIds.add(id);
    }
    render();
};

window.changePage = function(delta) {
    currentPage += delta;
    render();
};

function switchTab(tabId) {
    currentTab = tabId;
    currentPage = 1;
    tabBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    render();
}

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// --- Event Listeners ---

// Add task
addBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keypress', (e) => {
    // Hitting 'Enter' inside input triggers addition
    if (e.key === 'Enter') addTodo();
});

// Sort Dropdown
sortBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sortDropdown.classList.toggle('open');
    sortBtn.classList.toggle('active');
});

sortOptions.forEach(opt => {
    opt.addEventListener('click', (e) => {
        e.stopPropagation();
        sortOptions.forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        
        currentSort = opt.dataset.sort;
        
        // Update button icon to match selected
        const iconClass = opt.querySelector('i').className;
        sortBtn.innerHTML = `<i class="${iconClass}"></i>`;
        
        sortDropdown.classList.remove('open');
        sortBtn.classList.remove('active');
        render();
    });
});

document.addEventListener('click', (e) => {
    if (!sortDropdown.contains(e.target) && e.target !== sortBtn) {
        sortDropdown.classList.remove('open');
        sortBtn.classList.remove('active');
    }
});

// Tab Switching
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// Reset Modal Logic
resetBtn.addEventListener('click', () => {
    confirmModal.classList.add('show');
});

cancelReset.addEventListener('click', () => {
    confirmModal.classList.remove('show');
});

confirmResetBtn.addEventListener('click', () => {
    todos = [];
    archiveTodos = [];
    historyLog = [];
    managedProjects = [];
    notes = [];
    selectedNewTaskProject = null;
    currentProject = null;
    saveTodos();
    saveArchive();
    saveHistory();
    saveProjects();
    saveNotes();
    updateProjectDropdown();
    updateNotesBadge();
    render();
    confirmModal.classList.remove('show');
});

// Close modals on outside click
[confirmModal, importModal, editModal, projectsModal, notesModal, profileModal].forEach(modal => {
    if (!modal) return;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('show');
            if (modal === editModal) editingId = null;
        }
    });
});

// Import Logic
importBtn.addEventListener('click', () => {
    importText.value = '';
    importModal.classList.add('show');
});

cancelImport.addEventListener('click', () => {
    importModal.classList.remove('show');
});

confirmImportBtn.addEventListener('click', () => {
    const text = importText.value.trim();
    if (!text) {
        importModal.classList.remove('show');
        return;
    }

    // Check if the imported text is a multi-account backup
    if (text.includes('=== ACCOUNT:')) {
        const sections = text.split(/(?=^=== ACCOUNT:)/m);
        let totalImportedTasks = 0;
        let totalImportedNotes = 0;

        sections.forEach(sec => {
            sec = sec.trim();
            if (!sec) return;
            const headerMatch = sec.match(/^=== ACCOUNT:\s*(.*?)\s*\[(.*?)\]\s*===/m);
            if (!headerMatch) return;

            const profName = headerMatch[1].trim();
            const profId = headerMatch[2].trim();

            let targetProf = profiles.find(p => p.id === profId);
            if (!targetProf) {
                targetProf = { id: profId, name: profName };
                profiles.push(targetProf);
                localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(profiles));
            } else if (profName && targetProf.name !== profName) {
                targetProf.name = profName;
                localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(profiles));
            }

            const targetData = (profId === activeProfileId)
                ? { todos, archiveTodos, managedProjects, notes }
                : loadProfileData(profId);

            const lines = sec.split(/\r?\n/).slice(1); // skip header line
            let inNotesSection = false;

            lines.forEach(line => {
                line = line.trim();
                if (!line) return;

                if (line === '--- NOTES ---') {
                    inNotesSection = true;
                    return;
                }

                if (inNotesSection) {
                    if (line.startsWith('[N]')) {
                        const restOfLine = line.substring(3).trim();
                        const pipeIndex = restOfLine.indexOf('|');
                        if (pipeIndex !== -1) {
                            const timestamp = parseInt(restOfLine.substring(0, pipeIndex).trim());
                            const noteText = restOfLine.substring(pipeIndex + 1).trim().replace(/\\n/g, '\n');
                            targetData.notes.push({ text: noteText, timestamp: isNaN(timestamp) ? Date.now() : timestamp });
                            totalImportedNotes++;
                        }
                    }
                    return;
                }

                if (line.startsWith('# projects:')) {
                    const projs = line.substring(11).split(',').map(s => s.trim()).filter(Boolean);
                    projs.forEach(p => {
                        if (!targetData.managedProjects.includes(p)) {
                            targetData.managedProjects.push(p);
                        }
                    });
                    targetData.managedProjects.sort();
                    return;
                }

                let status = 'normal';
                let isArchived = false;
                let taskText = line;
                let priority = 'medium';
                let tag = 'FEAT';

                if (line.startsWith('[]')) {
                    status = 'normal';
                    taskText = line.substring(2).trim();
                } else if (line.startsWith('[?]')) {
                    status = 'pending';
                    taskText = line.substring(3).trim();
                } else if (line.startsWith('[x]') || line.startsWith('[X]')) {
                    status = 'completed';
                    taskText = line.substring(3).trim();
                } else if (line.startsWith('[a]') || line.startsWith('[A]')) {
                    status = 'completed';
                    isArchived = true;
                    taskText = line.substring(3).trim();
                }

                if (taskText.startsWith('[!!!CRITICAL]')) {
                    priority = 'critical';
                    taskText = taskText.substring(13).trim();
                } else if (taskText.startsWith('[!HIGH]')) {
                    priority = 'high';
                    taskText = taskText.substring(7).trim();
                } else if (taskText.startsWith('[~MED]')) {
                    priority = 'medium';
                    taskText = taskText.substring(6).trim();
                } else if (taskText.startsWith('[LOW]')) {
                    priority = 'low';
                    taskText = taskText.substring(5).trim();
                }

                const tagMatch = taskText.match(/^\[(FIX|FEAT|BOOST)\]\s*/i);
                if (tagMatch) {
                    tag = tagMatch[1].toUpperCase();
                    taskText = taskText.substring(tagMatch[0].length).trim();
                }

                let project = null;
                const hashMatch = taskText.match(/#[\w-]+/);
                if (hashMatch) {
                    const tagProj = hashMatch[0];
                    project = tagProj;
                    taskText = taskText.replace(tagProj, '').trim();
                    if (!targetData.managedProjects.includes(tagProj)) {
                        targetData.managedProjects.push(tagProj);
                        targetData.managedProjects.sort();
                    }
                }

                // Extract due date from text (e.g. @due:2024-12-25)
                let dueDate = null;
                const dueDateMatch = taskText.match(/@due:(\d{4}-\d{2}-\d{2})/);
                if (dueDateMatch) {
                    dueDate = new Date(dueDateMatch[1]).getTime();
                    taskText = taskText.replace(dueDateMatch[0], '').trim();
                }

                if (taskText) {
                    const entry = {
                        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
                        text: taskText,
                        status,
                        priority,
                        tag,
                        project,
                        dueDate,
                        addedAt: Date.now()
                    };
                    if (isArchived) {
                        targetData.archiveTodos.unshift(entry);
                    } else {
                        targetData.todos.unshift(entry);
                    }
                    totalImportedTasks++;
                }
            });

            if (profId === activeProfileId) {
                saveTodos();
                saveArchive();
                saveProjects();
                saveNotes();
            } else {
                localStorage.setItem(getProfileKey(STORAGE_KEY, profId), JSON.stringify(targetData.todos));
                localStorage.setItem(getProfileKey(ARCHIVE_KEY, profId), JSON.stringify(targetData.archiveTodos));
                localStorage.setItem(getProfileKey(PROJECTS_KEY, profId), JSON.stringify(targetData.managedProjects));
                localStorage.setItem(getProfileKey(NOTES_KEY, profId), JSON.stringify(targetData.notes));
            }
        });

        renderProfileDropdown();
        updateProjectDropdown();
        updateNotesBadge();
        render();

        copyToast.textContent = `Restored ${totalImportedTasks} task(s) and ${totalImportedNotes} note(s) across accounts!`;
        copyToast.classList.add('show');
        setTimeout(() => {
            copyToast.classList.remove('show');
            setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
        }, 2500);

        importModal.classList.remove('show');
        return;
    }

    // Standard single-profile text import
    const lines = text.split(/\r?\n/);
    let importedCount = 0;
    let importedNotesCount = 0;
    let inNotesSection = false;

    lines.forEach(line => {
        line = line.trim();
        if (!line) return;

        // Check for notes section marker
        if (line === '--- NOTES ---') {
            inNotesSection = true;
            return;
        }

        if (inNotesSection) {
            // Parse note line: [N] timestamp | note text
            if (line.startsWith('[N]')) {
                const restOfLine = line.substring(3).trim();
                const pipeIndex = restOfLine.indexOf('|');
                if (pipeIndex !== -1) {
                    const timestamp = parseInt(restOfLine.substring(0, pipeIndex).trim());
                    const noteText = restOfLine.substring(pipeIndex + 1).trim().replace(/\\n/g, '\n');
                    notes.push({ text: noteText, timestamp: isNaN(timestamp) ? Date.now() : timestamp });
                    importedNotesCount++;
                }
            }
            return;
        }

        // Skip projects header comment line
        if (line.startsWith('# projects:')) {
            const projs = line.substring(11).split(',').map(s => s.trim()).filter(Boolean);
            projs.forEach(p => {
                if (!managedProjects.includes(p)) {
                    managedProjects.push(p);
                }
            });
            managedProjects.sort();
            return;
        }

        let status = 'normal';
        let isArchived = false;
        let taskText = line;
        let priority = 'medium';
        let tag = 'FEAT';

        // Check status mark
        if (line.startsWith('[]')) {
            status = 'normal';
            taskText = line.substring(2).trim();
        } else if (line.startsWith('[?]')) {
            status = 'pending';
            taskText = line.substring(3).trim();
        } else if (line.startsWith('[x]') || line.startsWith('[X]')) {
            status = 'completed';
            taskText = line.substring(3).trim();
        } else if (line.startsWith('[a]') || line.startsWith('[A]')) {
            status = 'completed';
            isArchived = true;
            taskText = line.substring(3).trim();
        }

        // Check for priority tag in the remaining text
        if (taskText.startsWith('[!!!CRITICAL]')) {
            priority = 'critical';
            taskText = taskText.substring(13).trim();
        } else if (taskText.startsWith('[!HIGH]')) {
            priority = 'high';
            taskText = taskText.substring(7).trim();
        } else if (taskText.startsWith('[~MED]')) {
            priority = 'medium';
            taskText = taskText.substring(6).trim();
        } else if (taskText.startsWith('[LOW]')) {
            priority = 'low';
            taskText = taskText.substring(5).trim();
        }

        // Check for task tag [FIX] [FEAT] [BOOST]
        const tagMatch = taskText.match(/^\[(FIX|FEAT|BOOST)\]\s*/i);
        if (tagMatch) {
            tag = tagMatch[1].toUpperCase();
            taskText = taskText.substring(tagMatch[0].length).trim();
        }

        // Extract project tag from text (e.g. #eonlearn)
        // Auto-creates the project if it doesn't exist yet
        let project = null;
        const hashMatch = taskText.match(/#[\w-]+/);
        if (hashMatch) {
            const tagProj = hashMatch[0];
            project = tagProj;
            taskText = taskText.replace(tagProj, '').trim();
            if (!managedProjects.includes(tagProj)) {
                managedProjects.push(tagProj);
                managedProjects.sort();
            }
        }

        // Extract due date from text (e.g. @due:2024-12-25)
        let dueDate = null;
        const dueDateMatch = taskText.match(/@due:(\d{4}-\d{2}-\d{2})/);
        if (dueDateMatch) {
            dueDate = new Date(dueDateMatch[1]).getTime();
            taskText = taskText.replace(dueDateMatch[0], '').trim();
        }

        if (taskText) {
            const entry = {
                id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
                text: taskText,
                status,
                priority,
                tag,
                project,
                dueDate,
                addedAt: Date.now()
            };
            if (isArchived) {
                archiveTodos.unshift(entry);
            } else {
                todos.unshift(entry);
            }
            importedCount++;
        }
    });

    if (importedCount > 0 || importedNotesCount > 0) {
        saveTodos();
        saveArchive();
        saveProjects();
        saveNotes();
        updateProjectDropdown();
        updateNotesBadge();
        render();
        const parts = [];
        if (importedCount > 0) parts.push(`${importedCount} task(s)`);
        if (importedNotesCount > 0) parts.push(`${importedNotesCount} note(s)`);
        copyToast.textContent = `Imported ${parts.join(' and ')}!`;
        copyToast.classList.add('show');
        setTimeout(() => {
            copyToast.classList.remove('show');
            setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
        }, 2000);
    }

    importModal.classList.remove('show');
});

// Copy Logic (All Tasks + Archive from ALL accounts)
copyBtn.addEventListener('click', () => {
    let exportSections = [];

    profiles.forEach(prof => {
        const data = (prof.id === activeProfileId) 
            ? { todos, archiveTodos, managedProjects, notes }
            : loadProfileData(prof.id);

        const pArchiveIds = new Set(data.archiveTodos.map(t => t.id));
        const pAllTodos = [...data.todos, ...data.archiveTodos];

        // Sort: normal → pending → completed → archived
        pAllTodos.sort((a, b) => {
            const order = { 'normal': 1, 'pending': 2, 'completed': 3 };
            const aOrder = pArchiveIds.has(a.id) ? 4 : (order[a.status] || 0);
            const bOrder = pArchiveIds.has(b.id) ? 4 : (order[b.status] || 0);
            return aOrder - bOrder;
        });

        const lines = pAllTodos.map(t => {
            let mark = '[]  ';
            if (t.status === 'pending')   mark = '[?] ';
            if (t.status === 'completed') mark = pArchiveIds.has(t.id) ? '[a] ' : '[x] ';
            const prioTag = getPriorityTag(t.priority || 'medium');
            const proj = t.project ? ` ${t.project}` : '';
            const tagPrefix = t.tag ? `[${t.tag}] ` : '';
            const dueDate = t.dueDate ? ` @due:${new Date(t.dueDate).toISOString().split('T')[0]}` : '';
            return `${mark}${prioTag}${tagPrefix}${t.text}${proj}${dueDate}`;
        });

        let profSection = `=== ACCOUNT: ${prof.name} [${prof.id}] ===\n`;
        // Always include projects, even if empty or unused
        profSection += `# projects: ${data.managedProjects.length > 0 ? data.managedProjects.join(', ') : '(none)'}\n\n`;
        if (lines.length > 0) {
            profSection += lines.join('\n');
        } else {
            profSection += '(no tasks)';
        }

        if (data.notes.length > 0) {
            profSection += '\n\n--- NOTES ---\n';
            data.notes.forEach(note => {
                const noteText = note.text.replace(/\n/g, '\\n');
                profSection += `[N] ${note.timestamp} | ${noteText}\n`;
            });
        }

        exportSections.push(profSection);
    });

    const fullContent = exportSections.join('\n\n\n');

    navigator.clipboard.writeText(fullContent).then(() => {
        copyToast.textContent = 'Copied all accounts to clipboard!';
        copyToast.classList.add('show');
        setTimeout(() => { 
            copyToast.classList.remove('show'); 
            setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
        }, 2000);
    }).catch(err => { console.error('Failed to copy: ', err); });
});

// Edit Logic
cancelEdit.addEventListener('click', () => {
    editModal.classList.remove('show');
    editingId = null;
    editingTaskProfileId = null;
});

confirmEdit.addEventListener('click', () => {
    const text = editText.value.trim();
    if (!text || !editingId) return;

    const profId = editingTaskProfileId || activeProfileId;
    const arr = getTodosArrayFor(profId);
    const todo = arr.find(t => t.id === editingId);
    if (todo) {
        logActivityFor(profId, 'EDIT', `"${todo.text}" â†’ "${text}"`);
        todo.text = text;
        todo.priority = editSelectedPriority;
        todo.tag = editTagSelect.value || 'FEAT';
        todo.project = editProjectSelect.value || null;
        todo.dueDate = editingTaskDueDate;
        setTodosArrayFor(profId, arr);
        render();
    }
    editModal.classList.remove('show');
    editingId = null;
    editingTaskProfileId = null;
    editingTaskDueDate = null;
});

// Edit due date button
if (editDueDateBtn) {
    editDueDateBtn.addEventListener('click', () => {
        openDatePicker(editingTaskDueDate, (timestamp) => {
            editingTaskDueDate = timestamp;
            if (editDueDateDisplay) {
                if (timestamp) {
                    const date = new Date(timestamp);
                    editDueDateDisplay.textContent = date.toLocaleDateString();
                } else {
                    editDueDateDisplay.textContent = 'No due date';
                }
            }
        });
    });
}

// Task Note Editor Logic
cancelNote.addEventListener('click', () => {
    noteModal.classList.remove('show');
    editingNoteId = null;
    editingNoteProfileId = null;
});

confirmNote.addEventListener('click', () => {
    if (!editingNoteId) return;

    const profId = editingNoteProfileId || activeProfileId;
    const arr = getTodosArrayFor(profId);
    const todo = arr.find(t => t.id === editingNoteId);
    if (todo) {
        const noteText = noteEditorTextarea.value.trim();
        const prevNote = todo.taskNote;
        todo.taskNote = noteText || null; // Store null if empty
        
        if (!prevNote && noteText) {
            logActivityFor(profId, 'NOTE', `Added note to "${todo.text}"`);
        } else if (prevNote && !noteText) {
            logActivityFor(profId, 'NOTE', `Removed note from "${todo.text}"`);
        } else if (prevNote && noteText) {
            logActivityFor(profId, 'NOTE', `Updated note for "${todo.text}"`);
        }
        
        setTodosArrayFor(profId, arr);
        render();
    }
    noteModal.classList.remove('show');
    editingNoteId = null;
    editingNoteProfileId = null;
});

// Priority dot click logic (input row)
priorityDots.forEach(dot => {
    dot.addEventListener('click', () => {
        selectedPriority = dot.dataset.p;
        priorityDots.forEach(d => d.classList.remove('selected'));
        dot.classList.add('selected');
    });
});

// Tag select change logic (input row)
if (tagSelect) {
    const applyTagColor = () => {
        const val = tagSelect.value;
        if (val === 'FIX') {
            tagSelect.style.color = 'var(--theme-red)';
            tagSelect.style.borderColor = 'rgba(255,59,48,0.4)';
        } else if (val === 'FEAT') {
            tagSelect.style.color = 'var(--theme-green)';
            tagSelect.style.borderColor = 'rgba(40,205,65,0.4)';
        } else if (val === 'BOOST') {
            tagSelect.style.color = 'var(--theme-orange)';
            tagSelect.style.borderColor = 'rgba(255,149,0,0.4)';
        } else {
            tagSelect.style.color = '';
            tagSelect.style.borderColor = '';
        }
    };
    applyTagColor();
    tagSelect.addEventListener('change', () => {
        selectedTag = tagSelect.value;
        applyTagColor();
    });
}

// Due date button (input row)
if (dueDateBtn) {
    dueDateBtn.addEventListener('click', () => {
        openDatePicker(selectedNewTaskDueDate, (timestamp) => {
            selectedNewTaskDueDate = timestamp;
            if (timestamp) {
                dueDateBtn.style.color = 'var(--theme-blue)';
                dueDateBtn.style.borderColor = 'var(--theme-blue)';
                const date = new Date(timestamp);
                dueDateBtn.title = `Due: ${date.toLocaleDateString()}`;
            } else {
                dueDateBtn.style.color = '';
                dueDateBtn.style.borderColor = '';
                dueDateBtn.title = 'Set due date';
            }
        });
    });
}

// Priority dot click logic (edit modal)
editPriorityDots.forEach(dot => {
    dot.addEventListener('click', () => {
        editSelectedPriority = dot.dataset.ep;
        editPriorityDots.forEach(d => d.classList.remove('selected'));
        dot.classList.add('selected');
    });
});

// Search functionality
searchToggleBtn.addEventListener('click', () => {
    searchVisible = !searchVisible;
    if (searchVisible) {
        searchSection.style.display = 'flex';
        searchToggleBtn.classList.add('active');
        setTimeout(() => searchInput.focus(), 100);
    } else {
        searchSection.style.display = 'none';
        searchToggleBtn.classList.remove('active');
        searchQuery = '';
        searchInput.value = '';
        render();
    }
});

searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    currentPage = 1;
    render();
});

clearSearchBtn.addEventListener('click', () => {
    searchQuery = '';
    searchInput.value = '';
    searchInput.focus();
    currentPage = 1;
    render();
});

// Backup Data (Exports all accounts / workspaces)
const backupBtn = document.getElementById('backupBtn');
if (backupBtn) {
    backupBtn.addEventListener('click', () => {
        let exportSections = [];

        profiles.forEach(prof => {
            const data = (prof.id === activeProfileId) 
                ? { todos, archiveTodos, managedProjects, notes }
                : loadProfileData(prof.id);

            console.log(`[Backup Debug] Account: ${prof.name}, Projects:`, data.managedProjects);

            const pArchiveIds = new Set(data.archiveTodos.map(t => t.id));
            const pAllTodos = [...data.todos, ...data.archiveTodos];

            // Sort: normal â†’ pending â†’ completed â†’ archived
            pAllTodos.sort((a, b) => {
                const order = { 'normal': 1, 'pending': 2, 'completed': 3 };
                const aOrder = pArchiveIds.has(a.id) ? 4 : (order[a.status] || 0);
                const bOrder = pArchiveIds.has(b.id) ? 4 : (order[b.status] || 0);
                return aOrder - bOrder;
            });

            const lines = pAllTodos.map(t => {
                let mark = '[]  ';
                if (t.status === 'pending')   mark = '[?] ';
                if (t.status === 'completed') mark = pArchiveIds.has(t.id) ? '[a] ' : '[x] ';
                const prioTag = getPriorityTag(t.priority || 'medium');
                const proj = t.project ? ` ${t.project}` : '';
                const tagPrefix = t.tag ? `[${t.tag}] ` : '';
                const dueDate = t.dueDate ? ` @due:${new Date(t.dueDate).toISOString().split('T')[0]}` : '';
                return `${mark}${prioTag}${tagPrefix}${t.text}${proj}${dueDate}`;
            });

            let profSection = `=== ACCOUNT: ${prof.name} [${prof.id}] ===\n`;
            // Always export projects, even if empty or unused
            profSection += `# projects: ${data.managedProjects.length > 0 ? data.managedProjects.join(', ') : '(none)'}\n\n`;
            if (lines.length > 0) {
                profSection += lines.join('\n');
            } else {
                profSection += '(no tasks)';
            }

            if (data.notes.length > 0) {
                profSection += '\n\n--- NOTES ---\n';
                data.notes.forEach(note => {
                    const noteText = note.text.replace(/\n/g, '\\n');
                    profSection += `[N] ${note.timestamp} | ${noteText}\n`;
                });
            }

            exportSections.push(profSection);
        });

        const fullContent = exportSections.join('\n\n\n');
        const blob = new Blob([fullContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const d = new Date();
        a.download = `prism-tasks-backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        copyToast.textContent = 'Backup downloaded for all accounts!';
        copyToast.classList.add('show');
        setTimeout(() => {
            copyToast.classList.remove('show');
            setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
        }, 2000);
    });
}


// Project assign button (# button) â€” picks project for the NEXT new task
const projectBtn = document.getElementById('projectBtn');
const projectDropdown = document.getElementById('projectDropdown');

if (projectBtn && projectDropdown) {
    projectBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        projectDropdown.classList.toggle('open');
        projectBtn.classList.toggle('active');
    });

    document.addEventListener('click', (e) => {
        if (!projectDropdown.contains(e.target) && e.target !== projectBtn) {
            projectDropdown.classList.remove('open');
            projectBtn.classList.remove('active');
        }
    });
}

function updateFilterProjectList() {
    const filterList = document.getElementById('filterProjectList');
    if (!filterList) return;

    let html = `<button class="sort-option ${currentProject === null ? 'selected' : ''}" data-filter="all"><i class="fa-solid fa-list"></i> All Projects</button>`;
    html += `<button class="sort-option ${currentProject === 'none' ? 'selected' : ''}" data-filter="none"><i class="fa-solid fa-ban"></i> No Project</button>`;
    managedProjects.forEach(p => {
        html += `<button class="sort-option ${currentProject === p ? 'selected' : ''}" data-filter="${escapeAttr(p)}"><i class="fa-solid fa-hashtag"></i> ${escapeHtml(p)}</button>`;
    });
    filterList.innerHTML = html;

    filterList.querySelectorAll('.sort-option[data-filter]').forEach(opt => {
        opt.addEventListener('click', (e) => {
            e.stopPropagation();
            const val = opt.dataset.filter;
            currentProject = val === 'all' ? null : val;
            currentPage = 1;
            // update selected highlight
            filterList.querySelectorAll('.sort-option[data-filter]').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            sortDropdown.classList.remove('open');
            sortBtn.classList.remove('active');
            // Highlight sort btn if project filtered
            sortBtn.style.color = currentProject !== null ? 'var(--theme-green)' : '';
            sortBtn.style.borderColor = currentProject !== null ? 'var(--theme-green)' : '';
            render();
        });
    });
}

function escapeAttr(str) {
    return str.replace(/"/g, '&quot;');
}

function renderManagedProjects() {
    projectList.innerHTML = '';
    if (managedProjects.length === 0) {
        projectList.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 10px;">No projects yet.</div>';
        return;
    }

    managedProjects.forEach(proj => {
        const item = document.createElement('div');
        item.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 8px; border-bottom: 1px solid var(--border-color);';
        
        const nameSpan = document.createElement('span');
        nameSpan.textContent = proj;
        
        const actions = document.createElement('div');
        
        const deleteBtn = document.createElement('button');
        deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
        deleteBtn.style.cssText = 'background: none; border: none; color: var(--theme-red); cursor: pointer; padding: 5px; margin-left: 10px;';
        deleteBtn.addEventListener('click', () => {
            managedProjects = managedProjects.filter(p => p !== proj);
            if (currentProject === proj) {
                currentProject = null; // reset filter if deleted
                render();
            }
            saveProjects();
            renderManagedProjects();
            updateProjectDropdown();
        });
        
        actions.appendChild(deleteBtn);
        item.appendChild(nameSpan);
        item.appendChild(actions);
        projectList.appendChild(item);
    });
}

if (manageProjectsBtn) {
    manageProjectsBtn.addEventListener('click', () => {
        renderManagedProjects();
        newProjectInput.value = '#';
        projectsModal.classList.add('show');
        setTimeout(() => newProjectInput.focus(), 100);
    });
}

if (closeProjectsModal) {
    closeProjectsModal.addEventListener('click', () => {
        projectsModal.classList.remove('show');
    });
}

if (addProjectBtn) {
    addProjectBtn.addEventListener('click', () => {
        let val = newProjectInput.value.trim();
        if (!val) return;
        
        // Auto add # prefix if missing
        if (!val.startsWith('#')) {
            val = '#' + val;
        }
        
        if (!managedProjects.includes(val)) {
            managedProjects.push(val);
            managedProjects.sort();
            saveProjects();
            renderManagedProjects();
            updateProjectDropdown();
        }
        newProjectInput.value = '#';
        newProjectInput.focus();
    });
    
    newProjectInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addProjectBtn.click();
    });
}

function updateNotesBadge() {
    if (!notesBadge) return;
    const count = notes.length;
    if (count > 0) {
        notesBadge.style.display = 'flex';
        notesBadge.textContent = count > 9 ? '9+' : count.toString();
    } else {
        notesBadge.style.display = 'none';
    }
}

function renderNotes() {
    if (!notesList) return;
    updateNotesBadge();
    notesList.innerHTML = '';
    if (notes.length === 0) {
        notesList.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 10px;">No notes yet.</div>';
        return;
    }

    notes.forEach((note, index) => {
        const item = document.createElement('div');
        item.style.cssText = 'padding: 10px; border-bottom: 1px solid var(--border-color); margin-bottom: 5px; background: #2a2a2a; border-radius: 8px; position: relative;';
        
        const text = document.createElement('div');
        text.style.cssText = 'color: var(--text-main); font-size: 0.9rem; margin-bottom: 5px; white-space: pre-wrap; word-break: break-word;';
        text.textContent = note.text;
        
        const meta = document.createElement('div');
        meta.style.cssText = 'font-size: 0.75rem; color: var(--text-muted);';
        meta.textContent = formatTimeAgo(note.timestamp);

        const actions = document.createElement('div');
        actions.style.cssText = 'position: absolute; top: 10px; right: 10px; display: flex; gap: 5px;';

        const copyBtn = document.createElement('button');
        copyBtn.innerHTML = '<i class="fa-solid fa-copy"></i>';
        copyBtn.style.cssText = 'background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 5px; transition: color 0.2s ease;';
        copyBtn.title = 'Copy note';
        copyBtn.addEventListener('mouseenter', () => { copyBtn.style.color = 'var(--theme-yellow)'; });
        copyBtn.addEventListener('mouseleave', () => { copyBtn.style.color = 'var(--text-muted)'; });
        copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(note.text).then(() => {
                const originalHtml = copyBtn.innerHTML;
                copyBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
                copyBtn.style.color = 'var(--theme-green)';
                copyToast.textContent = 'Note copied!';
                copyToast.classList.add('show');
                setTimeout(() => {
                    if (document.body.contains(copyBtn)) {
                        copyBtn.innerHTML = originalHtml;
                        copyBtn.style.color = 'var(--text-muted)';
                    }
                    copyToast.classList.remove('show');
                    setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
                }, 1500);
            });
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
        deleteBtn.style.cssText = 'background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 5px; transition: color 0.2s ease;';
        deleteBtn.title = 'Delete note';
        deleteBtn.addEventListener('mouseenter', () => { deleteBtn.style.color = 'var(--theme-red)'; });
        deleteBtn.addEventListener('mouseleave', () => { deleteBtn.style.color = 'var(--text-muted)'; });
        deleteBtn.addEventListener('click', () => {
            notes.splice(index, 1);
            saveNotes();
            renderNotes();
            updateNotesBadge();
        });

        const editBtn = document.createElement('button');
        editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
        editBtn.style.cssText = 'background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 5px; transition: color 0.2s ease;';
        editBtn.title = 'Edit note';
        editBtn.addEventListener('mouseenter', () => { editBtn.style.color = 'var(--theme-blue)'; });
        editBtn.addEventListener('mouseleave', () => { editBtn.style.color = 'var(--text-muted)'; });
        editBtn.addEventListener('click', () => {
            const ta = document.createElement('textarea');
            ta.value = note.text;
            ta.rows = 3;
            ta.style.cssText = 'width: 100%; background: #1e1e1e; color: var(--text-main); border: 1px solid var(--theme-blue); border-radius: 6px; padding: 8px; font-family: "Space Mono", monospace; font-size: 0.85rem; outline: none; box-sizing: border-box; margin-top: 24px; resize: vertical;';
            const btnRow = document.createElement('div');
            btnRow.style.cssText = 'display: flex; gap: 6px; margin-top: 6px;';
            const saveEdit = document.createElement('button');
            saveEdit.textContent = 'Save';
            saveEdit.style.cssText = 'background: var(--theme-blue); color: #fff; border: none; border-radius: 5px; padding: 4px 10px; font-family: "Space Mono", monospace; font-size: 0.75rem; cursor: pointer;';
            const cancelEdit = document.createElement('button');
            cancelEdit.textContent = 'Cancel';
            cancelEdit.style.cssText = 'background: #333; color: var(--text-muted); border: none; border-radius: 5px; padding: 4px 10px; font-family: "Space Mono", monospace; font-size: 0.75rem; cursor: pointer;';
            saveEdit.addEventListener('click', () => {
                const val = ta.value.trim();
                if (val) {
                    notes[index].text = val;
                    saveNotes();
                }
                renderNotes();
            });
            cancelEdit.addEventListener('click', () => renderNotes());
            btnRow.appendChild(saveEdit);
            btnRow.appendChild(cancelEdit);
            text.replaceWith(ta);
            ta.after(btnRow);
            ta.focus();
        });

        actions.appendChild(editBtn);
        actions.appendChild(copyBtn);
        actions.appendChild(deleteBtn);
        item.appendChild(text);
        item.appendChild(meta);
        item.appendChild(actions);
        notesList.appendChild(item);
    });
}

if (notesBtn) {
    notesBtn.addEventListener('click', () => {
        renderNotes();
        newNoteText.value = '';
        notesModal.classList.add('show');
        setTimeout(() => newNoteText.focus(), 100);
    });
}

if (closeNotesModal) {
    closeNotesModal.addEventListener('click', () => {
        notesModal.classList.remove('show');
    });
}

if (addNoteBtn) {
    addNoteBtn.addEventListener('click', () => {
        const text = newNoteText.value.trim();
        if (!text) return;
        notes.unshift({ text, timestamp: Date.now() });
        saveNotes();
        renderNotes();
        updateNotesBadge();
        newNoteText.value = '';
        newNoteText.focus();
    });
}

// â”€â”€ Recurring tasks modal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function populateRecurringProjectSelect() {
    if (!recurringProjectSelect) return;
    let html = `<option value="">No Project</option>`;
    managedProjects.forEach(p => {
        html += `<option value="${escapeAttr(p)}">${escapeHtml(p)}</option>`;
    });
    recurringProjectSelect.innerHTML = html;
}

function renderRecurringList() {
    if (!recurringList) return;
    if (!recurringTasks || recurringTasks.length === 0) {
        recurringList.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 10px;">No recurring tasks yet.</div>';
        return;
    }

    recurringList.innerHTML = '';
    recurringTasks.forEach(def => {
        const item = document.createElement('div');
        item.className = 'recurring-item';

        const left = document.createElement('div');
        left.style.cssText = 'min-width: 0;';

        const title = document.createElement('div');
        title.style.cssText = 'color: var(--text-main); font-size: 0.9rem; word-break: break-word;';
        title.textContent = def.text;

        const freqLabel = (def.frequency || 'daily').charAt(0).toUpperCase() + (def.frequency || 'daily').slice(1);
        const meta = document.createElement('div');
        meta.className = 'recurring-item-meta';
        meta.innerHTML = `<i class="fa-solid fa-arrows-rotate"></i>${freqLabel} Â· ${escapeHtml(def.tag || 'FEAT')}`;

        left.appendChild(title);
        left.appendChild(meta);

        const delBtn = document.createElement('button');
        delBtn.className = 'recurring-del-btn';
        delBtn.title = 'Stop recurring';
        delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
        delBtn.addEventListener('click', () => {
            recurringTasks = recurringTasks.filter(d => d.id !== def.id);
            saveRecurring();
            renderRecurringList();
            copyToast.textContent = 'Recurring task stopped';
            copyToast.classList.add('show');
            setTimeout(() => {
                copyToast.classList.remove('show');
                setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
            }, 1500);
        });

        item.appendChild(left);
        item.appendChild(delBtn);
        recurringList.appendChild(item);
    });
}

function addRecurringTask() {
    if (!recurringTextInput) return;
    const text = recurringTextInput.value.trim();
    if (!text) return;

    const def = {
        id: 'r' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
        text,
        frequency: recurringFreqSelect ? recurringFreqSelect.value : 'weekly',
        priority: recurringSelectedPriority,
        tag: recurringTagSelect ? recurringTagSelect.value || 'FEAT' : 'FEAT',
        project: recurringProjectSelect ? recurringProjectSelect.value || null : null,
        createdAt: Date.now()
    };

    recurringTasks.push(def);
    saveRecurring();
    generateRecurringInstances();

    recurringTextInput.value = '';
    recurringTextInput.focus();
    renderRecurringList();

    if (currentTab !== 'normal') switchTab('normal');
    else render();

    copyToast.textContent = 'Recurring task added';
    copyToast.classList.add('show');
    setTimeout(() => {
        copyToast.classList.remove('show');
        setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
    }, 1500);
}

if (recurringPriorityDots) {
    recurringPriorityDots.forEach(dot => {
        dot.addEventListener('click', () => {
            recurringSelectedPriority = dot.dataset.ep;
            recurringPriorityDots.forEach(d => d.classList.remove('selected'));
            dot.classList.add('selected');
        });
    });
}

if (recurringBtn) {
    recurringBtn.addEventListener('click', () => {
        populateRecurringProjectSelect();
        renderRecurringList();
        recurringTextInput.value = '';
        recurringModal.classList.add('show');
        setTimeout(() => recurringTextInput.focus(), 100);
    });
}

if (closeRecurringModal) {
    closeRecurringModal.addEventListener('click', () => {
        recurringModal.classList.remove('show');
    });
}

if (addRecurringBtn) {
    addRecurringBtn.addEventListener('click', addRecurringTask);
}

if (recurringTextInput) {
    recurringTextInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addRecurringTask();
    });
}

function updateProjectDropdown() {
    if (!projectDropdown) return;
    
    // # dropdown: assign project to NEXT new task
    let html = `<button class="new-project-option ${selectedNewTaskProject === null ? 'selected' : ''}" data-project="none"><i class="fa-solid fa-ban"></i> No Project</button>`;
    managedProjects.forEach(p => {
        html += `<button class="new-project-option ${selectedNewTaskProject === p ? 'selected' : ''}" data-project="${escapeAttr(p)}"><i class="fa-solid fa-hashtag"></i> ${escapeHtml(p)}</button>`;
    });

    projectDropdown.innerHTML = html;

    // Update edit project select
    let selectHtml = `<option value="">No Project</option>`;
    managedProjects.forEach(p => {
        selectHtml += `<option value="${p}">${p}</option>`;
    });
    if (editProjectSelect) editProjectSelect.innerHTML = selectHtml;

    // Wire up # dropdown clicks
    projectDropdown.querySelectorAll('.new-project-option').forEach(opt => {
        opt.addEventListener('click', (e) => {
            e.stopPropagation();
            const val = opt.dataset.project;
            selectedNewTaskProject = val === 'none' ? null : val;
            projectDropdown.querySelectorAll('.new-project-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            projectDropdown.classList.remove('open');
            if (projectBtn) projectBtn.classList.remove('active');
            // Tint # button green when a project is selected
            if (projectBtn) {
                projectBtn.style.color = selectedNewTaskProject ? 'var(--theme-blue)' : '';
                projectBtn.style.borderColor = selectedNewTaskProject ? 'var(--theme-blue)' : '';
                projectBtn.title = selectedNewTaskProject ? `New tasks â†’ ${selectedNewTaskProject}` : 'Assign Project to New Task';
            }
        });
    });

    // Also update the sort dropdown's project filter list
    updateFilterProjectList();
};

const PROFILE_COLORS = [
    { name: 'Blue', hex: '#007aff' },
    { name: 'Red', hex: '#ff3b30' },
    { name: 'Orange', hex: '#ff9500' },
    { name: 'Yellow', hex: '#ffcc00' },
    { name: 'Green', hex: '#28cd41' },
    { name: 'Indigo', hex: '#5856d6' },
    { name: 'Purple', hex: '#af52de' },
    { name: 'Pink', hex: '#ff2d55' },
    { name: 'Teal', hex: '#30b0c7' },
    { name: 'Mint', hex: '#00c7be' },
    { name: 'Cyan', hex: '#32ade6' },
    { name: 'Gray', hex: '#8e8e93' }
];

function getActiveProfile() {
    return profiles.find(p => p.id === activeProfileId) || profiles[0];
}

function getActiveProfileColor() {
    const prof = getActiveProfile();
    return prof && prof.color ? prof.color : '#007aff';
}

function hexToRgba(hex, alpha) {
    hex = hex.replace('#', '');
    if (hex.length === 3) {
        hex = hex.split('').map(c => c + c).join('');
    }
    const r = parseInt(hex.substring(0, 2), 16) || 0;
    const g = parseInt(hex.substring(2, 4), 16) || 0;
    const b = parseInt(hex.substring(4, 6), 16) || 0;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function updateProfileHeader() {
    const current = getActiveProfile();
    if (currentProfileName && current) {
        currentProfileName.textContent = current.name;
    }
    const color = getActiveProfileColor();
    if (profileDot) {
        profileDot.style.background = color;
    }
    if (profileColorBtn) {
        profileColorBtn.style.color = color;
        profileColorBtn.style.borderColor = hexToRgba(color, 0.4);
    }
    
    // Update task count badge
    if (taskCountBadge) {
        const totalTasks = countTotalTasks();
        if (totalTasks > 0) {
            taskCountBadge.textContent = `(${totalTasks})`;
            taskCountBadge.style.display = 'inline';
        } else {
            taskCountBadge.style.display = 'none';
        }
    }
    
    renderColorSwatches();
}

function renderColorSwatches() {
    if (!colorSwatches) return;
    const currentColor = getActiveProfileColor();
    let html = '';
    PROFILE_COLORS.forEach(c => {
        const isSel = c.hex.toLowerCase() === currentColor.toLowerCase();
        html += `<button class="color-swatch ${isSel ? 'selected' : ''}" data-color="${c.hex}" style="background-color: ${c.hex};" title="${c.name}"></button>`;
    });
    colorSwatches.innerHTML = html;

    colorSwatches.querySelectorAll('.color-swatch').forEach(swatch => {
        swatch.addEventListener('click', (e) => {
            e.stopPropagation();
            const color = swatch.dataset.color;
            const current = getActiveProfile();
            if (current) {
                current.color = color;
                localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(profiles));
                updateProfileHeader();
                renderProfileDropdown();
                render();
                if (profileColorDropdown) profileColorDropdown.classList.remove('show');
                copyToast.textContent = `Updated tag color for ${current.name}!`;
                copyToast.classList.add('show');
                setTimeout(() => {
                    copyToast.classList.remove('show');
                    setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
                }, 1500);
            }
        });
    });
}

function renderProfileDropdown() {
    if (!profileList) return;
    updateProfileHeader();

    let html = '';
    profiles.forEach(prof => {
        const isActive = prof.id === activeProfileId;
        const profColor = prof.color || '#007aff';
        const activeCount = getTodosArrayFor(prof.id).filter(t => t.status === 'normal' || t.status === 'pending').length;
        const countLabel = activeCount > 99 ? '99+' : String(activeCount);
        html += `
            <div class="profile-item ${isActive ? 'active' : ''}" data-id="${escapeAttr(prof.id)}">
                <div class="profile-item-name">
                    <span class="profile-color-dot" style="background: ${profColor}; margin-right: 2px;"></span>
                    <span>${escapeHtml(prof.name)}</span>
                    ${activeCount > 0 ? `<span class="profile-normal-badge" title="${activeCount} active task(s)">${countLabel}</span>` : ''}
                </div>
                <div class="profile-item-actions">
                    <button class="profile-icon-btn edit-prof-btn" data-id="${escapeAttr(prof.id)}" title="Rename account">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    ${profiles.length > 1 ? `
                    <button class="profile-icon-btn delete delete-prof-btn" data-id="${escapeAttr(prof.id)}" title="Delete account">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>` : ''}
                </div>
            </div>
        `;
    });
    profileList.innerHTML = html;

    // Item selection
    profileList.querySelectorAll('.profile-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (e.target.closest('.profile-item-actions')) return;
            const targetId = item.dataset.id;
            switchProfile(targetId);
            profileDropdown.classList.remove('show');
        });
    });

    // Rename buttons
    profileList.querySelectorAll('.edit-prof-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const profId = btn.dataset.id;
            const target = profiles.find(p => p.id === profId);
            if (!target) return;
            editingProfileId = profId;
            profileModalTitle.innerHTML = '<i class="fa-solid fa-pen" style="color: var(--theme-blue);"></i> Rename Account';
            profileNameInput.value = target.name;
            const profileBlockSelect = document.getElementById('profileBlockSelect');
            if (profileBlockSelect) profileBlockSelect.value = target.blockId != null ? String(target.blockId) : '';
            profileDropdown.classList.remove('show');
            profileModal.classList.add('show');
            setTimeout(() => profileNameInput.focus(), 100);
        });
    });

    // Delete buttons
    profileList.querySelectorAll('.delete-prof-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const profId = btn.dataset.id;
            const target = profiles.find(p => p.id === profId);
            if (!target) return;
            let delModal = document.getElementById('deleteProfileModal');
            if (!delModal) {
                delModal = document.createElement('div');
                delModal.id = 'deleteProfileModal';
                delModal.className = 'modal-overlay';
                delModal.innerHTML = `
                    <div class="modal-content" style="max-width:420px;text-align:left;">
                        <h3 style="margin-top:0;"><i class="fa-solid fa-trash-can" style="color:var(--theme-red);"></i> Delete Account</h3>
                        <p id="delProfMsg" style="color:var(--text-muted);font-size:0.88rem;margin:14px 0 20px;"></p>
                        <div class="modal-actions">
                            <button id="cancelDelProfBtn" class="modal-btn cancel">Cancel</button>
                            <button id="confirmDelProfBtn" class="modal-btn" style="background:var(--theme-red);color:#fff;">Delete</button>
                        </div>
                    </div>
                `;
                document.body.appendChild(delModal);
                delModal.addEventListener('click', (ev) => {
                    if (ev.target === delModal) delModal.classList.remove('show');
                });
                document.getElementById('cancelDelProfBtn').addEventListener('click', () => {
                    delModal.classList.remove('show');
                });
            }
            document.getElementById('delProfMsg').textContent = `Are you sure you want to delete "${target.name}" and all its tasks? This cannot be undone.`;
            const confirmBtn = document.getElementById('confirmDelProfBtn');
            confirmBtn.onclick = () => {
                delModal.classList.remove('show');
                deleteProfile(profId);
            };
            profileDropdown.classList.remove('show');
            delModal.classList.add('show');
        });
    });
}

function switchProfile(newProfileId) {
    if (newProfileId === activeProfileId) return;

    // Load data for the selected profile
    activeProfileId = newProfileId;
    localStorage.setItem(ACTIVE_PROFILE_KEY, activeProfileId);

    const loaded = loadProfileData(activeProfileId);
    todos = loaded.todos;
    historyLog = loaded.historyLog;
    archiveTodos = loaded.archiveTodos;
    managedProjects = loaded.managedProjects;
    notes = loaded.notes;
    recurringTasks = loaded.recurring;
    generateRecurringInstances();

    // Reset view states
    currentTab = 'normal';
    tabBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === 'normal');
    });
    selectedNewTaskProject = null;
    currentProject = null;
    currentPage = 1;
    selectedTaskIds.clear();
    searchQuery = '';
    if (searchInput) searchInput.value = '';

    renderProfileDropdown();
    updateProjectDropdown();
    updateNotesBadge();
    render();

    const curr = profiles.find(p => p.id === activeProfileId);
    copyToast.textContent = `Switched to ${curr ? curr.name : 'account'}`;
    copyToast.classList.add('show');
    setTimeout(() => {
        copyToast.classList.remove('show');
        setTimeout(() => { copyToast.textContent = 'Copied to clipboard!'; }, 300);
    }, 1500);
}

function deleteProfile(profId) {
    if (profiles.length <= 1) return;

    // Remove keys from localStorage
    localStorage.removeItem(getProfileKey(STORAGE_KEY, profId));
    localStorage.removeItem(getProfileKey(HISTORY_KEY, profId));
    localStorage.removeItem(getProfileKey(ARCHIVE_KEY, profId));
    localStorage.removeItem(getProfileKey(PROJECTS_KEY, profId));
    localStorage.removeItem(getProfileKey(NOTES_KEY, profId));
    localStorage.removeItem(getProfileKey(RECURRING_KEY, profId));

    profiles = profiles.filter(p => p.id !== profId);
    localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(profiles));

    if (activeProfileId === profId) {
        activeProfileId = profiles[0].id;
        localStorage.setItem(ACTIVE_PROFILE_KEY, activeProfileId);
        const loaded = loadProfileData(activeProfileId);
        todos = loaded.todos;
        historyLog = loaded.historyLog;
        archiveTodos = loaded.archiveTodos;
        managedProjects = loaded.managedProjects;
        notes = loaded.notes;
        recurringTasks = loaded.recurring;
    }

    renderProfileDropdown();
    updateProjectDropdown();
    updateNotesBadge();
    render();
}

if (profileSelectorBtn) {
    profileSelectorBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (profileColorDropdown) profileColorDropdown.classList.remove('show');
        const isOpening = !profileDropdown.classList.contains('show');
        if (isOpening) renderProfileDropdown(); // refresh normal-task counts
        profileDropdown.classList.toggle('show');
    });
}

if (profileColorBtn) {
    profileColorBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (profileDropdown) profileDropdown.classList.remove('show');
        profileColorDropdown.classList.toggle('show');
    });
}

document.addEventListener('click', (e) => {
    if (profileDropdown && !profileDropdown.contains(e.target) && e.target !== profileSelectorBtn && !profileSelectorBtn.contains(e.target)) {
        profileDropdown.classList.remove('show');
    }
    if (profileColorDropdown && !profileColorDropdown.contains(e.target) && e.target !== profileColorBtn && !profileColorBtn.contains(e.target)) {
        profileColorDropdown.classList.remove('show');
    }
});

if (openNewProfileModalBtn) {
    openNewProfileModalBtn.addEventListener('click', () => {
        editingProfileId = null;
        profileModalTitle.innerHTML = '<i class="fa-solid fa-circle-user" style="color: var(--theme-blue);"></i> New Account';
        profileNameInput.value = '';
        const profileBlockSelect = document.getElementById('profileBlockSelect');
        if (profileBlockSelect) profileBlockSelect.value = '';
        profileDropdown.classList.remove('show');
        profileModal.classList.add('show');
        setTimeout(() => profileNameInput.focus(), 100);
    });
}

if (cancelProfileBtn) {
    cancelProfileBtn.addEventListener('click', () => {
        profileModal.classList.remove('show');
        editingProfileId = null;
    });
}

if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', () => {
        const name = profileNameInput.value.trim();
        if (!name) return;

        const profileBlockSelect = document.getElementById('profileBlockSelect');
        const blockId = profileBlockSelect && profileBlockSelect.value !== '' ? Number(profileBlockSelect.value) : null;

        if (editingProfileId) {
            const prof = profiles.find(p => p.id === editingProfileId);
            if (prof) {
                prof.name = name;
                prof.blockId = blockId;
                localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(profiles));
            }
        } else {
            const newId = 'prof_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4);
            profiles.push({ id: newId, name, blockId });
            localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(profiles));
            switchProfile(newId);
        }

        profileModal.classList.remove('show');
        renderProfileDropdown();
    });
}

profileNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        saveProfileBtn.click();
    }
});

// ==========================================
// DATE PICKER LOGIC
// ==========================================

function openDatePicker(currentDate, callback) {
    datePickerCallback = callback;
    datePickerSelectedDate = currentDate ? new Date(currentDate) : null;
    datePickerCurrentDate = currentDate ? new Date(currentDate) : new Date();
    renderCalendar();
    datePickerModal.classList.add('show');
}

function renderCalendar() {
    if (!calendarGrid || !currentMonthYear) return;

    const year = datePickerCurrentDate.getFullYear();
    const month = datePickerCurrentDate.getMonth();

    // Update header
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    currentMonthYear.textContent = `${monthNames[month]} ${year}`;

    // Calculate calendar grid
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let html = '';

    // Previous month's trailing days
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        html += `<div class="calendar-day other-month" data-month="${month - 1}" data-day="${day}">${day}</div>`;
    }

    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        date.setHours(0, 0, 0, 0);

        let classes = ['calendar-day'];
        
        // Check if today
        if (date.getTime() === today.getTime()) {
            classes.push('today');
        }

        // Check if selected
        if (datePickerSelectedDate) {
            const selected = new Date(datePickerSelectedDate);
            selected.setHours(0, 0, 0, 0);
            if (date.getTime() === selected.getTime()) {
                classes.push('selected');
            }
        }

        // Check if past (but not today)
        if (date < today) {
            classes.push('overdue');
        }

        html += `<div class="${classes.join(' ')}" data-month="${month}" data-day="${day}">${day}</div>`;
    }

    // Next month's leading days
    const totalCells = firstDay + daysInMonth;
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let day = 1; day <= remainingCells; day++) {
        html += `<div class="calendar-day other-month" data-month="${month + 1}" data-day="${day}">${day}</div>`;
    }

    calendarGrid.innerHTML = html;

    // Add click handlers
    calendarGrid.querySelectorAll('.calendar-day:not(.other-month)').forEach(dayEl => {
        dayEl.addEventListener('click', () => {
            const day = parseInt(dayEl.dataset.day);
            const selectedDate = new Date(year, month, day);
            selectedDate.setHours(0, 0, 0, 0);
            datePickerSelectedDate = selectedDate;
            
            if (datePickerCallback) {
                datePickerCallback(selectedDate.getTime());
            }
            datePickerModal.classList.remove('show');
        });
    });
}

if (prevMonthBtn) {
    prevMonthBtn.addEventListener('click', () => {
        datePickerCurrentDate.setMonth(datePickerCurrentDate.getMonth() - 1);
        renderCalendar();
    });
}

if (nextMonthBtn) {
    nextMonthBtn.addEventListener('click', () => {
        datePickerCurrentDate.setMonth(datePickerCurrentDate.getMonth() + 1);
        renderCalendar();
    });
}

if (clearDueDateBtn) {
    clearDueDateBtn.addEventListener('click', () => {
        if (datePickerCallback) {
            datePickerCallback(null);
        }
        datePickerModal.classList.remove('show');
    });
}

if (cancelDatePickerBtn) {
    cancelDatePickerBtn.addEventListener('click', () => {
        datePickerModal.classList.remove('show');
    });
}

// Close date picker on outside click
if (datePickerModal) {
    datePickerModal.addEventListener('click', (e) => {
        if (e.target === datePickerModal) {
            datePickerModal.classList.remove('show');
        }
    });
}

// Init
generateRecurringInstances();
renderProfileDropdown();
updateProjectDropdown();
render();
updateNotesBadge();

// Re-check recurring schedules when a new period may have started
setInterval(() => { if (generateRecurringInstances()) render(); }, 60 * 1000);
window.addEventListener('focus', () => { if (generateRecurringInstances()) render(); });
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && generateRecurringInstances()) render();
});


window.moveTaskToProfile = function(taskId, targetProfileId) {
    if (!targetProfileId || targetProfileId === activeProfileId) return;
    const idx = todos.findIndex(t => String(t.id) === String(taskId));
    if (idx === -1) return;
    const [task] = todos.splice(idx, 1);
    saveTodos();

    const targetKey = getProfileKey(STORAGE_KEY, targetProfileId);
    const targetList = JSON.parse(localStorage.getItem(targetKey)) || [];
    targetList.unshift(task);
    localStorage.setItem(targetKey, JSON.stringify(targetList));
    render();
};
