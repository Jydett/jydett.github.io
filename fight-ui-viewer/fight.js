// The same turn is shown in all views. IDs match game/contents/gui.
const spells = [
    { id: 126, name: 'Karcham', ap: 4, range: '1' },
    { id: 132, name: 'Chamrak', ap: 2, range: '1–4', locked: 'Carry an ally first.' },
    { id: 129, name: 'Pandatak', ap: 5, range: '2–5' },
    { id: 407, name: 'Boozer', ap: 2, range: 'Self' },
    { id: 131, name: 'Alcoholic Breath', ap: 3, range: '1', locked: 'Cast Boozer first.' },
    { id: 130, name: 'Stabilization', ap: 1, range: '0–1' },
];
const coach = [
    { id: 184, name: 'Paralysis', ap: 1, range: '0–8' },
    { id: 189, name: 'Dazzling Zipper', ap: 1, range: '0–8' },
];
const events = [
    { id: 7, name: 'Goddess Cra', info: 'Cras gain +1 range and +25% critical chance this turn.' },
    { id: 3, name: 'Goddess Sacrier', info: 'Sacriers gain 2 MP and +10% damage for one turn.' },
    { id: 20, name: 'Bifidous Activous', info: 'All fighters gain 30% resistance to all elements for one turn.' },
];
const directions = { nw: 'Northwest', ne: 'Northeast', sw: 'Southwest', se: 'Southeast' };
let facing = 'sw';

