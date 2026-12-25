// Datos y reglas de los tickets, compartidos por el portal del cliente y el panel de administración.
// Se guardan en el navegador (localStorage). No usa el DOM, así que se puede probar con Node.
globalThis.Tickets = (() => {
    const STORAGE_KEY = 'ticket-management';
    const FIRST_ID = 1001;

    const STATUSES = { 'abierto': 'Abierto', 'en-proceso': 'En proceso', 'resuelto': 'Resuelto', 'cerrado': 'Cerrado' };
    const PRIORITIES = { alta: 'Alta', media: 'Media', baja: 'Baja' };
    const CATEGORIES = {
        hardware: 'Hardware', software: 'Software', red: 'Red/Conectividad', email: 'Email',
        impresoras: 'Impresoras', acceso: 'Acceso/Permisos', otro: 'Otro'
    };
    const TECHNICIANS = { 1: 'Juan Pérez', 2: 'María Gómez', 3: 'Carlos Ruiz' };

    // Todo lo que escribe una persona pasa por aquí antes de ir a innerHTML.
    function escapeHtml(value) {
        const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        return String(value ?? '').replace(/[&<>"']/g, (char) => entities[char]);
    }

    function formatDate(iso, withTime = false) {
        const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
        if (withTime) {
            Object.assign(options, { hour: '2-digit', minute: '2-digit' });
        }
        return new Date(iso).toLocaleString('es-ES', options);
    }

    // Fecha local en formato AAAA-MM-DD, como la de <input type="date">.
    function localDay(iso) {
        const date = new Date(iso);
        const pad = (number) => String(number).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    }

    function exampleTickets(now) {
        const hoursAgo = (hours) => new Date(now.getTime() - hours * 3600000).toISOString();
        const examples = [
            ['Sin acceso a la red en el edificio central', 'Desde esta mañana los equipos no pueden acceder a la red interna. Afecta a todos los departamentos.', 'red', 'alta', 'en-proceso', 'laura@empresa.com', 1, 3, [['Juan Pérez', 'He identificado un fallo en un módulo del switch principal.', false], ['Juan Pérez', 'Estamos cambiando la pieza. Calculamos una hora más.', true]]],
            ['La impresora de la planta 2 atasca el papel', 'Se atasca cada tres o cuatro hojas desde que se cambió el tóner.', 'impresoras', 'media', 'abierto', 'pedro@empresa.com', null, 6, []],
            ['No me llegan los correos de clientes', 'Los correos internos sí llegan, pero los de fuera de la empresa no.', 'email', 'alta', 'abierto', 'sofia@empresa.com', null, 9, []],
            ['Permisos para la carpeta de Contabilidad', 'He cambiado de puesto y necesito acceso de lectura.', 'acceso', 'media', 'resuelto', 'laura@empresa.com', 2, 30, [['María Gómez', 'Permisos asignados. Cierra sesión y vuelve a entrar.', true]]],
            ['El portátil se apaga solo', 'Se apaga a los diez minutos aunque esté enchufado.', 'hardware', 'alta', 'en-proceso', 'diego@empresa.com', 3, 27, []],
            ['Instalar el programa de diseño', 'Lo necesito para el proyecto del nuevo catálogo.', 'software', 'baja', 'abierto', 'marta@empresa.com', null, 50, []],
            ['Monitor con parpadeos', 'El segundo monitor parpadea cuando abro varias ventanas.', 'hardware', 'baja', 'cerrado', 'pedro@empresa.com', 3, 120, [['Carlos Ruiz', 'Era el cable HDMI. Cambiado.', true]]],
            ['La VPN pide la contraseña cada pocos minutos', 'Solo me pasa trabajando desde casa.', 'red', 'media', 'en-proceso', 'diego@empresa.com', 1, 72, []],
            ['Restablecer la contraseña del ERP', 'He superado el número de intentos.', 'acceso', 'media', 'cerrado', 'sofia@empresa.com', 2, 200, []],
            ['Excel se cierra al abrir el informe mensual', 'Con otros archivos funciona bien.', 'software', 'media', 'resuelto', 'marta@empresa.com', 2, 96, []],
            ['WiFi lento en la sala de reuniones', 'Las videollamadas se cortan por las tardes.', 'red', 'baja', 'abierto', 'laura@empresa.com', null, 55, []],
            ['Teclado con teclas que no responden', 'Fallan la E y la barra espaciadora.', 'hardware', 'baja', 'resuelto', 'pedro@empresa.com', 3, 150, []]
        ];
        return examples
            .sort((a, b) => b[7] - a[7])
            .map(([title, description, category, priority, status, email, assignee, hours, comments], index) => ({
                id: FIRST_ID + index, title, description, category, priority, status, email, assignee,
                createdAt: hoursAgo(hours),
                updatedAt: hoursAgo(hours / 2),
                comments: comments.map(([author, text, visible]) => ({ author, text, visible, date: hoursAgo(hours / 2) }))
            }));
    }

    function validate(data) {
        const ticket = {
            title: String(data.title ?? '').trim(),
            description: String(data.description ?? '').trim(),
            category: data.category,
            priority: data.priority,
            email: String(data.email ?? '').trim().toLowerCase()
        };
        if (!ticket.title) throw new Error('Escribe un título.');
        if (!ticket.description) throw new Error('Describe el problema.');
        if (!Object.hasOwn(CATEGORIES, ticket.category)) throw new Error('Elige una categoría.');
        if (!Object.hasOwn(PRIORITIES, ticket.priority)) throw new Error('Elige una prioridad.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ticket.email)) throw new Error('El email no es válido.');
        return ticket;
    }

    function createStore(storage, clock = () => new Date()) {
        function save(tickets) {
            storage.setItem(STORAGE_KEY, JSON.stringify(tickets));
        }

        // Se lee siempre del navegador: el otro portal puede estar abierto en otra pestaña.
        function read() {
            try {
                const saved = JSON.parse(storage.getItem(STORAGE_KEY));
                if (Array.isArray(saved)) return saved;
            } catch {
                // Datos dañados: se empieza de nuevo con los ejemplos.
            }
            const examples = exampleTickets(clock());
            save(examples);
            return examples;
        }

        function change(id, modify) {
            const tickets = read();
            const ticket = tickets.find((item) => item.id === Number(id));
            if (!ticket) throw new Error(`No existe el ticket #${id}.`);
            modify(ticket);
            ticket.updatedAt = clock().toISOString();
            save(tickets);
            return ticket;
        }

        return {
            list({ status = '', priority = '', date = '', email = '', text = '' } = {}) {
                const search = text.trim().toLowerCase().replace(/^#/, '');
                const owner = email.trim().toLowerCase();
                return read()
                    .filter((ticket) => !status || ticket.status === status)
                    .filter((ticket) => !priority || ticket.priority === priority)
                    .filter((ticket) => !date || localDay(ticket.createdAt) === date)
                    .filter((ticket) => !owner || ticket.email === owner)
                    .filter((ticket) => !search
                        || [`it-${ticket.id}`, ticket.title, ticket.email].some((field) => field.toLowerCase().includes(search)))
                    .sort((a, b) => b.id - a.id);
            },
            get: (id) => read().find((ticket) => ticket.id === Number(id)) ?? null,
            count() {
                const totals = Object.fromEntries(Object.keys(STATUSES).map((status) => [status, 0]));
                read().forEach((ticket) => { totals[ticket.status] += 1; });
                return totals;
            },
            create(data) {
                const valid = validate(data);
                const tickets = read();
                const now = clock().toISOString();
                const ticket = {
                    id: Math.max(FIRST_ID - 1, ...tickets.map((item) => item.id)) + 1,
                    ...valid, status: 'abierto', assignee: null, createdAt: now, updatedAt: now, comments: []
                };
                save([...tickets, ticket]);
                return ticket;
            },
            setStatus(id, status) {
                if (!Object.hasOwn(STATUSES, status)) throw new Error('Estado no válido.');
                return change(id, (ticket) => { ticket.status = status; });
            },
            assign(id, technician) {
                if (technician && !Object.hasOwn(TECHNICIANS, technician)) throw new Error('Técnico no válido.');
                return change(id, (ticket) => { ticket.assignee = technician ? Number(technician) : null; });
            },
            addComment(id, { author, text, visible = false }) {
                const content = String(text ?? '').trim();
                if (!content) throw new Error('El comentario está vacío.');
                return change(id, (ticket) => {
                    ticket.comments.push({ author, text: content, visible: Boolean(visible), date: clock().toISOString() });
                });
            },
            reset: () => save(exampleTickets(clock()))
        };
    }

    return { STORAGE_KEY, STATUSES, PRIORITIES, CATEGORIES, TECHNICIANS, createStore, escapeHtml, formatDate, localDay };
})();
