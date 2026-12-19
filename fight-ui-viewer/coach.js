// Sample fight state for the mobile coach. Etera's values come from the reference card.
const earthquake = { id: 83, name: 'Earthquake', ap: 2, range: '1–36' };
const roster = [
    {
        name: 'Pandawa', portrait: 1121, hp: 75, initiative: 40, value: 950,
        tackle: 60, resistance: 20, spells, pet: 'Bow Meow',
        buffs: [
            { id: 130, name: 'Stabilization', effect: 'Stabilized · +40% tackle', turns: 3,
                info: 'This fighter cannot be pushed or pulled.' },
            { id: 36, name: 'Feca Shield', effect: '+20% resistance · +20% tackle', turns: 2,
                info: 'Also grants +30% resistance against area spells.' },
        ],
    },
    {
        name: 'Rogue', portrait: 1131, hp: 70, initiative: 35, value: 850, resistance: 60,
        spells: [
            { id: 442, name: 'Loot', ap: 3, range: '1–3' },
            { id: 443, name: 'Pulsar', ap: 3, range: '1–5' },
            { id: 444, name: 'Hemlock', ap: 4, range: '1–4' },
            { id: 451, name: 'Evanescence', ap: 2, range: 'Self' },
        ],
        buffs: [
            { id: 451, name: 'Evanescence', effect: '+60% resistance', turns: 1,
                info: 'Mirror images protect against direct hits. Area attacks still hurt the Rogue.' },
        ],
    },
    {
        name: 'Sadida', portrait: 1101, hp: 65, initiative: 30, value: 800, summons: 1,
        spells: [
            { id: 75, name: 'Bramble', ap: 4, range: '1–4' },
            { id: 79, name: 'Knowledge of Dolls', ap: 4, range: 'Self' },
            earthquake, { id: 85, name: 'Dolly Sacrifice', ap: 3, range: '1' },
        ],
        buffs: [
            { id: 79, name: 'Knowledge of Dolls', effect: '+1 summon',
                info: 'The Sadida can control one more summon until the effect is removed.' },
        ],
    },
    { name: 'Limero', portrait: 10000, hp: 100, initiative: 0, value: 0, enemy: true, spells: [], buffs: [] },
    {
        name: 'Etera', portrait: 'etera', hp: 65, initiative: 30, value: 750, spells: [earthquake],
        buffs: [
            { id: 34, name: 'Immunity', effect: 'Immune to damage', turns: 1,
                info: 'This fighter is protected from damage until the effect expires.' },
        ],
    },
];

function portraitOf(fighter) {
    return fighter.portrait === 'etera'
        ? `<span class="etera-art"><img src="assets/etera.png" alt=""></span>`
        : `<img src="assets/fighter-${fighter.portrait}.png" alt="">`;
}

function fighterSummary(fighter) {
    return `
        <div class="identity ${fighter.enemy ? 'enemy' : ''}">
            <div class="fighter-art">${portraitOf(fighter)}</div>
            <strong>${fighter.name}</strong>
            <div class="identity-meta">
                <span title="Kamas"><i class="coin"></i>${fighter.value}</span>
                <span>Init <b>${fighter.initiative}</b></span>
            </div>
            <div class="vitals">
                <div class="hp">${icon('heart')} HP <b>${fighter.hp} / ${fighter.hp}</b></div>
                <div class="ap">${icon('star')} AP <b>6 / 6</b></div>
                <div class="mp">${icon('boot')} MP <b>3 / 3</b></div>
            </div>
        </div>`;
}

function fighterStats(fighter) {
    const attributes = [
        ['Range', '+0'], ['Summons', '+' + (fighter.summons || 0)], ['Healing', '+0%'],
        ['Crit / Fail', '0% / 0%'], ['Dodge', '100%'], ['Tackle', (fighter.tackle || 0) + '%'],
    ];
    const elements = ['Wind', 'Earth', 'Fire', 'Water'];
    return `<div class="fighter-stats">
        <dl>${attributes.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
        <table>
            <thead><tr><th>Element</th><th>Resist.</th><th>Damage</th></tr></thead>
            <tbody>${elements.map(name => `<tr>
                <th scope="row"><img src="assets/element-${name.toUpperCase()}.png" alt="">${name}</th>
                <td>${fighter.resistance || 0}%</td><td>0%</td>
            </tr>`).join('')}</tbody>
        </table>
    </div>`;
}

