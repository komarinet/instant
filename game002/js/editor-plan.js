export const planFormat = 'recauses-adv-plan-v2';

export const originalId = (scene, index) => scene.id + '/' + (index + 1);

export function originalDraft(scene) {
    return { note: '', cuts: scene.cuts.map((data, index) => ({ id: originalId(scene, index), data, note: '' })) };
}

const entries = data => Object.entries(data).sort(([left], [right]) => left.localeCompare(right));
function sameCut(left, right) {
    return JSON.stringify(entries(left)) === JSON.stringify(entries(right));
}

export function sceneChanged(scene, draft) {
    return Boolean(draft.note || draft.cuts.length !== scene.cuts.length || draft.cuts.some((cut, index) =>
        cut.note || cut.id !== originalId(scene, index) || !sameCut(cut.data, scene.cuts[index])));
}

export function makePlan(version, scenes, drafts) {
    const editedScenes = [];
    for (const [id, draft] of drafts) {
        const scene = scenes.get(id);
        if (sceneChanged(scene, draft)) editedScenes.push({ id, before: scene.cuts, ...draft });
    }
    return { format: planFormat, gameVersion: version, scenes: editedScenes };
}

function readLegacy(plan, scenes, validate) {
    if (!Array.isArray(plan.changes)) throw Error('旧形式の変更一覧を読み込めません。');
    const imported = new Map();
    const seen = new Set();
    for (const change of plan.changes) {
        const scene = scenes.get(change?.sceneId);
        const index = change?.cut - 1;
        const original = scene?.cuts[index];
        if (!Number.isInteger(change?.cut) || !original || originalId(scene, index) !== change.id || seen.has(change.id)
            || !change.before || !change.after || !Object.keys(change.after).length) throw Error('計画書のイベントIDが一致しません。');
        seen.add(change.id);
        const data = { ...original };
        for (const [key, value] of Object.entries(change.after)) {
            if ((original[key] ?? null) !== change.before[key]) throw Error('本編の値が計画書の変更前データと一致しません。');
            if (value === null) delete data[key];
            else data[key] = value;
        }
        validate(data, original);
        const draft = imported.get(scene.id) ?? originalDraft(scene);
        draft.cuts[index] = { id: change.id, data, note: '' };
        imported.set(scene.id, draft);
    }
    return imported;
}

export function readPlan(plan, scenes, validate) {
    if (plan?.format === 'recauses-adv-plan-v1') return readLegacy(plan, scenes, validate);
    if (plan?.format !== planFormat || !Array.isArray(plan.scenes)) throw Error('対応するJSON計画書を選んでください。');
    const imported = new Map();
    for (const entry of plan.scenes) {
        const scene = scenes.get(entry?.id);
        if (!scene || imported.has(scene.id) || typeof entry.note !== 'string' || !Array.isArray(entry.cuts)) {
            throw Error('計画書のADVパートが一致しません。');
        }
        if (!Array.isArray(entry.before) || entry.before.length !== scene.cuts.length || entry.before.some((before, index) =>
            !before || !sameCut(before, scene.cuts[index]))) throw Error('本編のコマが計画書の変更前データと一致しません。');

        const originals = new Map(scene.cuts.map((data, index) => [originalId(scene, index), { data, index }]));
        const used = new Set();
        let lastIndex = -1;
        const cuts = entry.cuts.map(cut => {
            const original = originals.get(cut?.id);
            const newId = typeof cut?.id === 'string' && cut.id.startsWith(scene.id + '/new-')
                && /^[\w-]+$/.test(cut.id.slice(scene.id.length + 5));
            if ((!original && !newId) || used.has(cut.id) || typeof cut.note !== 'string'
                || (original && original.index <= lastIndex)) {
                throw Error('計画書のコマIDまたは順序が不正です。');
            }
            used.add(cut.id);
            if (original) lastIndex = original.index;
            validate(cut.data, original?.data ?? {});
            return { id: cut.id, data: cut.data, note: cut.note };
        });
        imported.set(scene.id, { note: entry.note, cuts });
    }
    return imported;
}

export function toMarkdown(plan, scenes, sceneLabel, fieldNames) {
    const cell = value => value === null || value === undefined ? '（設定なし）' : String(value).replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '\\|').replaceAll('\n', '<br>') || '（空欄）';
    const lines = ['# RE:CAUSES ADVイベント調整計画書', '', 'ゲーム v' + plan.gameVersion, ''];
    for (const entry of plan.scenes) {
        const scene = scenes.get(entry.id);
        const before = new Map(entry.before.map((data, index) => [originalId(scene, index), data]));
        const remaining = new Set(entry.cuts.map(cut => cut.id));
        lines.push('## ' + sceneLabel(scene), '');
        if (entry.note) lines.push('**パート全体への申し送り**', '', cell(entry.note), '');
        for (const [id, data] of before) {
            if (!remaining.has(id)) lines.push('- 削除 \`' + id + '\` — ' + cell(data.text || data.speaker), '');
        }
        for (const [index, cut] of entry.cuts.entries()) {
            const old = before.get(cut.id);
            if (old && sameCut(old, cut.data) && !cut.note) continue;
            lines.push('### ' + (index + 1) + 'コマ目 ' + (old ? '調整' : '挿入'), '', 'イベントID \`' + cut.id + '\`', '');
            if (!old) {
                const previous = entry.cuts[index - 1];
                const next = entry.cuts[index + 1];
                if (previous) lines.push('直前のコマ \`' + previous.id + '\`', '');
                if (next) lines.push('直後のコマ \`' + next.id + '\`', '');
            }
            if (cut.note) lines.push('**このコマへの申し送り**', '', cell(cut.note), '');
            const keys = [...new Set([...Object.keys(old ?? {}), ...Object.keys(cut.data)])]
                .filter(key => !Object.is(old?.[key], cut.data[key]));
            if (keys.length) {
                lines.push('| 項目 | 変更前 | 変更後 |', '| --- | --- | --- |');
                for (const key of keys) lines.push('| ' + (fieldNames[key] ?? key) + ' | ' + cell(old?.[key]) + ' | ' + cell(cut.data[key]) + ' |');
                lines.push('');
            }
        }
    }
    return lines.join('\n');
}
