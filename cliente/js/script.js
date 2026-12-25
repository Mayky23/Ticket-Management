document.addEventListener('DOMContentLoaded', () => {
    const { STORAGE_KEY, STATUSES, PRIORITIES, CATEGORIES, createStore, escapeHtml, formatDate } = globalThis.Tickets;
    const store = createStore(window.localStorage);

    const form = document.getElementById('ticketForm');
    const formMessage = document.getElementById('formMessage');
    const searchForm = document.getElementById('searchForm');
    const searchEmail = document.getElementById('searchEmail');
    const ticketsList = document.getElementById('ticketsList');
    const modal = document.getElementById('ticketModal');
    const details = document.getElementById('ticketDetails');
    const currentUser = document.getElementById('currentUser');

    let email = '';
    let openTicket = null;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));

        try {
            const ticket = store.create({ ...data, email: data.userEmail });
            form.reset();
            showMessage('success', `Ticket #IT-${ticket.id} creado. Puedes seguir su estado en "Mis tickets".`);
            showTicketsOf(ticket.email);
        } catch (error) {
            showMessage('error', error.message);
        }
    });

    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        showTicketsOf(searchEmail.value);
    });

    ticketsList.addEventListener('click', (event) => {
        const item = event.target.closest('[data-id]');
        if (item) {
            openTicket = item.dataset.id;
            renderDetails();
            modal.showModal();
        }
    });

    modal.addEventListener('click', (event) => {
        if (event.target === modal || event.target.closest('.close')) {
            modal.close();
        }
    });
    modal.addEventListener('close', () => { openTicket = null; });

    // El panel de administración puede estar abierto en otra pestaña.
    window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY) {
            renderList();
            renderDetails();
        }
    });

    function showMessage(type, text) {
        formMessage.className = `form-message ${type}`;
        formMessage.textContent = text;
    }

    function showTicketsOf(value) {
        email = value.trim().toLowerCase();
        searchEmail.value = email;
        currentUser.textContent = email || 'Invitado';
        renderList();
    }

    function statusBadge(ticket) {
        return `<span class="ticket-status status-${ticket.status}">${STATUSES[ticket.status]}</span>`;
    }

    function renderList() {
        if (!email) {
            return;
        }

        const tickets = store.list({ email });
        ticketsList.innerHTML = tickets.length === 0
            ? `<div class="empty-state">
                    <i class="fas fa-inbox" aria-hidden="true"></i>
                    <h3>No se encontraron tickets</h3>
                    <p>No hay tickets registrados con este email.</p>
                </div>`
            : tickets.map((ticket) => `
                <button type="button" class="ticket-item ${ticket.status}" data-id="${ticket.id}">
                    <span class="ticket-header">
                        <span class="ticket-id">#IT-${ticket.id}</span>
                        ${statusBadge(ticket)}
                    </span>
                    <strong class="ticket-title">${escapeHtml(ticket.title)}</strong>
                    <span class="ticket-summary">${escapeHtml(ticket.description)}</span>
                    <span class="ticket-date"><i class="fas fa-calendar" aria-hidden="true"></i> ${formatDate(ticket.createdAt)}</span>
                </button>`).join('');
    }

    function renderDetails() {
        const ticket = openTicket && store.get(openTicket);
        if (!ticket) {
            return;
        }

        // Los comentarios internos del equipo no se muestran al cliente.
        const updates = ticket.comments.filter((comment) => comment.visible);
        const field = (label, value) => `<div class="form-group"><span class="field-label">${label}</span><p>${value}</p></div>`;

        details.innerHTML = `
            <h2 id="ticketModalTitle">Ticket #IT-${ticket.id} ${statusBadge(ticket)}</h2>
            ${field('Título', escapeHtml(ticket.title))}
            ${field('Descripción', escapeHtml(ticket.description))}
            <div class="ticket-fields">
                ${field('Categoría', CATEGORIES[ticket.category])}
                ${field('Prioridad', PRIORITIES[ticket.priority])}
                ${field('Creado', formatDate(ticket.createdAt, true))}
                ${field('Última actualización', formatDate(ticket.updatedAt, true))}
            </div>
            ${updates.length === 0 ? '' : `
                <h3>Mensajes del equipo</h3>
                ${updates.map((comment) => `
                    <div class="comment">
                        <p><strong>${escapeHtml(comment.author)}</strong> <small>${formatDate(comment.date, true)}</small></p>
                        <p>${escapeHtml(comment.text)}</p>
                    </div>`).join('')}`}
        `;
    }
});