function loadout(fighter) {
    const gear = ['Weapon', 'Pet', 'Cloak', 'Hat', 'Dofus'];
    const slots = Array.from({ length: 6 }, (_, index) => {
        const spell = fighter.spells[index];
        if (!spell) return '<span class="empty-spell"></span>';
        const range = spell.range === 'Self' ? 'Self' : 'Range ' + spell.range;
        const info = `${spell.name} · ${spell.ap} AP · ${range}`;
        return `<button data-slot="${info}" aria-label="${info}" aria-pressed="false">
            <img src="assets/icon-${spell.id}.png" alt=""></button>`;
    });
    return `<div class="loadout">
        <h3>Spells</h3>
        <div class="spell-slots">${slots.join('')}</div>
        <h3>Equipment</h3>
        <div class="gear-slots">${gear.map((name, i) => {
            const item = name === 'Pet' && fighter.pet;
            const asset = item ? 'item-89' : 'slot-' + (i + 1) + '_1';
            return `<button data-slot="${name} · ${item || 'Empty'}" aria-pressed="false">
                <img class="${item ? '' : 'empty-gear'}" src="assets/${asset}.png" alt="">${name}</button>`;
        }).join('')}</div>
        <output>Tap a spell or equipment slot for details.</output>
    </div>`;
}

function fighterBuffs(fighter) {
    if (!fighter.buffs.length) {
        return `<div class="no-buffs">${icon('layers')} No active buffs for ${fighter.name}</div>`;
    }
    return `<div class="buff-list">${fighter.buffs.map(buff => {
        const duration = buff.turns ? buff.turns + (buff.turns === 1 ? ' turn' : ' turns') : 'Ongoing';
        return `<details name="active-buff">
            <summary>
                <img src="assets/icon-${buff.id}.png" alt="">
                <span><strong>${buff.name}</strong>${buff.effect}</span>
                <b>${icon('time')}${duration}</b>
                ${icon('chevron')}
            </summary>
            <p>${buff.info}</p>
        </details>`;
    }).join('')}</div>`;
}

const coachPages = { Stats: fighterStats, Loadout: loadout, Buffs: fighterBuffs };

// Keep the selection and the open tab together so switching fighters preserves the comparison.
function openCoach(display, index, page, opener) {
    const game = display.querySelector('.game');
    const overlay = document.createElement('div');
    overlay.className = 'coach-overlay';
    overlay.innerHTML = `
        <section class="coach-sheet" role="dialog" aria-label="Coach">
            <div class="coach-head">
                <strong>${icon('layers')}Coach</strong>
                <div class="roster" role="group" aria-label="Choose a fighter">
                    ${roster.map((fighter, i) => `<button data-member="${i}">${portraitOf(fighter)}${fighter.name}</button>`).join('')}
                </div>
                <button class="dismiss" aria-label="Close coach">${icon('close')}</button>
            </div>
            <div class="coach-body">
                <div class="summary"></div>
                <div class="coach-main">
                    <div class="coach-tabs" role="group" aria-label="Fighter information">
                        ${Object.keys(coachPages).map(name => `<button data-page="${name}">${name}${name === 'Buffs' ? '<b></b>' : ''}</button>`).join('')}
                    </div>
                    <div class="coach-content"></div>
                </div>
            </div>
        </section>`;
    const content = overlay.querySelector('.coach-content');
    function render() {
        const fighter = roster[index];
        for (const button of overlay.querySelectorAll('[data-member]')) {
            button.setAttribute('aria-pressed', Number(button.dataset.member) === index);
        }
        for (const button of overlay.querySelectorAll('[data-page]')) {
            button.setAttribute('aria-pressed', button.dataset.page === page);
        }
        overlay.querySelector('.coach-tabs b').textContent = fighter.buffs.length;
        overlay.querySelector('.summary').innerHTML = fighterSummary(fighter);
        content.innerHTML = coachPages[page](fighter);
        content.scrollTop = 0;
    }
    const dismiss = overlay.querySelector('.dismiss');
    dismiss.onclick = () => {
        overlay.remove();
        for (const part of game.children) part.inert = false;
        opener.focus({ preventScroll: true });
    };
    overlay.onclick = event => {
        event.stopPropagation();
        const button = event.target.closest('button');
        if (event.target === overlay) dismiss.click();
        if (!button) return;
        if (button.hasAttribute('data-member')) {
            index = Number(button.dataset.member);
            render();
        } else if (button.dataset.page) {
            page = button.dataset.page;
            render();
        } else if (button.dataset.slot) {
            content.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', false);
            button.setAttribute('aria-pressed', true);
            content.querySelector('output').textContent = button.dataset.slot;
        }
    };
    render();
    for (const part of game.children) part.inert = true;
    game.append(overlay);
    overlay.querySelector('[data-page="' + page + '"]').focus({ preventScroll: true });
}
