// Pruebas de los datos y reglas de los tickets. Solo necesitan Node 18 o superior:
//
//   node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/tickets.js');

const { STORAGE_KEY, createStore, escapeHtml } = globalThis.Tickets;

function newStore(initial) {
    const data = new Map(initial === undefined ? [] : [[STORAGE_KEY, initial]]);
    const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
    return { storage, store: createStore(storage, () => new Date('2026-12-25T10:00:00')) };
}

const valid = { title: 'No va la VPN', description: 'Desde casa', category: 'red', priority: 'alta', email: 'Ana@Empresa.com ' };

test('un ticket nuevo lo ven los dos portales', () => {
    const { storage, store } = newStore('[]');
    const ticket = store.create(valid);
    const otherTab = createStore(storage);
    assert.equal(ticket.status, 'abierto');
    assert.equal(otherTab.get(ticket.id).title, 'No va la VPN');
    assert.equal(otherTab.count().abierto, 1);
});

test('los números de ticket no se repiten', () => {
    const { store } = newStore();
    const ids = [store.create(valid).id, store.create(valid).id, ...store.list().map((ticket) => ticket.id)];
    assert.equal(new Set(ids).size, store.list().length);
});

test('el cliente encuentra sus tickets sin importar las mayúsculas', () => {
    const { store } = newStore('[]');
    store.create(valid);
    assert.equal(store.list({ email: ' ANA@empresa.com' }).length, 1);
    assert.equal(store.list({ email: 'otra@empresa.com' }).length, 0);
});

test('no acepta tickets incompletos', () => {
    const { store } = newStore('[]');
    [{ title: '  ' }, { description: '' }, { category: 'nada' }, { category: 'toString' }, { priority: '' }, { email: 'ana@' }]
        .forEach((change) => assert.throws(() => store.create({ ...valid, ...change }), Error, JSON.stringify(change)));
    assert.equal(store.list().length, 0);
});

test('filtra por estado, prioridad, fecha y texto', () => {
    const { store } = newStore('[]');
    const first = store.create(valid);
    const second = store.create({ ...valid, title: 'Impresora sin tóner', priority: 'baja' });
    store.setStatus(second.id, 'resuelto');
    const ids = (filters) => store.list(filters).map((ticket) => ticket.id);
    assert.deepEqual(ids({ status: 'resuelto' }), [second.id]);
    assert.deepEqual(ids({ priority: 'alta' }), [first.id]);
    assert.deepEqual(ids({ date: '2026-12-25' }), [second.id, first.id]);
    assert.deepEqual(ids({ date: '2026-12-24' }), []);
    assert.deepEqual(ids({ text: `#IT-${first.id}` }), [first.id]);
    assert.deepEqual(ids({ text: 'tóner' }), [second.id]);
    assert.deepEqual(ids({ status: 'resuelto', priority: 'alta' }), []);
});

test('asigna, comenta y cambia el estado', () => {
    const { store } = newStore('[]');
    const { id } = store.create(valid);
    store.assign(id, '2');
    store.addComment(id, { author: 'Admin', text: ' Revisado ', visible: true });
    store.setStatus(id, 'en-proceso');
    const ticket = store.get(id);
    assert.equal(ticket.assignee, 2);
    assert.equal(ticket.status, 'en-proceso');
    assert.deepEqual([ticket.comments[0].text, ticket.comments[0].visible], ['Revisado', true]);
    store.assign(id, '');
    assert.equal(store.get(id).assignee, null);
    assert.throws(() => store.setStatus(id, 'inventado'));
    assert.throws(() => store.addComment(id, { author: 'Admin', text: ' ' }));
    assert.throws(() => store.setStatus(9999, 'abierto'));
});

test('empieza con ejemplos si no hay datos o están dañados', () => {
    [undefined, 'esto no es json', '{"a":1}'].forEach((initial) => {
        const { store } = newStore(initial);
        const total = Object.values(store.count()).reduce((sum, value) => sum + value, 0);
        assert.equal(total, store.list().length);
        assert.ok(total > 10);
    });
});

test('escapeHtml neutraliza el HTML', () => {
    assert.equal(escapeHtml('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    assert.equal(escapeHtml(null), '');
});
