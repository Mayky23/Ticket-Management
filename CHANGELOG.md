# Changelog

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [2.1] - 2026-12-25

### Añadido
- Los dos portales comparten los tickets: lo que crea el cliente aparece en el panel de administración, y al revés.
- Los tickets se conservan al recargar la página.
- El panel funciona de verdad: totales, filtros, búsqueda, paginación, asignación, estados y comentarios. Antes mostraba cifras y un ticket fijos.
- Comentarios internos o visibles para el cliente.
- Tickets de ejemplo, que se pueden restaurar.
- Pruebas en `tests/`.

### Corregido
- El texto de los tickets y comentarios se interpretaba como HTML, así que alguien podía ejecutar código en el navegador de otra persona.
- La búsqueda por email distinguía mayúsculas.
- Se anunciaban avisos por email que no existen.
- Las capturas del README estaban intercambiadas.

### Cambiado
- Las ventanas se cierran con `Escape` y se pueden usar con el teclado.

## Versiones anteriores

| Versión | Fecha |
| --- | --- |
| 2.0.1 | 2025-07-03 |
| 2.0 | 2025-07-03 |
| 1.1 | 2025-07-03 |
| 1.0 | 2025-07-01 |

[2.1]: https://github.com/Mayky23/Ticket-Management/releases/tag/v2.1.0
