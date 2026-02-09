/**
 * Routine Management App Logic
 * Handles state, LocalStorage, and UI Rendering.
 */

// --- State Management ---
const state = {
    currentViewDate: new Date(), // For Calendar Month navigation
    selectedDate: null,          // YYYY-MM-DD
    data: {}                     // { "YYYY-MM-DD": { todos: [], schedules: [] } }
};

const STORAGE_KEY = 'routine_app_data';

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderCalendar();

    // Global Event Listeners
    document.getElementById('prev-month').addEventListener('click', () => changeMonth(-1));
    document.getElementById('next-month').addEventListener('click', () => changeMonth(1));
    document.getElementById('back-to-calendar').addEventListener('click', showCalendarView);

    // To-Do Input Enter Key
    document.getElementById('new-todo-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addToDo();
    });
});

// --- Data Persistence ---
function loadData() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        state.data = JSON.parse(stored);
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function getDataForDate(dateStr) {
    if (!state.data[dateStr]) {
        state.data[dateStr] = { todos: [], schedules: [] };
    }
    return state.data[dateStr];
}

// --- View Switching ---
function showCalendarView() {
    document.getElementById('detail-view').classList.add('hidden');
    document.getElementById('calendar-view').classList.remove('hidden');
    state.selectedDate = null;
    renderCalendar(); // Re-render to update indicators if any
}

function showDetailView(dateStr) {
    state.selectedDate = dateStr;
    document.getElementById('calendar-view').classList.add('hidden');
    document.getElementById('detail-view').classList.remove('hidden');
    renderDetailHeader();
    renderToDoList();
    renderTimeTable();
}

// --- Calendar Logic ---
function changeMonth(delta) {
    state.currentViewDate.setMonth(state.currentViewDate.getMonth() + delta);
    renderCalendar();
}

function renderCalendar() {
    const year = state.currentViewDate.getFullYear();
    const month = state.currentViewDate.getMonth();

    const monthNames = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"];

    document.getElementById('current-month-year').textContent = `${monthNames[month]} ${year}`;

    const headerContainer = document.getElementById('calendar-header');
    const grid = document.getElementById('calendar-grid');

    headerContainer.innerHTML = '';
    grid.innerHTML = '';

    // Day Headers
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    days.forEach(day => {
        const el = document.createElement('div');
        el.className = 'calendar-day-header';
        el.textContent = day;
        headerContainer.appendChild(el);
    });

    // Days Generation
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Empty slots for previous month
    for (let i = 0; i < firstDay.getDay(); i++) {
        const el = document.createElement('div');
        el.className = 'calendar-day empty';
        grid.appendChild(el);
    }

    // Actual Days
    for (let d = 1; d <= lastDay.getDate(); d++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const el = document.createElement('div');
        el.className = 'calendar-day';
        el.innerHTML = `<span class="day-number">${d}</span>`;

        // Add indicator if data exists
        if (state.data[dateStr]) {
            const data = state.data[dateStr];
            if ((data.todos && data.todos.length > 0) || (data.schedules && data.schedules.length > 0)) {
                const dot = document.createElement('div');
                dot.className = 'data-dot';
                el.appendChild(dot);
            }
        }

        el.onclick = () => showDetailView(dateStr);
        grid.appendChild(el);
    }
}

// --- Detail View Logic: Header ---
function renderDetailHeader() {
    const date = new Date(state.selectedDate);
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('detail-date-title').textContent = date.toLocaleDateString('en-US', options);
}

// --- Detail View Logic: To-Do ---
function renderToDoList() {
    const list = document.getElementById('todo-list');
    list.innerHTML = '';
    const dayData = getDataForDate(state.selectedDate);

    dayData.todos.forEach((todo, index) => {
        const li = document.createElement('li');
        li.className = `todo-item ${todo.completed ? 'completed' : ''}`;

        const checkbox = document.createElement('div');
        checkbox.className = 'checkbox';
        checkbox.onclick = () => toggleToDo(index);
        if (todo.completed) checkbox.textContent = '✓';

        const text = document.createElement('span');
        text.className = 'todo-text';
        text.textContent = todo.text;

        const delBtn = document.createElement('button');
        delBtn.className = 'delete-btn';
        delBtn.textContent = '×';
        delBtn.onclick = () => deleteToDo(index);

        li.appendChild(checkbox);
        li.appendChild(text);
        li.appendChild(delBtn);
        list.appendChild(li);
    });
}

function addToDo() {
    const input = document.getElementById('new-todo-input');
    const text = input.value.trim();
    if (!text) return;

    const dayData = getDataForDate(state.selectedDate);
    dayData.todos.push({ text: text, completed: false });
    saveData();
    renderToDoList();
    input.value = '';
}

function toggleToDo(index) {
    const dayData = getDataForDate(state.selectedDate);
    dayData.todos[index].completed = !dayData.todos[index].completed;
    saveData();
    renderToDoList();
}

function deleteToDo(index) {
    const dayData = getDataForDate(state.selectedDate);
    dayData.todos.splice(index, 1);
    saveData();
    renderToDoList();
}

// --- Detail View Logic: TimeTable with Drag & Drop ---

let dragStart = null; // { hour, min }
let dragEnd = null;   // { hour, min }
let isDragging = false;

