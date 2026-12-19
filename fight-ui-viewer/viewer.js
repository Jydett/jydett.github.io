const fightLayouts = [
    { id: 'original', name: 'Original', caption: 'The desktop HUD scaled to fit a phone.' },
    { id: 'touch', name: 'Touch layout', caption: 'Larger spells and an End turn button by your right thumb.' },
    { id: 'cards', name: 'Card hand', caption: 'Each card shows the spell name and AP cost.' },
    { id: 'vertical', name: 'Vertical', caption: 'Six spells line the right edge, with coach spells and melee beside them.' },
];

const teamLayouts = [
    { id: 'legacy-team', name: 'Original', caption: 'The desktop Elite dialog fitted to a phone. Reference image only.' },
    { id: 'lineup', name: 'Lineup', caption: 'Tap a fighter to equip or edit. Tap the team name to switch teams.' },
    { id: 'tiles', name: 'Grid', caption: 'Two rows leave room to compare spells and equipment across all six fighters.' },
    { id: 'focus', name: 'Split view', caption: 'Select a fighter on the left to inspect their stats and loadout on the right.' },
];
let layouts, renderScreen;
const picker = document.querySelector('.device-picker select');
const strip = document.querySelector('nav');
const viewer = document.querySelector('#viewer');
const compare = document.querySelector('#compare');
const display = document.querySelector('#display');
let active = 0;

// Start touch previews close to 1:1 when expanded, while keeping the manual size picker.
if (location.hash === '#teams' && matchMedia('(pointer: coarse)').matches) {
    const width = Math.max(innerWidth, innerHeight);
    const nearest = [...picker.options].sort((a, b) =>
        Math.abs(parseInt(a.value) - width) - Math.abs(parseInt(b.value) - width));
    picker.value = nearest[0].value;
}

// Keep the HUD in phone CSS pixels even when the viewer is zoomed or showing thumbnails.
function scaleDisplay(element) {
    const [width, height] = picker.value.split('x').map(Number);
    const game = element.firstElementChild;
    game.style.width = width + 'px';
    game.style.height = height + 'px';
    game.style.transform = 'scale(' + element.getBoundingClientRect().width / width + ')';
    game.style.setProperty('--legacy-scale', (width - 42) / 1507);
}

const observer = new ResizeObserver(entries => {
    for (const { target } of entries) scaleDisplay(target);
});

function setSize() {
    document.documentElement.style.setProperty('--ratio', picker.value.split('x').join(' / '));
    document.querySelectorAll('.display').forEach(scaleDisplay);
}

function showComparison(open) {
    if (open) display.querySelector('.coach-overlay .dismiss')?.click();
    viewer.classList.toggle('comparing', open);
    compare.setAttribute('aria-pressed', open);
    document.querySelector('#expand').hidden = open;
    window.scrollTo(0, 0);
}

function choose(index) {
    active = (index + layouts.length) % layouts.length;
    const layout = layouts[active];
    if (viewer.classList.contains('comparing')) showComparison(false);
    strip.querySelectorAll('.label').forEach((button, i) => button.setAttribute('aria-pressed', i === active));
    display.innerHTML = renderScreen(layout.id);
    display.setAttribute('aria-label', layout.name + (layouts === teamLayouts ? ' team builder' : ' fight screen'));
    document.querySelector('#caption').textContent = layout.caption;
    scaleDisplay(display);
}

function showScreen() {
    const teams = location.hash === '#teams';
    layouts = teams ? teamLayouts : fightLayouts;
    renderScreen = teams ? teamBuilder.screen : fightScreen;
    document.body.classList.toggle('team-mode', teams);
    document.title = (teams ? 'Elite teams' : 'Fight UI') + ' · Mobile preview';
    for (const link of document.querySelectorAll('.screens a')) {
        link.setAttribute('aria-current', link.hash === (teams ? '#teams' : '#fights') ? 'page' : 'false');
    }
    const comparing = viewer.classList.contains('comparing');
    strip.querySelectorAll('.display').forEach(element => observer.unobserve(element));
    strip.replaceChildren();
    layouts.forEach(({ id, name, caption }, i) => {
        const item = document.createElement('div');
        item.className = 'choice';
        item.innerHTML = `
            <div class="display" inert aria-hidden="true">${renderScreen(id)}</div>
            <button class="label"><span class="index">0${i + 1}</span>${name}</button>
            <p>${caption}</p>`;
        item.querySelector('.label').onclick = () => choose(i);
        strip.append(item);
        observer.observe(item.querySelector('.display'));
    });
    choose(teams ? 1 : 0);
    setSize();
    if (comparing || matchMedia('(max-width: 570px) and (orientation: portrait)').matches) showComparison(true);
}

function expand(on) {
    document.body.classList.toggle('expanded', on);
    if (!on && document.fullscreenElement) document.exitFullscreen();
    if (on && document.fullscreenEnabled) {
        // The CSS view also works in local previews where fullscreen is unavailable.
        document.documentElement.requestFullscreen().catch(() => {});
    }
}

document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) expand(false);
});
picker.onchange = setSize;
compare.onclick = () => showComparison(!viewer.classList.contains('comparing'));
document.querySelector('#prev').onclick = () => choose(active - 1);
document.querySelector('#next').onclick = () => choose(active + 1);
document.querySelector('#expand').onclick = () => expand(true);
document.querySelector('#exit').onclick = () => expand(false);

document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target === picker) return;
    if (!viewer.classList.contains('comparing') && display.querySelector('.team-sheet')) {
        if (event.key === 'Escape') teamBuilder.back();
        return;
    }
    if (event.key === 'Escape') {
        const dismiss = display.querySelector('.coach-overlay .dismiss');
        if (dismiss) dismiss.click();
        else if (display.querySelector('.detail, .directions:not([hidden])')) closeDetail(display);
        else if (viewer.classList.contains('comparing')) showComparison(false);
        else expand(false);
    }
    if (event.key === 'ArrowRight') choose(active + 1);
    if (event.key === 'ArrowLeft') choose(active - 1);
    if (event.key === 'f' && !viewer.classList.contains('comparing')) expand(!document.body.classList.contains('expanded'));
    if (/^[1-9]$/.test(event.key) && Number(event.key) <= layouts.length) choose(Number(event.key) - 1);
});

let start;
display.addEventListener('touchstart', event => {
    start = event.target.closest('.facing, .coach-overlay, .team-sheet') ? null : event.touches[0];
}, { passive: true });
display.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const distance = end.clientX - start.clientX;
    if (Math.abs(distance) > 60 && Math.abs(distance) > 2 * Math.abs(end.clientY - start.clientY)) {
        choose(active + (distance < 0 ? 1 : -1));
    }
});
display.addEventListener('pointerdown', startFacingDrag);
display.addEventListener('click', event => {
    if (layouts === teamLayouts) teamBuilder.click(event);
    else inspectFight(event);
});
display.addEventListener('teamchange', () => {
    strip.querySelectorAll('.display').forEach((element, index) => {
        element.innerHTML = renderScreen(layouts[index].id);
        scaleDisplay(element);
    });
});
window.addEventListener('hashchange', showScreen);
observer.observe(display);
showScreen();
