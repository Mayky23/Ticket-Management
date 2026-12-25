document.addEventListener('DOMContentLoaded', () => {
    const {
        STORAGE_KEY, STATUSES, PRIORITIES, CATEGORIES, TECHNICIANS, createStore, escapeHtml, formatDate, localDay
    } = globalThis.Tickets;
    const store = createStore(window.localStorage);
    const PAGE_SIZE = 10;

    const element = (id) => document.getElementById(id);
    const filters = {
        status: element('status-filter'),
        priority: element('priority-filter'),
        date: element('date-filter'),
        text: element('search')
    };
    const tableBody = element('tickets-body');
    const pagination = element('pagination');
    const modal = element('ticket-modal');
    const modalStatus = element('change-status');
    const modalAssignee = element('change-assignee');
    const newComment = element('new-comment');
    const commentVisible = element('comment-visible');

    let page = 1;
    let openTicket = null;

    fillSelect(filters.status, STATUSES);
    fillSelect(filters.priority, PRIORITIES);
    fillSelect(modalStatus, STATUSES);
    fillSelect(modalAssignee, TECHNICIANS);
    render();

    // ---------- Eventos ----------
    Object.values(filters).forEach((input) => input.addEventListener('input', () => {
        page = 1;
        render();
    }));

    element('clear-filters').addEventListener('click', () => {
        Object.values(filters).forEach((input) => { input.value = ''; });
        page = 1;
        render();
    });

    element('reset-data').addEventListener('click', () => {
        if (window.confirm('Se borrarán todos los tickets y volverán los de ejemplo. ¿Continuar?')) {
            store.reset();
            page = 1;
            render();
        }
    });

    tableBody.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');
        if (!button) {
            return;
        }

        const { id } = button.closest('tr').dataset;
        if (button.dataset.action === 'open') {
            openModal(id);
        } else {
            store.setStatus(id, button.dataset.action);
            render();
        }
    });

    tableBody.addEventListener('change', (event) => {
        if (event.target.matches('.assign-select')) {
            store.assign(event.target.closest('tr').dataset.id, event.target.value);
            render();
        }
    });

    pagination.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-page]');
        if (button) {
            page = Number(button.dataset.page);
            render();
        }
    });

    modal.addEventListener('click', (event) => {
        if (event.target === modal || event.target.closest('.close')) {
            modal.close();
        }
    });
    modal.addEventListener('close', () => { openTicket = null; });

    element('save-ticket').addEventListener('click', () => {
        // Un comentario a medio escribir también se guarda.
        if (newComment.value.trim()) {
            addComment();
        }
        store.setStatus(openTicket, modalStatus.value);
        store.assign(openTicket, modalAssignee.value);
        modal.close();
        render();
    });

    element('close-ticket').addEventListener('click', () => {
        store.setStatus(openTicket, 'cerrado');
        modal.close();
        render();
    });

    element('add-comment').addEventListener('click', () => {
        if (newComment.value.trim()) {
            addComment();
            renderComments(store.get(openTicket));
            render();
        }
    });

    // El cliente puede crear tickets desde otra pestaña.
    window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY) {
            render();
            if (openTicket) {
                renderComments(store.get(openTicket));
            }
        }
    });

    // ---------- Tabla ----------
    function render() {
        const totals = store.count();
        Object.keys(STATUSES).forEach((status) => { element(`total-${status}`).textContent = totals[status]; });

        const tickets = store.list({
            status: filters.status.value,
            priority: filters.priority.value,
            date: filters.date.value,
            text: filters.text.value
        });
        const pages = Math.max(1, Math.ceil(tickets.length / PAGE_SIZE));
        page = Math.min(page, pages);
        const first = (page - 1) * PAGE_SIZE;
        const visible = tickets.slice(first, first + PAGE_SIZE);

        element('tickets-summary').textContent = tickets.length === 0
            ? 'Sin resultados'
            : `Mostrando ${first + 1}-${first + visible.length} de ${tickets.length} tickets`;
        tableBody.innerHTML = visible.length > 0
            ? visible.map(ticketRow).join('')
            : '<tr><td colspan="8" class="no-results">No hay tickets con esos filtros.</td></tr>';
        renderPagination(pages);
    }

    function ticketRow(ticket) {
        const action = (name, style, icon, label) => ticket.status === name ? '' : `
            <button type="button" class="btn btn-small ${style}" data-action="${name}" title="${label}" aria-label="${label}">
                <i class="fas ${icon}" aria-hidden="true"></i>
            </button>`;

        return `
            <tr data-id="${ticket.id}">
                <td class="ticket-id">#IT-${ticket.id}</td>
                <td class="ticket-title" title="${escapeHtml(ticket.title)}">${escapeHtml(ticket.title)}</td>
                <td><span class="status-badge status-${ticket.status}">${STATUSES[ticket.status]}</span></td>
                <td><span class="priority-badge priority-${ticket.priority}">${PRIORITIES[ticket.priority]}</span></td>
                <td>${escapeHtml(ticket.email)}</td>
                <td>${localDay(ticket.createdAt)}</td>
                <td>
                    <select class="assign-select" aria-label="Técnico del ticket IT-${ticket.id}">
                        ${options(TECHNICIANS, ticket.assignee)}
                    </select>
                </td>
                <td>
                    <div class="action-buttons">
                        ${action('open', 'btn-comment', 'fa-comment', 'Ver y comentar')}
                        ${action('en-proceso', 'btn-progress', 'fa-spinner', 'Marcar en proceso')}
                        ${action('resuelto', 'btn-resolve', 'fa-check', 'Marcar resuelto')}
                        ${action('cerrado', 'btn-close', 'fa-times', 'Cerrar ticket')}
                    </div>
                </td>
            </tr>`;
    }

    function renderPagination(pages) {
        const button = (target, label, name, extra = '') =>
            `<button type="button" data-page="${target}" aria-label="${name}" ${extra}>${label}</button>`;
        const numbers = Array.from({ length: pages }, (_, index) => index + 1)
            .map((number) => button(number, number, `Página ${number}`, number === page ? 'class="active" aria-current="page"' : ''));

        pagination.innerHTML = [
            button(page - 1, '&laquo;', 'Página anterior', page === 1 ? 'disabled' : ''),
            ...numbers,
            button(page + 1, '&raquo;', 'Página siguiente', page === pages ? 'disabled' : '')
        ].join('');
    }

    // ---------- Ventana del ticket ----------
    function openModal(id) {
        const ticket = store.get(id);
        openTicket = id;

        element('ticket-modal-title').textContent = `Gestionar Ticket #IT-${ticket.id}`;
        element('detail-title').textContent = ticket.title;
        element('detail-description').textContent = ticket.description;
        element('detail-category').textContent = CATEGORIES[ticket.category];
        element('detail-priority').textContent = PRIORITIES[ticket.priority];
        element('detail-created').textContent = formatDate(ticket.createdAt, true);
        element('detail-updated').textContent = formatDate(ticket.updatedAt, true);
        element('detail-email').textContent = ticket.email;
        modalStatus.value = ticket.status;
        modalAssignee.value = ticket.assignee ?? '';
        newComment.value = '';
        commentVisible.checked = false;
        renderComments(ticket);
        modal.showModal();
    }

    function renderComments(ticket) {
        element('comments-list').innerHTML = ticket.comments.length === 0
            ? '<p class="no-results">Todavía no hay comentarios.</p>'
            : ticket.comments.map((comment) => `
                <div class="comment">
                    <div class="comment-header">
                        <span>${escapeHtml(comment.author)} · ${comment.visible ? 'Visible para el cliente' : 'Interno'}</span>
                        <span>${formatDate(comment.date, true)}</span>
                    </div>
                    <div class="comment-content">${escapeHtml(comment.text)}</div>
                </div>`).join('');
    }

    function addComment() {
        store.addComment(openTicket, { author: 'Admin', text: newComment.value, visible: commentVisible.checked });
        newComment.value = '';
        commentVisible.checked = false;
    }

    // ---------- Desplegables ----------
    function options(values, selected) {
        const list = Object.entries(values)
            .map(([value, label]) => `<option value="${value}" ${String(selected) === value ? 'selected' : ''}>${label}</option>`);
        return `<option value="">Sin asignar</option>${list.join('')}`;
    }

    function fillSelect(select, values) {
        Object.entries(values).forEach(([value, label]) => select.add(new Option(label, value)));
    }
});