function renderTimeTable() {
    const container = document.getElementById('timetable-content');
    container.innerHTML = '';

    // reset global drag state listeners if needed (simplest is to re-attach or use delegation)
    // For this implementation, we attach to slots.

    document.body.onmouseup = () => {
        if (isDragging) finishDrag();
    };

    const dayData = getDataForDate(state.selectedDate);

    // Create 24 hours rows
    for (let i = 0; i < 24; i++) {
        // Hour Block
        const hourBlock = document.createElement('div');
        hourBlock.className = 'time-hour-block';

        // Label
        const timeLabel = document.createElement('div');
        timeLabel.className = 'time-label';
        timeLabel.textContent = `${String(i).padStart(2, '0')}:00`;

        // Grid Container (6 cols)
        const slotsContainer = document.createElement('div');
        slotsContainer.className = 'time-slots-container';
        slotsContainer.dataset.hour = i;

        // Render Slots
        for (let j = 0; j < 6; j++) {
            const minutes = j * 10;
            const slot = document.createElement('div');
            slot.className = 'time-slot-10min';
            slot.dataset.hour = i;
            slot.dataset.min = minutes;

            // Drag Events
            slot.onmousedown = (e) => startDrag(e, i, minutes);
            slot.onmouseenter = () => updateDrag(i, minutes);

            slotsContainer.appendChild(slot);
        }

        // Render Schedules (Overylays)
        // We filter schedules that belong to this hour. 
        // Note: Multi-hour spanning is complex. 
        // MVP: We assume schedules are contained within the hour OR we render them per hour row.
        // Better Approach: Render absolute blocks based on minute offsets relative to the row.

        dayData.schedules.forEach(schedule => {
            // Check if schedule overlaps with this hour
            const schedStartTotal = schedule.startHour * 60 + schedule.startMin;
            const schedEndTotal = schedStartTotal + schedule.durationMinutes;

            const hourStart = i * 60;
            const hourEnd = (i + 1) * 60;

            // Intersection
            const start = Math.max(schedStartTotal, hourStart);
            const end = Math.min(schedEndTotal, hourEnd);

            if (start < end) {
                // Determine 10-min grid positions (0 to 6)
                // e.g. 10 mins relative to hour start
                const startMinInHour = start - hourStart;
                const durationInHour = end - start;

                const colStart = (startMinInHour / 10) + 1; // Grid lines are 1-based
                const colSpan = durationInHour / 10;

                const block = document.createElement('div');
                block.className = 'schedule-block';
                block.textContent = schedule.title;
                block.title = schedule.title;

                // CSS Grid Placement
                block.style.left = `calc(${((colStart - 1) / 6) * 100}% + 2px)`;
                block.style.width = `calc(${(colSpan / 6) * 100}% - 4px)`;

                // If it continues to next hour/from prev hour, style hints?
                // For MVP, just sharp edges.

                block.onclick = (e) => {
                    e.stopPropagation();
                    if (confirm(`Delete "${schedule.title}"?`)) deleteSchedule(schedule.startHour, schedule.startMin);
                };

                slotsContainer.appendChild(block);
            }
        });

        hourBlock.appendChild(timeLabel);
        hourBlock.appendChild(slotsContainer);
        container.appendChild(hourBlock);
    }
}

// --- Drag Handlers ---

function startDrag(e, hour, min) {
    if (e.target.classList.contains('schedule-block')) return; // Don't start on blocks
    isDragging = true;
    dragStart = { hour, min };
    dragEnd = { hour, min };
    renderSelectionVisuals();
}

function updateDrag(hour, min) {
    if (!isDragging) return;
    // Constrain to same hour for simplicity in v1? 
    // Or allow multi-hour? Multi-hour is hard with scrolling rows.
    // Let's restrict drag to SAME HOUR for this Horizontal Grid implementation to ensure UI sanity.
    if (hour !== dragStart.hour) return;

    dragEnd = { hour, min };
    renderSelectionVisuals();
}

function finishDrag() {
    if (!isDragging) return;
    isDragging = false;
    clearSelectionVisuals();

    // Calculate start/end
    let sH = dragStart.hour, sM = dragStart.min;
    let eH = dragEnd.hour, eM = dragEnd.min;

    // Swap if backwards
    if (sM > eM) { [sM, eM] = [eM, sM]; }

    // Duration (add 10 to include the end slot)
    const duration = (eM - sM) + 10;

    promptAddSchedule(sH, sM, duration);
}

// --- Visuals helper ---
function renderSelectionVisuals() {
    clearSelectionVisuals();
    if (!dragStart || !dragEnd) return;

    // Find slots in range
    const hour = dragStart.hour;
    let start = Math.min(dragStart.min, dragEnd.min);
    let end = Math.max(dragStart.min, dragEnd.min);

    const container = document.querySelector(`.time-slots-container[data-hour="${hour}"]`);
    if (!container) return;

    const slots = container.querySelectorAll('.time-slot-10min');
    slots.forEach(slot => {
        const m = parseInt(slot.dataset.min);
        if (m >= start && m <= end) {
            slot.classList.add('drag-selected');
        }
    });
}

function clearSelectionVisuals() {
    document.querySelectorAll('.drag-selected').forEach(el => el.classList.remove('drag-selected'));
}

// --- CRUD ---

function promptAddSchedule(startHour, startMin, durationMinutes = 10) {
    const timeStr = `${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}`;
    const title = prompt(`[${timeStr}] Add activity (${durationMinutes} mins):`);

    if (!title) return;

    const dayData = getDataForDate(state.selectedDate);

    // Remove overlaps logic (simplified: remove any that start inside)
    // Actually, allowing overlaps is messy. Let's just push.
    // Ideally we check intersection with existing.

    dayData.schedules.push({
        startHour,
        startMin,
        durationMinutes,
        title
    });

    saveData();
    renderTimeTable();
}

function deleteSchedule(startHour, startMin) {
    const dayData = getDataForDate(state.selectedDate);
    const index = dayData.schedules.findIndex(s => s.startHour === startHour && s.startMin === startMin);
    if (index > -1) {
        dayData.schedules.splice(index, 1);
        saveData();
        renderTimeTable();
    }
}
