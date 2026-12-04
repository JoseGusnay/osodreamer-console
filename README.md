# OsoDreamer Console

Una consola de desarrollador ligera y agnóstica del framework para aplicaciones web.
Perfecta para depuración en móvil, entornos de staging o pruebas en dispositivos donde no tienes acceso a las DevTools.

![OsoDreamer Console Demo](https://via.placeholder.com/800x400?text=OsoDreamer+Console+Preview)

> [!WARNING]
> **SOLO PARA DESARROLLO**: Esta librería interactúa con la función `eval()` e intercepta cabeceras de red protegidas para fines de depuración. **NO** es segura para entornos de producción. Asegúrate de eliminar este código o importarlo condicionalmente solo en builds de `development` o `staging`.

## Características

- 🖥️ **Consola Virtual**: Captura `console.log`, `warn`, `error`, e `info` con **Deduplicación** y **Stack Traces de Error**.
- 🌐 **Inspector de Red**: Intercepta peticiones `Fetch` y `XHR` con URL, cabeceras y cuerpos; copia la URL o la petición como cURL.
- 🃏 **Sistema de Mocking**: Crea, alterna y gestiona mocks de red directamente desde la UI o código.
- ⚡ **Monitor del Sistema**: Rastreo de FPS y uso de Memoria en tiempo real.
- 💾 **Visor de Almacenamiento**: Ve y gestiona `localStorage` y `sessionStorage`.
- 🎨 **Totalmente Personalizable**: Soporte para temas y botón disparador arrastrable.
- 📱 **Pensado para el celular**: Botones de 44 px, textos legibles, sin diálogos nativos (funciona dentro de webviews de Android e iOS), copiar sin HTTPS, borrar con **Deshacer** y un botón para agrandar el panel a pantalla completa.
- 🧩 **Sitios dentro de iframes**: Una shell que muestra otros sitios en un `<iframe>` ve en su panel la consola, los errores y la red de todos ellos, separados por sitio y por paso. Ver [Sitios dentro de iframes](#sitios-dentro-de-iframes-shell--agente-).
- 🌍 **Español e inglés**: Opción `locale`.
- 🔌 **Plugins**: Agrega pestañas propias al panel con `use()`.
- 🔷 **Listo para TypeScript**: Escrito en TS con definiciones de tipos completas incluidas.
- 📦 **Cero Dependencias**: Ligero y fácil de integrar.

## Instalación

```bash
npm install osodreamer-web-console
```

## Uso

Importa e inicializa la consola en el punto de entrada de tu aplicación (e.g., `main.ts`, `index.js`).

```javascript
import OsoDreamerConsole from 'osodreamer-web-console';

// Inicialización Recomendada (El método estático evita advertencias de "variable no usada")
OsoDreamerConsole.init();
```

### Uso con TypeScript

La librería incluye definiciones de tipos integradas. Puedes importar interfaces para una configuración estrictamente tipada:

```typescript
import OsoDreamerConsole, { ConsoleConfig } from 'osodreamer-web-console';

const config: ConsoleConfig = {
    theme: {
        primary: '#6366f1' // Auto-completado habilitado
    }
};

OsoDreamerConsole.init(config);
```

### Con Configuración

Puedes personalizar el comportamiento y apariencia de la consola:

```javascript
OsoDreamerConsole.init({
    maxLogs: 200, // Límite de logs almacenados
    theme: {
        primary: '#10b981',    // Color de Acento/Marca
        background: 'rgba(22, 22, 24, 0.95)',
        text: '#ecfdf5'
    },
    trigger: {
        position: 'bottom-right', // 'bottom-left', 'top-right', 'top-left'
        color: '#059669',
        text: 'DEBUG' // Opcional: Cambia el punto flotante por un botón de texto
    }
});
```

Para usarlo directamente en el navegador (vía CDN o UMD):

```html
<script src="path/to/osodreamer-console.umd.js"></script>
<script>
    new window.OsoDreamerConsole();
</script>
```

## API de Configuración

| Opción | Tipo | Por Defecto | Descripción |
|---|---|---|---|
| `maxLogs` | `number` | `300` | Número máximo de entradas de log a mantener en memoria. |
| `theme` | `object` | `{}` | Personalizar colores. |
| `trigger` | `object` | `{}` | Personalizar el botón flotante. |
| `locale` | `'en' \| 'es'` | `'en'` | Idioma de la interfaz. |
| `frames` | `object \| '*'` | — | Sitios (iframes) cuyos logs acepta el panel. Ver [Sitios dentro de iframes](#sitios-dentro-de-iframes-shell--agente-). |

### Objeto Theme
```typescript
{
    primary?: string;    // Color de acento (por defecto: azul)
    background?: string; // Fondo del panel
    text?: string;       // Color de texto principal
}
```

### Objeto Trigger
```typescript
{
    color?: string;      // Color de fondo del botón
    text?: string;       // Si se establece, renderiza texto en lugar de un punto
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}
```

## Network Mocking (Simulación de Red) 🃏

OsoDreamer Console te permite interceptar y simular (mock) peticiones HTTP (`fetch` o `XHR`) directamente desde el navegador. Esto es útil para simular respuestas de API, probar estados de error o trabajar sin conexión.

### 1. API Programática

Puedes programar mocks al inicializar o en tiempo de ejecución, usando la instancia que devuelve `init()`.

```typescript
const consola = OsoDreamerConsole.init();

// Añadir una regla de mock
consola.store.addMock({
  id: 'mock-auth',
  active: true,
  method: 'POST', // 'GET', 'POST', 'PUT', 'DELETE' o '*'
  urlPattern: '/api/login', // Strings son tratados como coincidencias "contiene"
  status: 200,
  responseBody: '{"token": "fake-jwt-123", "user": "admin"}',
  delay: 1000 // Simular 1s de latencia de red
});

// Mockear un Error 500
consola.store.addMock({
  id: 'mock-error',
  active: true,
  method: 'GET',
  urlPattern: '/api/users',
  status: 500,
  responseBody: '{"error": "Error Interno del Servidor"}',
  delay: 200
});

// Alternar un mock por ID
consola.store.toggleMock('mock-auth');

// Eliminar un mock
consola.store.removeMock('mock-error');
```

### 2. Gestión desde la UI

También puedes gestionar mocks visualmente sin escribir código:

1. Abre la Consola y navega a la pestaña **Mocks**.
2. Toca **Nuevo mock** y completa el formulario (dentro del panel, sin ventanas del navegador):
    - **Método**: uno en particular o *Todos*.
    - **La URL contiene**: parte de la dirección que debe coincidir (por ejemplo `/api/login`).
    - **Código de estado**: entre `200` y `599`.
    - **Respuesta**: JSON o texto. Si no es JSON válido se avisa y se envía como texto; con `204`, `205` o `304` no se envía cuerpo.
    - **Demora (ms)**: espera antes de responder, para simular una red lenta.
3. Usa el interruptor de cada fila para activarlo o desactivarlo al instante.
4. Toca una fila para editarla o eliminarla.

Atajo: en **Red**, abre una petición y toca **Simular esta respuesta**. El formulario se abre ya lleno con su
método, su URL, su estado y su respuesta: cambia lo que necesites y guarda.

Borrar la consola, la red, los mocks o un almacenamiento es inmediato y muestra **Deshacer** por unos segundos.

## Plugins (pestañas propias) 🔌

Puedes agregar una pestaña tuya al panel con `use()`. Un plugin es un objeto con su nombre, una función `init`
que recibe la consola y una función `render` que dibuja el contenido de la pestaña:

```typescript
import OsoDreamerConsole, { Plugin } from 'osodreamer-web-console';

const usuarioPlugin: Plugin = {
    metadata: { id: 'usuario', name: 'Usuario', tabId: 'usuario' },
    init(consola) {
        // Se llama una vez, al hacer use(). Guarda lo que necesites de la consola.
    },
    render(container) {
        // Se llama al entrar a la pestaña. Desde ahí el contenido es tuyo: actualízalo tú cuando cambien tus datos.
        const pre = document.createElement('pre');
        pre.textContent = JSON.stringify(miApp.usuario, null, 2);
        container.appendChild(pre);
    }
};

const consola = OsoDreamerConsole.init();
consola.use(usuarioPlugin);
```

- `render` se vuelve a llamar solo cuando la persona sale de la pestaña y vuelve a entrar. Los logs y peticiones
  nuevos no borran tu contenido.
- Usa `textContent` para mostrar datos, no `innerHTML`, para no ejecutar HTML que venga en ellos.

## Sitios dentro de iframes (shell + agente) 🧩

Si tu página (la **shell**) muestra otros sitios dentro de un `<iframe>`, el navegador no deja que la consola
de la shell lea lo que pasa adentro cuando el sitio es de otro dominio. Para verlo todo en **un solo panel**:

**1. En la shell**, arranca la consola con `frames`: la lista de sitios a los que les aceptas datos y, si quieres, un alias.

```javascript
OsoDreamerConsole.init({
    locale: 'es',
    frames: {
        // Clave: inicio de la URL del sitio. Valor: alias, o true para mostrar el dominio.
        'https://tramites.com/residencia': 'Residencia fiscal',
        'https://banco.com/debito': 'Tarjeta de débito',
        'https://firma.com': true
    }
});
```

**2. En cada sitio** que se carga en el iframe, usa `agent()` en vez de `init()`:

```javascript
import OsoDreamerConsole from 'osodreamer-web-console';

OsoDreamerConsole.agent();
```

O sin bundler:

```html
<script src="path/to/osodreamer-console.umd.js"></script>
<script>
    OsoDreamerConsole.agent();
</script>
```

Llama a `agent()` lo antes posible al cargar el sitio, para no perder los primeros logs y peticiones. Lo que
pase antes de que la shell conteste se guarda y se manda después.

El agente captura consola, errores y red con el mismo código de siempre, pero no dibuja nada: se lo manda a la
shell. Si abres el sitio solo (sin shell), o la shell no tiene `frames`, muestra su propio panel como `init()`
(con `fallback: 'silent'` no muestra nada).

### Cómo se reconoce cada sitio

Cada clave de `frames` es el **inicio de una URL**. Un sitio se reconoce cuando su origen (protocolo, dominio y
puerto) es exactamente el de la clave y su ruta empieza por la de la clave. Si varias coinciden, gana la más larga:

```javascript
frames: {
    'https://tramites.com': 'Trámites',                  // cualquier página de tramites.com
    'https://tramites.com/residencia': 'Residencia fiscal' // gana para /residencia y lo que cuelga de ella
}
```

- Con `true` en vez de un alias, el panel muestra el dominio (por ejemplo `firma.com`).
- Con `frames: '*'` acepta cualquier sitio y los muestra por su dominio. Úsalo solo para desarrollo.
- Un iframe que no coincide con ninguna clave (por ejemplo, publicidad) no entra al panel de la shell. Si ese
  sitio tiene el agente, muestra su propio panel.

### Qué se ve en el panel de la shell

- Cada log y cada petición lleva una etiqueta con el sitio de donde vino, y el filtro **Origen** muestra uno solo.
- **Lista | Por paso**: en "Por paso", un bloque por cada carga de un sitio, con su resumen (logs, avisos,
  errores, peticiones). El que tuvo errores se abre solo. Si vuelves a un sitio, aparece como "2ª vez".
- **Ver todo este paso**: muestra solo ese paso, con filtros por nivel y botones para ir al paso anterior o siguiente.
- La pestaña **Pasos** resume el recorrido: duración, errores y peticiones fallidas de cada paso.
- La pestaña **Red** muestra lo mismo que sin iframes: método, estado, tiempo, cabeceras enviadas, parámetros,
  cuerpo enviado, cabeceras recibidas y respuesta, más el **origen** (sitio y visita) de cada petición.
- Los mocks que crees en la shell (desde la pestaña Mocks o con `consola.store.addMock`) también se aplican
  dentro de los iframes, incluidos los que se abren después.
- Si un sitio navega a otra página dentro del iframe, cuenta como un paso nuevo.

### Opciones de `agent()`

| Opción de `agent()` | Por defecto | Descripción |
|---|---|---|
| `shellOrigins` | cualquiera | Orígenes de shell a los que el agente puede mandar sus datos. |
| `connectTimeout` | `1500` | Milisegundos que espera respuesta de la shell antes de usar el `fallback`. |
| `fallback` | `'panel'` | Sin shell: `'panel'` muestra su propio panel; `'silent'` no muestra nada. |

Además acepta las mismas opciones que `init()` (`theme`, `trigger`, `locale`, `maxLogs`) para su panel propio.

### Notas

- Los datos viajan con `postMessage`. Los objetos llegan como **copia del momento**; las funciones, nodos del DOM
  y fechas se muestran como texto. Hay límites de profundidad (6 niveles) y de tamaño (100 claves o elementos,
  10.000 caracteres por texto). Lo que pasa del límite se marca (`… 50 more`) en vez de perderse en silencio.
- Las cabeceras de respuesta son las que el propio sitio puede leer: si llama a una API de otro dominio, solo se
  ven las que esa API expone por CORS (igual que sin iframes).
- La shell no necesita ser del mismo dominio que los sitios, y los sitios no necesitan configuración de CORS.
- La shell solo acepta mensajes de los orígenes de `frames` (con `'*'` acepta cualquiera: solo para desarrollo),
  y cada sitio solo puede escribir en su propia visita. El agente solo manda datos a la ventana padre que
  respondió al saludo (y, con `shellOrigins`, solo si su origen está en la lista).
- Sin `frames`, la consola funciona exactamente igual que antes, y `init()` sigue siendo el mismo.
- Igual que la consola, el agente es **solo para desarrollo**: cárgalo condicionalmente en los sitios.
- Ejemplo completo: `npm run dev` y abre `http://localhost:5173/examples/iframes/shell.html` (los pasos se
  sirven desde `127.0.0.1` para que sean de otro origen).

## Desarrollo

Para ejecutar el proyecto localmente:

1. Clona el repo
2. Instala dependencias: `npm install`
3. Ejecuta el servidor de desarrollo: `npm run dev`
4. Ejecuta tests: `npm run test:coverage`

## Licencia

MIT © [JoseGusnay](https://github.com/JoseGusnay)
