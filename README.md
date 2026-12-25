# Sistema de Tickets IT

![License](https://img.shields.io/badge/license-MIT-green)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-online-222222?logo=githubpages&logoColor=white)
![Version](https://img.shields.io/badge/version-2.1-blue)

Demostración de un sistema de tickets de soporte técnico, con un portal para clientes y un panel de administración que comparten los mismos datos.

> [!NOTE]
> No hay servidor: los tickets se guardan en el navegador (`localStorage`) y el panel de administración no pide contraseña. Para usarlo en una empresa haría falta añadir un backend con usuarios.

## 🌐 Demo en vivo

El proyecto está disponible en GitHub Pages:  
🔗 [Ver demo](https://mayky23.github.io/Ticket-Management/)


- **Página de Inicio**:
  - Acceso diferenciado para clientes y administradores (Creada unicamente para mostrar ambas opciones al público)

![Vista previa del sistema de tickets](./imgs/foto1.png)

## 🚀 Características principales

- **Portal del Cliente**:
  - Creación de nuevos tickets
  - Seguimiento del estado buscando por email
  - Mensajes que el equipo marca como visibles

![Portal del cliente](./imgs/foto3.png)

- **Panel de Administración**:
  - Totales por estado
  - Filtros por estado, prioridad, fecha y texto
  - Asignación a técnicos y cambio de estado
  - Comentarios internos o visibles para el cliente

![Panel de administración](./imgs/foto2.png)

Abre los dos en pestañas distintas: lo que cambias en uno aparece al momento en el otro.

## 🖥️ Tecnologías utilizadas

- HTML5 semántico
- CSS3 moderno (Flexbox, Grid, variables CSS)
- JavaScript vanilla
- [Font Awesome](https://fontawesome.com/) para iconos
- GitHub Pages para hosting

## 📁 Estructura

```
Ticket-Management/
├── index.html      # Página de inicio
├── js/tickets.js   # Datos y reglas, compartidos por los dos portales
├── admin/          # Panel de administración
├── cliente/        # Portal del cliente
└── tests/          # Pruebas de js/tickets.js
```

## 🧪 Pruebas

Con Node 18 o superior, sin instalar nada:

```bash
node --test tests/*.test.js
```

---

## Licencia

Distribuido bajo licencia [MIT](LICENSE). © 2026 Miguel Ángel Roldán de Haro ([Mayky23](https://github.com/Mayky23)).