const paths = {
    chevron: '<path d="m5 9 7 7 7-7"/>',
    flag: '<path d="M5 22V4m0 1c5-6 8 4 15-1v11c-7 5-10-5-15 1z"/>',
    chat: '<path d="M21 13a5 5 0 0 1-5 5h-5l-6 4v-5a5 5 0 0 1-3-4V8a5 5 0 0 1 5-5h9a5 5 0 0 1 5 5z"/><path d="M7 9h9m-9 4h5"/>',
    tools: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
    grid: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18m6 0V3M3 9h18M3 15h18"/>',
    layers: '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    eye: '<path d="M2 12Q12-3 22 12 12 27 2 12z"/><circle cx="12" cy="12" r="3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-4v.5"/>',
    height: '<path d="M12 3v18m-5-5 5 5 5-5M7 8l5-5 5 5"/>',
    face: '<path d="M3 11 21 3l-8 18-2-8z" fill="currentColor"/>',
    diagonal: '<path d="M5 19 19 5M6 5h13v13" stroke-width="3"/>',
    book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',
    settings: '<path d="M4 8h4m4 0h8M4 16h8m4 0h4"/><circle cx="10" cy="8" r="2"/><circle cx="14" cy="16" r="2"/>',
    end: '<path d="M4 17v-2a6 6 0 0 1 6-6h10m-6-6 6 6-6 6" stroke-width="3"/>',
    heart: '<path fill="currentColor" d="M12 21 3.2 12C-2 5 7-1 12 6 17-1 26 5 20.8 12Z"/>',
    star: '<path fill="currentColor" d="m12 2 3.1 6.4 7 1-5 5 1.1 7L12 18l-6.2 3.4 1.1-7-5-5 7-1z"/>',
    boot: '<path fill="currentColor" d="M10 3h10v4h-1l-1 10 2 2-1 2H4c-4-1-2-5 0-5 6 0 7-4 7-9H9z"/><path d="M11 7h8" stroke="#142114"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';

// Positions in the 1507 × 1023 source. The HUD regions stay anchored to the
// corners and bottom independently of the camera crop on wider screens.
function original() {
    return `
        <div class="legacy timeline-art" role="img" aria-label="Fighter timeline"></div>
        <div class="legacy events-art" role="img" aria-label="Current event and next two events"></div>
        <div class="legacy dock-art" role="img" aria-label="Fighter HP, AP and MP, countdown, forfeit, end turn, melee, spells, coach spells, toolbar and chat"></div>`;
}

function timeline() {
    return `<div class="timeline" aria-label="Turn order">
        ${roster.slice(0, 4).map((fighter, i) => `
            <button class="fighter" data-fighter="${i}" title="Inspect ${fighter.name}"
                    aria-label="Inspect ${fighter.name}, ${fighter.buffs.length} active buffs">
                ${portraitOf(fighter)}
                ${fighter.buffs.length ? '<b class="buff-count" data-buffs title="View buffs">' + fighter.buffs.length + '</b>' : ''}
            </button>`).join('')}
    </div>`;
}

function eventStrip() {
    return `<div class="events" aria-label="Fight events">
        ${events.map(({ id, name }, i) => `
            <button class="event" data-detail="event-${i}" aria-label="Turn ${i + 1}, ${name}">
                <img src="assets/event-${id}.png" alt="">
                ${i ? '<b>+' + i + '</b>' : '<span><strong>' + name + '</strong>+1 range · +25% crit</span>'}
            </button>`).join('')}
    </div>`;
}

function stats() {
    return `<button class="stats" data-fighter="0" aria-label="Current fighter details" title="Inspect active fighter">
        <span class="hp" aria-label="75 HP">${icon('heart')}75</span>
        <span class="ap" aria-label="6 AP">${icon('star')}6</span>
        <span class="mp" aria-label="3 MP">${icon('boot')}3</span>
    </button>`;
}

function spellBar(hand) {
    return `<div class="spells" aria-label="Fighter spells">
        ${spells.map(({ id, name, ap, locked }, i) => `
            <button class="spell${locked ? ' locked' : ''}" data-detail="spell-${i}"
                    aria-label="${name}, ${ap} AP${locked ? ', unavailable' : ''}">
                <img src="assets/${hand ? 'spell' : 'icon'}-${id}.png" alt="">
                ${hand ? '<strong>' + name + '</strong>' : ''}
                <b class="cost">${ap}</b>
                ${locked ? icon('lock') : ''}
            </button>`).join('')}
    </div>`;
}

function coachBar() {
    return `<div class="coach" aria-label="Coach spells">
        <button class="open-coach" data-fighter="0" data-buffs aria-label="Coach, view active buffs" title="View buffs">
            <span>Coach ${icon('chevron')}</span>
        </button>
        ${coach.map(({ id, name, ap }, i) => `
            <button class="coach-card" data-detail="coach-${i}" aria-label="${name}, ${ap} AP">
                <img src="assets/spell-${id}.png" alt="">
                <b class="cost">${ap}</b>
            </button>`).join('')}
    </div>`;
}

function facingControl() {
    return `<div class="facing" data-facing="${facing}">
        <button class="utility facing-trigger" data-face aria-expanded="false"
                aria-label="Change facing, ${directions[facing]}" title="Tap or drag to face a direction">
            ${icon('face')} Facing
        </button>
        <div class="facing-map">
            <button class="etera-target" data-fighter="4" aria-label="Inspect Etera" title="Inspect Etera"></button>
            <div class="facing-tile">
                <button class="facing-target" data-face aria-expanded="false"
                        aria-label="Change facing, ${directions[facing]}">
                    <svg viewBox="-45 -30 90 60" aria-hidden="true">
                        <ellipse rx="27" ry="14"/>
                        <path d="M21 -18 42 -23 28 -6 28 -14Z"/>
                    </svg>
                </button>
                <div class="directions" role="group" aria-label="Face a direction" hidden>
                    ${Object.entries(directions).map(([dir, name]) => `
                        <button data-dir="${dir}" aria-label="Face ${name}" aria-pressed="${dir === facing}">
                            ${icon('diagonal')}
                        </button>`).join('')}
                </div>
            </div>
        </div>
    </div>`;
}

function mobile(hand) {
    const clock = `<div class="clock"><span>Turn 1</span><strong>${icon('time')}27s</strong></div>`;
    return `
        ${timeline()} ${eventStrip()} ${facingControl()}
        <button class="utility forfeit" data-detail="forfeit" aria-label="Forfeit" title="Forfeit">${icon('flag')}</button>
        <div class="utilities">
            <button class="utility" data-detail="tools" aria-label="Toolbar" title="Toolbar">${icon('tools')}</button>
            <button class="utility chat" data-detail="chat" aria-label="Chat" title="Chat">${icon('chat')}</button>
        </div>
        ${hand ? '' : clock}
        ${hand ? stats() : ''}
        <div class="dock">
            ${hand ? coachBar() : stats()}
            <button class="melee" data-detail="melee" aria-label="Melee attack"><img src="assets/melee.png" alt=""></button>
            ${spellBar(hand)}
            ${hand ? '' : coachBar()}
            <div class="turn">
                ${hand ? clock : ''}
                <button class="end" data-detail="end">End turn ${icon('end')}</button>
            </div>
        </div>`;
}

function fightScreen(id) {
    return `<div class="game ${id}">
        <div class="board"></div>
        ${id === 'original' ? original() : mobile(id === 'cards')}
    </div>`;
}

// Preview-only popovers. The match, chat and turn clock remain frozen.
function detailContent(key) {
    const [type, index] = key.split('-');
    if (type === 'spell' || type === 'coach') {
        const { id, name, ap, range, locked } = (type === 'spell' ? spells : coach)[index];
        return `<img src="assets/spell-${id}.png" alt="">
            <div><small>${type === 'coach' ? 'Coach spell' : 'Fighter spell'}</small>
            <strong>${name}</strong>${ap} AP · ${range === 'Self' ? range : 'Range ' + range}
            ${locked ? '<p>' + locked + '</p>' : ''}</div>`;
    }
    if (type === 'event') {
        const { id, name, info } = events[index];
        return `<img src="assets/event-${id}.png" alt="">
            <div><small>Turn ${Number(index) + 1}</small><strong>${name}</strong>${info}</div>`;
    }
    if (type === 'tools') {
        const tools = {
            grid: 'Grid', layers: 'Tactical', eye: 'Visibility', info: 'Fighter info',
            height: 'Height', face: 'Facing', book: 'Rules', settings: 'Settings',
        };
        const items = Object.entries(tools).map(([key, name]) => {
            const label = icon(key) + name;
            if (key === 'face') return '<button data-face>' + label + '</button>';
            if (key === 'info') return '<button data-fighter="0">' + label + '</button>';
            return '<span>' + label + '</span>';
        });
        return '<div><strong>Toolbar</strong><div class="tool-list">' + items.join('') + '</div></div>';
    }
    const panels = {
        chat: '<div><strong>General chat</strong><p><b>Ally</b> &nbsp; Cover the bridge!</p><div class="chat-box">Message…</div></div>',
        forfeit: icon('flag') + '<div><strong>Forfeit fight?</strong><div class="confirm"><button>Cancel</button><button>Forfeit</button></div></div>',
        end: icon('end') + '<div><strong>End turn</strong>6 AP and 3 MP remaining.</div>',
        melee: '<img class="punch" src="assets/melee.png" alt=""><strong>Melee attack</strong>',
    };
    return panels[type];
}

function showFacing(control, open, direction = facing) {
    control.dataset.facing = direction;
    control.querySelector('.directions').hidden = !open;
    for (const button of control.querySelectorAll('[data-face]')) {
        button.setAttribute('aria-expanded', open);
        button.setAttribute('aria-label', 'Change facing, ' + directions[direction]);
    }
    for (const arrow of control.querySelectorAll('[data-dir]')) {
        arrow.setAttribute('aria-pressed', arrow.dataset.dir === direction);
    }
}

function setFacing(direction) {
    facing = direction;
    // Keep the mobile layouts and their comparison previews on the same turn.
    document.querySelectorAll('.facing').forEach(control => showFacing(control, false));
}

// Drag relative to the finger's starting point, even when starting on the HUD.
// Returning to the center before releasing cancels the change.
function startFacingDrag(start) {
    const handle = start.target.closest('.facing [data-face]');
    if (!handle || !start.isPrimary || start.button !== 0) return;
    const control = handle.closest('.facing');
    const container = start.currentTarget;
    let dragged = false;
    let preview;
    handle.setPointerCapture(start.pointerId);
    handle.onpointermove = event => {
        const dx = event.clientX - start.clientX;
        const dy = event.clientY - start.clientY;
        const next = Math.hypot(dx, dy) < 14 ? null : (dy < 0 ? 'n' : 's') + (dx < 0 ? 'w' : 'e');
        if ((!dragged && !next) || next === preview) return;
        if (!dragged) closeDetail(container);
        dragged = true;
        preview = next;
        showFacing(control, true, preview || facing);
    };
    handle.onpointerup = () => {
        if (dragged) setFacing(preview || facing);
    };
    handle.onlostpointercapture = () => {
        if (dragged) showFacing(control, false);
        handle.onpointermove = handle.onpointerup = handle.onlostpointercapture = null;
    };
    // Pointer capture can deliver a click after release. Only taps should toggle the picker.
    handle.onclick = event => {
        if (dragged && event.detail) event.stopPropagation();
    };
}

function closeDetail(container) {
    container.querySelector('.detail')?.remove();
    container.querySelector('.selected')?.classList.remove('selected');
    const control = container.querySelector('.facing');
    if (control) showFacing(control, false);
}

function inspectFight(event) {
    const opener = event.target.closest('[data-fighter]');
    if (opener) {
        const container = event.currentTarget;
        closeDetail(container);
        const page = event.target.closest('[data-buffs]') ? 'Buffs' : 'Stats';
        const returnFocus = opener.isConnected ? opener : container.querySelector('[data-detail="tools"]');
        openCoach(container, Number(opener.dataset.fighter), page, returnFocus);
        return;
    }
    const control = event.currentTarget.querySelector('.facing');
    const direction = event.target.closest('[data-dir]');
    if (direction) {
        setFacing(direction.dataset.dir);
        control.querySelector('.facing-trigger').focus({ preventScroll: true });
        return;
    }
    if (event.target.closest('[data-face]')) {
        const open = control.querySelector('.directions').hidden;
        closeDetail(event.currentTarget);
        showFacing(control, open);
        if (open && !event.detail) control.querySelector('[aria-pressed=true]').focus();
        return;
    }
    const button = event.target.closest('[data-detail]');
    const selected = button?.classList.contains('selected');
    closeDetail(event.currentTarget);
    if (!button || selected) return;
    button.classList.add('selected');
    const detail = document.createElement('div');
    detail.className = 'detail';
    detail.setAttribute('role', 'status');
    detail.innerHTML = detailContent(button.dataset.detail)
        + '<button aria-label="Close">' + icon('close') + '</button>';
    button.closest('.game').append(detail);
}
