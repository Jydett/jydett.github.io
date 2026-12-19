// The interactive layouts share a local draft. Opening the desktop reference never changes it.
const teamBuilder = (() => {
    const { breeds, spells, items, presets } = teamData;
    const limit = 6000;
    const storageKey = 'arena.eliteTeams.v1';
    const slots = ['Weapon', 'Pet', 'Cloak', 'Hat', 'Dofus'];
    const colors = ['#1a8b7c', '#9d4b52', '#7a559c', '#406faf', '#af6926', '#557c36'];
    const names = ['Nori', 'Pip', 'Quartz', 'Mika', 'Koda', 'Clover', 'Pollen', 'Bramble', 'Eclipse', 'Lys', 'Tsunami', 'Bamboo', 'Fuse', 'Mask'];
    const glyphs = {
        plus: '<path d="M5 12h14M12 5v14"/>',
        save: '<path d="M4 3h12l5 5v13H3V3zM8 3v6h8V3M7 21v-8h10v8"/>',
        edit: '<path d="m14 6 4 4M4 16 17 3l4 4-13 13-5 1z"/>',
        bin: '<path d="M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7"/>',
        check: '<path d="m4 12 5 5L20 6"/>',
        flask: '<path d="M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/>',
        fight: '<path d="m3 3 4 1 13 16m-6-1 5-5M21 3l-4 1-4 5m-4 5-5 6m1-6 5 5M3 3l1 4 5 4M21 3l-1 4-4 4"/>',
        bag: '<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V4h8v3M3 11l9 3 9-3M12 13v3"/>',
        people: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 5 0 0 1 14 0v2m0-17a4 4 0 0 1 0 8m2 3q4 1 4 6"/>',
        dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1m3.9 4h.1m3.9 4h.1" stroke-width="3"/>',
    };
    const symbol = key => glyphs[key] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${glyphs[key]}</svg>` : icon(key);
    const money = n => `<span class="kamas"><i class="coin"></i>${n.toLocaleString('en-US')}</span>`;
    const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
    const breedOf = f => breeds[f.breed - 1];
    const byId = list => new Map(list.map(card => [card.id, card]));
    const spellById = byId(spells);
    const gear = byId(items);
    const cards = [...spells, ...items];

    const rolut = { breed: 6, sex: 0, name: 'Rolut', spells: [10], items: [] };
    const examples = [
        { id: 'lucky', name: 'Lucky Paws', crest: 0, color: 0, fighters: [
            rolut,
            { breed: 12, sex: 1, name: 'Bamboo', spells: [126, 132, 130], items: [89, 109] },
            { breed: 8, sex: 0, name: 'Justice', spells: [4, 6, 9], items: [1, 112] },
            { breed: 10, sex: 1, name: 'Lys', spells: [75, 79, 85], items: [116] },
        ] },
        { id: 'test', name: 'TEST', crest: 1, color: 1, fighters: [rolut] },
    ];
    function byInitiative(a, b) {
        return stats(b).init - stats(a).init;
    }

    for (const t of [...examples, ...presets]) t.fighters.sort(byInitiative);
    let library = structuredClone(examples);
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (Array.isArray(saved) && saved.length) library = saved;
    } catch { /* The viewer also works when browser storage is disabled. */ }
    let team = library[0];
    let selected = 0;
    let hidePresets = false;
    let opponent = 0;
    const drafts = new Set();

    function stats(f) {
        const { hp, init } = breedOf(f);
        const result = { hp, init, ap: 6, mp: 3, cost: 600 };
        for (const id of f.spells) result.cost += spellById.get(id).cost;
        for (const id of f.items) {
            const item = gear.get(id);
            for (const key of Object.keys(result)) result[key] += item[key] || 0;
        }
        return result;
    }

    function total(t) {
        return t.fighters.reduce((sum, f) => sum + stats(f).cost, 0);
    }

    function sprite(kind, index, cols, rows) {
        const x = index % cols / (cols - 1) * 100;
        const y = rows === 1 ? 0 : Math.floor(index / cols) / (rows - 1) * 100;
        return `<i class="art ${kind}" aria-hidden="true" style="background-position:${x}% ${y}%"></i>`;
    }

    function crest(t) {
        return `<span class="crest" style="--dye:${colors[t.color]}">${sprite('badge-art', t.crest, 8, 1)}</span>`;
    }

    function portrait(f, price = false) {
        return `<span class="character">${sprite('rune-art', f.breed - 1, 7, 2)}
            ${sprite('portrait-art', (f.breed - 1) * 2 + f.sex, 7, 4)}
            ${price ? money(stats(f).cost) : ''}</span>`;
    }

    function cardArt(card) {
        return sprite('card-art', cards.indexOf(card), 20, 11);
    }

    function attributes(f) {
        const { hp, init, ap, mp } = stats(f);
        return `<span class="attributes">
            <span aria-label="${hp} HP">${icon('heart')}${hp}</span>
            <span aria-label="${init} Initiative">${symbol('dice')}${init}</span>
            <span aria-label="${ap} AP">${icon('star')}${ap}</span>
            <span aria-label="${mp} MP">${icon('boot')}${mp}</span>
        </span>`;
    }

    function inventory(f) {
        const equipped = [...f.spells.map(id => spellById.get(id)), ...f.items.map(id => gear.get(id))];
        return `<span class="pack">${equipped.map(cardArt).join('') || 'No cards'}</span>`;
    }

    function slot(f, i, layout) {
        if (!f) return `<button class="recruit" data-action="recruit" aria-label="Recruit fighter, slot ${i + 1}">
            <span>${symbol('plus')}</span>Recruit</button>`;
        const split = layout === 'focus';
        return `<button class="member" data-action="${split ? 'select' : 'equip'}" data-index="${i}"
                ${split ? 'aria-pressed="' + (i === selected) + '"' : ''}
                aria-label="${split ? 'Select' : 'Equip or edit'} ${escape(f.name)}, ${breedOf(f).name}">
            ${portrait(f, !split)}
            <span class="member-name"><strong>${escape(f.name)}</strong>${split ? '' : breedOf(f).name}</span>
            ${split ? money(stats(f).cost) : ''}
            ${layout === 'lineup' ? attributes(f) + '<span class="equip">' + symbol('bag') + 'Equip</span>' : ''}
            ${layout === 'tiles' ? inventory(f) : ''}
        </button>`;
    }

    function details(f) {
        if (!f) return `<button class="inspect" data-action="recruit">${symbol('plus')}Recruit your first fighter</button>`;
        return `<button class="inspect" data-action="equip" data-index="${selected}">
            <span class="inspect-title">${portrait(f)}<span><strong>${escape(f.name)}</strong>${breedOf(f).name}</span>${money(stats(f).cost)}</span>
            ${attributes(f)}
            <span class="pack-label">Spells ${f.spells.length}/6 · Gear ${f.items.length}/5</span>
            ${inventory(f)}
            <span class="equip">${symbol('bag')} Equip &amp; edit</span>
        </button>`;
    }

    function budget(cost) {
        return `<span class="budget ${cost > limit ? 'over' : ''}">
            <span>${money(cost)} / 6,000</span>
            <span class="gauge"><i style="width:${Math.min(100, cost / limit * 100)}%"></i></span>
        </span>`;
    }

    function builder(layout) {
        return `<div class="team-home">
            <div class="team-bar">
                <button class="switch-team" data-action="teams" aria-label="Choose team, ${escape(team.name)}">
                    ${crest(team)}
                    <span><small>Elite team</small><strong>${escape(team.name)}</strong></span>${icon('chevron')}
                </button>
                <button class="soft" data-action="new">${symbol('plus')}New team</button>
                <span class="size-count">${symbol('people')}${team.fighters.length} / 6</span>
                <button class="total" data-action="cost" aria-label="Budget details, ${total(team)} of 6000 kamas">${budget(total(team))}</button>
            </div>
            <div class="team-body">
                <div class="members">${Array.from({ length: 6 }, (_, i) => slot(team.fighters[i], i, layout)).join('')}</div>
                ${layout === 'focus' ? details(team.fighters[selected]) : ''}
            </div>
            <div class="team-actions">
                <button class="soft" data-action="edit">${symbol('edit')}Edit team</button>
                <button class="soft" data-action="save" aria-label="Save team on this device">${symbol('save')}Save${drafts.has(team) ? ' *' : ''}</button>
                <button class="soft test-team" data-action="test">${symbol('flask')}Test</button>
                <button class="primary" data-action="fight">${symbol('fight')}Fight</button>
            </div>
        </div>`;
    }

    function screen(layout) {
        if (layout === 'legacy-team') return `<div class="game legacy-team">
            <img src="assets/team-original.png" alt="Original Elite team management dialog"></div>`;
        return `<div class="game builder ${layout}" data-layout="${layout}">${builder(layout)}</div>`;
    }

    const root = () => document.querySelector('#display .builder');
    function refresh(message) {
        const game = root();
        game.innerHTML = builder(game.dataset.layout);
        game.parentElement.dispatchEvent(new Event('teamchange'));
        if (message) {
            const toast = document.createElement('output');
            toast.className = 'team-toast';
            toast.textContent = message;
            game.append(toast);
            setTimeout(() => toast.remove(), 2200);
        }
    }

    // Only explicit saves replace a stored team. Other open drafts stay in memory.
    function persist() {
        try {
            const previous = JSON.parse(localStorage.getItem(storageKey)) || examples;
            const saved = library.map(t => drafts.has(t) ? previous.find(p => p.id === t.id) : t).filter(Boolean);
            localStorage.setItem(storageKey, JSON.stringify(saved));
            return true;
        } catch { return false; }
    }

    function sheet(title, content, onClick, onBack = () => refresh()) {
        const game = root();
        game.querySelector('.team-sheet')?.remove();
        game.querySelector('.team-home').inert = true;
        const panel = document.createElement('section');
        panel.className = 'team-sheet';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', title);
        panel.innerHTML = `<div class="sheet-bar"><strong>${title}</strong>
            <button class="soft" data-back aria-label="Close">${icon('close')}</button></div>${content}`;
        panel.onclick = event => {
            event.stopPropagation();
            const button = event.target.closest('button');
            if (button?.hasAttribute('data-back')) onBack();
            else if (button) onClick(button.dataset, button);
        };
        game.append(panel);
        panel.querySelector('[data-back]').focus({ preventScroll: true });
        return panel;
    }

    function back() {
        const close = root()?.querySelector('[data-back]');
        close?.click();
    }

    function confirmAction(title, info, label, action, cancel) {
        sheet(title, `<div class="team-question"><p>${info}</p>
            <div><button class="soft" data-back>Cancel</button><button class="danger">${label}</button></div></div>`,
            action, cancel);
    }

    function chooseTeam(t, message) {
        team = t;
        selected = 0;
        refresh(message);
    }

    function teamList() {
        function entry(t, i, preset) {
            return `<button data-${preset ? 'copy' : 'open'}="${i}" aria-pressed="${team === t}">
                ${crest(t)}<span><strong>${escape(t.name)}${drafts.has(t) ? ' *' : ''}</strong>
                ${preset ? 'Copy preset' : 'My team'} · ${t.fighters.length}/6</span>${money(total(t))}
            </button>`;
        }
        sheet('Choose a team', `<div class="team-library">
                ${library.map((t, i) => entry(t, i, false)).join('')}
                ${hidePresets ? '' : presets.map((t, i) => entry(t, i, true)).join('')}
            </div>
            <div class="sheet-actions">
                <button class="soft" data-toggle aria-pressed="${hidePresets}">${icon('eye')}${hidePresets ? 'Show' : 'Hide'} presets</button>
                <button class="primary" data-new>${symbol('plus')}New team</button>
            </div>`, data => {
            if ('toggle' in data) {
                hidePresets = !hidePresets;
                teamList();
            } else if ('open' in data) chooseTeam(library[data.open]);
            else if ('copy' in data) teamForm(presets[data.copy], teamList);
            else teamForm(undefined, teamList);
        });
    }

    function teamForm(source, cancel) {
        const editing = source === team;
        const t = source ? structuredClone(source) : { name: '', crest: 0, color: 0, fighters: [] };
        const panel = sheet(editing ? 'Edit team' : source ? 'Copy preset' : 'New Elite team', `
            <div class="team-form">
                <div><label>Team name<input maxlength="20" placeholder="Name your team" value="${escape(t.name)}"></label>
                <output></output></div>
                <div class="options">
                    <div>${Array.from({length: 8}, (_, i) => `<button data-crest="${i}" aria-label="Emblem ${i + 1}"></button>`).join('')}</div>
                    <div>${colors.map((c, i) => `<button data-color="${i}" aria-label="Color ${i + 1}" style="--dye:${c}"></button>`).join('')}</div>
                </div>
            </div>
            <div class="sheet-actions">
                ${editing ? `<button class="danger" data-delete>${symbol('bin')}Delete team</button>` : ''}
                <button class="primary" data-apply>${editing ? 'Apply' : 'Create team'}</button>
            </div>`, data => {
            if ('delete' in data) {
                confirmAction('Delete team?', `Delete ${escape(team.name)} and its fighters from this preview?`, 'Delete', () => {
                    drafts.delete(team);
                    library = library.filter(t => t !== team);
                    if (!library.length) {
                        library.push({ id: String(Date.now()), name: 'New team', crest: 0, color: 0, fighters: [] });
                    }
                    const saved = persist();
                    chooseTeam(library[0], saved ? 'Team deleted' : 'Storage unavailable. Deleted in this tab only.');
                }, () => teamForm(team));
            } else if ('apply' in data) {
                t.name = input.value.trim();
                const error = panel.querySelector('output');
                if (!t.name) return error.textContent = 'Enter a team name.';
                if (library.some(other => other !== source && other.name.toLowerCase() === t.name.toLowerCase())) {
                    return error.textContent = 'That name is taken.';
                }
                if (editing) Object.assign(team, t);
                else {
                    t.id = String(Date.now());
                    library.unshift(t);
                    team = t;
                }
                drafts.add(team);
                chooseTeam(team);
            } else {
                if ('color' in data) t.color = Number(data.color);
                if ('crest' in data) t.crest = Number(data.crest);
                update();
            }
        }, cancel);
        const input = panel.querySelector('input');
        input.onkeydown = e => { if (e.key === 'Enter') panel.querySelector('[data-apply]').click(); };
        function update() {
            panel.querySelectorAll('[data-crest]').forEach((b, i) => {
                b.innerHTML = crest({ ...t, crest: i });
                b.setAttribute('aria-pressed', i === t.crest);
            });
            panel.querySelectorAll('[data-color]').forEach((b, i) => b.setAttribute('aria-pressed', i === t.color));
        }
        update();
    }

    function fighterEditor(index, draft, tab) {
        const original = team.fighters[index];
        const classFull = id => team.fighters.filter(other => other !== original && other.breed === id).length >= 2;
        const suggested = id => {
            const name = names[id - 1];
            return team.fighters.some(other => other.name === name) ? name + ' II' : name;
        };
        const first = breeds.find(b => team.fighters.every(other => other.breed !== b.id)).id;
        const f = draft || (original ? structuredClone(original) :
            { breed: first, sex: 0, name: suggested(first), spells: [], items: [] });
        const spellChoices = new Map();
        let page = tab || (original ? 'Spells' : 'Fighter');
        let category = 1;
        const rest = total(team) - (original ? stats(original).cost : 0);
        const panel = sheet(original ? 'Edit fighter' : 'Recruit fighter', `
            <div class="editor">
                <div class="editor-side">
                    <div class="profile"></div>
                    <div class="name-field">
                        <input aria-label="Fighter name" value="${escape(f.name)}" maxlength="16" placeholder="Fighter name">
                        <button class="soft" data-random aria-label="Random name">${symbol('dice')}</button>
                    </div>
                </div>
                <div class="editor-main">
                    <div class="team-tabs">${['Fighter', 'Spells', 'Gear'].map(name =>
                        `<button data-tab="${name}">${name}</button>`).join('')}</div>
                    <div class="categories"></div>
                    <div class="catalog"></div>
                </div>
            </div>
            <div class="sheet-actions">
                ${original ? `<button class="danger" data-remove>${symbol('bin')}Remove</button>` : ''}
                <output aria-live="polite"></output>
                <button class="primary" data-apply>${symbol('check')}${original ? 'Apply' : 'Recruit'}</button>
            </div>`, onClick);
        const input = panel.querySelector('input');
        const status = panel.querySelector('output');
        const list = panel.querySelector('.catalog');
        const categories = panel.querySelector('.categories');
        input.oninput = () => { f.name = input.value; update(); };
        input.onkeydown = e => { if (e.key === 'Enter') panel.querySelector('[data-apply]').click(); };
        panel.querySelector('.sheet-bar strong').insertAdjacentHTML('afterend', '<div class="editor-cost"></div>');

        function option(card, active) {
            const info = card.breed ? card.ap + ' AP · ' + (card.range === 'Self' ? 'Self' : 'Range ' + card.range) : card.info;
            return `<button data-card="${card.id}" aria-pressed="${active}">
                ${cardArt(card)}<span><strong>${escape(card.name)}</strong>${info}</span>
                ${money(card.cost)}${active ? symbol('check') : ''}
            </button>`;
        }

        function renderList() {
            panel.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === page));
            categories.hidden = page === 'Spells';
            if (page === 'Fighter') {
                categories.innerHTML = ['Male', 'Female'].map((name, i) =>
                    `<button data-sex="${i}" aria-pressed="${i === f.sex}">${name}</button>`).join('');
                list.innerHTML = breeds.map(({ id, name }) => {
                    const full = classFull(id);
                    return `<button data-breed="${id}" aria-label="${name}" aria-pressed="${id === f.breed}" ${full ? 'disabled' : ''}>
                        ${portrait({ breed: id, sex: f.sex })}<span>${full ? 'Limit 2' : name}</span></button>`;
                }).join('');
            } else if (page === 'Spells') {
                list.innerHTML = spells.filter(s => s.breed === f.breed).map(s => option(s, f.spells.includes(s.id))).join('');
            } else {
                categories.innerHTML = slots.map((name, i) => {
                    const equipped = f.items.some(id => gear.get(id).type === i + 1);
                    return `<button data-type="${i + 1}" aria-pressed="${category === i + 1}">
                        ${name}${equipped ? symbol('check') : ''}</button>`;
                }).join('');
                list.innerHTML = items.filter(g => g.type === category).map(g => option(g, f.items.includes(g.id))).join('');
            }
            update();
        }

        function update() {
            const cost = stats(f).cost;
            panel.querySelector('.editor-cost').innerHTML = budget(rest + cost);
            panel.querySelector('.profile').innerHTML = `
                <div>${portrait(f)}<span><strong>${breedOf(f).name}</strong>${money(cost)}</span></div>
                ${attributes(f)}${inventory(f)}`;
            panel.querySelector('[data-tab=Spells]').textContent = 'Spells ' + f.spells.length + '/6';
            panel.querySelector('[data-tab=Gear]').textContent = 'Gear ' + f.items.length + '/5';
            const over = rest + cost - limit;
            status.textContent = !f.name.trim() ? 'Enter a name.' : over > 0 ? over + ' kamas over budget' : '';
            panel.querySelector('[data-apply]').disabled = !!status.textContent;
            if (!status.textContent && original?.spells.length && original.breed !== f.breed) {
                status.textContent = 'Changing class replaces the original spells.';
            }
        }

        function onClick(data, button) {
            if ('apply' in data) {
                f.name = f.name.trim();
                if (original) team.fighters[index] = f;
                else team.fighters.push(f);
                team.fighters.sort(byInitiative);
                selected = team.fighters.indexOf(f);
                drafts.add(team);
                refresh();
                return;
            }
            if ('remove' in data) {
                confirmAction('Remove fighter?', `Remove ${escape(original.name)} and free ${stats(original).cost} kamas?`, 'Remove', () => {
                    team.fighters.splice(index, 1);
                    selected = 0;
                    drafts.add(team);
                    refresh();
                }, () => fighterEditor(index, f, page));
                return;
            }
            if ('random' in data) {
                f.name = input.value = names[Math.floor(Math.random() * names.length)] + Math.ceil(Math.random() * 99);
                update();
                return;
            }
            if ('tab' in data) page = data.tab;
            if ('type' in data) category = Number(data.type);
            if ('sex' in data) f.sex = Number(data.sex);
            if ('breed' in data && Number(data.breed) !== f.breed) {
                if (!original && f.name === suggested(f.breed)) f.name = input.value = suggested(Number(data.breed));
                spellChoices.set(f.breed, f.spells);
                f.breed = Number(data.breed);
                f.spells = spellChoices.get(f.breed) || [];
            }
            if ('card' in data) {
                const id = Number(data.card);
                if (page === 'Spells') {
                    if (f.spells.includes(id)) f.spells = f.spells.filter(n => n !== id);
                    else if (f.spells.length < 6) f.spells.push(id);
                    else {
                        status.textContent = 'Remove a spell first.';
                        return;
                    }
                } else {
                    const equipped = f.items.includes(id);
                    f.items = f.items.filter(n => gear.get(n).type !== category);
                    if (!equipped) f.items.push(id);
                }
            }
            const top = 'tab' in data || 'type' in data ? 0 : list.scrollTop;
            const key = Object.keys(data)[0];
            renderList();
            list.scrollTop = top;
            if (page === 'Gear' && ('type' in data || 'tab' in data)) {
                list.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
            }
            if (!button.isConnected) panel.querySelector(`[data-${key}="${data[key]}"]`)?.focus({ preventScroll: true });
        }
        renderList();
    }

    function review(action) {
        const cost = total(team);
        const base = team.fighters.length * 600;
        const test = action === 'test';
        const title = action === 'cost' ? 'Team budget' : test ? 'Test team' : 'Fight preview';
        const panel = sheet(title, `<div class="team-review">
            <div class="breakdown">
                <strong>${escape(team.name)}</strong>
                <div>Fighters (${team.fighters.length} × 600) ${money(base)}</div>
                <div>Spells &amp; gear ${money(cost - base)}</div>
                <div>Remaining ${money(limit - cost)}</div>
                ${budget(cost)}
            </div>
            <div class="review-right">
                ${test ? `<strong>Practice opponent</strong>${presets.map((t, i) =>
                    `<button class="soft" data-enemy="${i}" aria-pressed="${opponent === i}">${crest(t)}${t.name}</button>`).join('')}` :
                team.fighters.map(f => `<div>${portrait(f)}<strong>${escape(f.name)}</strong>${money(stats(f).cost)}</div>`).join('')}
            </div>
        </div><div class="sheet-actions">
            <p>${!base ? 'Recruit a fighter first.' : action === 'cost' ? 'Elite budget · 6,000 kamas' :
                test ? 'Preview only. Practice matches are offline.' : 'Preview only. Matchmaking is offline.'}</p>
            <button class="primary" data-back>Done</button>
        </div>`, ({ enemy }) => {
            opponent = Number(enemy);
            panel.querySelectorAll('[data-enemy]').forEach((b, i) => b.setAttribute('aria-pressed', i === opponent));
        });
    }

    function click(event) {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const { action, index } = button.dataset;
        switch (action) {
            case 'teams': teamList(); break;
            case 'new': teamForm(); break;
            case 'edit': teamForm(team); break;
            case 'save': {
                drafts.delete(team);
                const saved = persist();
                if (!saved) drafts.add(team);
                refresh(saved ? 'Team saved on this device' : 'Storage unavailable. Team kept in this tab.');
                break;
            }
            case 'select':
                selected = Number(index);
                refresh();
                break;
            case 'recruit': fighterEditor(team.fighters.length); break;
            case 'equip': fighterEditor(Number(index)); break;
            case 'cost':
            case 'test':
            case 'fight': review(action); break;
        }
    }

    return { screen, click, back };
})();
