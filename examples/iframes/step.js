// Sitio de ejemplo que se carga dentro de la shell. Cada archivo .html es un "paso".
OsoDreamerConsole.agent({ locale: 'es' });

var paso = document.body.dataset.paso;
console.log('cargando ' + paso + '...');

function ok() {
    fetch('./datos.json').then(function (r) { return r.json(); }).then(function (d) { console.log('datos', d); });
}
function falla() {
    fetch('./no-existe.json').then(function (r) { console.warn('respuesta ' + r.status); });
}
function error() {
    console.error('Error: token vencido', new Error('token vencido'));
}
function objeto() {
    console.log('usuario creado', { id: 45, nombre: 'Ana', guardar: function guardar() { }, nodo: document.body });
}
