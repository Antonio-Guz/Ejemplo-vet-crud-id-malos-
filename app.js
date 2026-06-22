/* ============================================================
    app.js — Lógica del módulo "Veterinarios" (CRUD)
   ============================================================ */

/* ------------------------------------------------------------
  1) ARRAY GLOBAL (la "base de datos" en memoria)
  Lo inicializamos con 2 registros quemados para tener datos
  visibles al cargar la página.
   ------------------------------------------------------------ */
let veterinarios = [
  { nombre: "Dra. Ana López", especialidad: "Cirugía", telefono: "7777-1234" },
  {
    nombre: "Dr. Carlos Méndez",
    especialidad: "Dermatología",
    telefono: "7888-5678",
  },
];

/* ------------------------------------------------------------
  2) BANDERA DE EDICIÓN
  Controla si el formulario está AGREGANDO o EDITANDO.
  -1  -> modo Agregar (nuevo registro)
  >=0 -> modo Editar  (guarda el index del registro a modificar)
   ------------------------------------------------------------ */
let indiceEdicion = -1;

/* ------------------------------------------------------------
  3) DICCIONARIO DE IDs
  Referenciamos UNA sola vez todos los elementos del DOM que
  usaremos, para no repetir document.getElementById() en cada función.
  (Como este script se carga al final del <body>, el DOM ya existe.)
   ------------------------------------------------------------ */
const DOM = {
  contenedorTabla: document.getElementById("contenedorTabla"),
  cuerpoTabla: document.getElementById("cuerpoTabla"),
  estadoVacio: document.getElementById("estadoVacio"),
  sidebar: document.getElementById("sidebarVeterinario"),
  overlay: document.getElementById("overlay"),
  tituloSidebar: document.getElementById("tituloSidebar"),
  inputNombre: document.getElementById("inputNombre"),
  inputEspecialidad: document.getElementById("inputEspecialidad"),
  inputTelefono: document.getElementById("inputTelefono"),
  btnGuardar: document.getElementById("btnGuardar"),
};

/* ------------------------------------------------------------
  HELPER: Toast de SweetAlert2 (notificación pequeña arriba a la derecha)
  Lo definimos una vez y lo reutilizamos en éxito/edición.
   ------------------------------------------------------------ */
const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 2000,
  timerProgressBar: true,
});

/* ============================================================
   FUNCIONES DEL DRAWER (menú lateral)
   ============================================================ */

/* Abre el drawer agregando la clase .abierto (dispara el slide-in del CSS) */
function abrirSidebar() {
  DOM.sidebar.classList.add("abierto");
  DOM.overlay.classList.add("abierto");
}

/* Cierra el drawer SIN guardar nada */
function cerrarSidebar() {
  DOM.sidebar.classList.remove("abierto");
  DOM.overlay.classList.remove("abierto");
}

/* Botón "Nuevo Veterinario": deja el formulario limpio y abre el drawer */
function abrirNuevoVeterinario() {
  limpiarFormulario();
  abrirSidebar();
}

/* ============================================================
   FUNCIONES PRINCIPALES DEL CRUD
   ============================================================ */

/* ---- RENDERIZAR la tabla a partir del array ---- */
function mostrarVeterinarios() {
  // Siempre limpiamos el cuerpo antes de re-dibujar
  DOM.cuerpoTabla.innerHTML = "";

  // ESTADO VACÍO: si no hay datos, ocultamos la tabla y mostramos el mensaje
  if (veterinarios.length === 0) {
    DOM.contenedorTabla.classList.add("d-none");
    DOM.estadoVacio.classList.remove("d-none");
    return; // Cortamos aquí: no hay nada que recorrer
  }

  // Sí hay datos: mostramos la tabla y ocultamos el empty state
  DOM.contenedorTabla.classList.remove("d-none");
  DOM.estadoVacio.classList.add("d-none");

  // Recorremos el array e inyectamos una fila por veterinario.
  // OJO: los botones usan eventos EN LÍNEA pasando el index.
  veterinarios.forEach((vet, index) => {
    DOM.cuerpoTabla.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>${vet.nombre}</td>
        <td><span class="badge bg-info-subtle text-info-emphasis">${vet.especialidad}</span></td>
        <td>${vet.telefono}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-warning" onclick="prepararEdicion(${index})">
            <i class="bi bi-pencil-square"></i> Editar
          </button>
          <button class="btn btn-sm btn-outline-danger" onclick="eliminarVeterinario(${index})">
            <i class="bi bi-trash"></i> Eliminar
          </button>
        </td>
      </tr>
    `;
  });
}

/* ---- AGREGAR o EDITAR (el mismo formulario sirve para ambos) ---- */
function agregarVeterinario() {
  // 1) Leemos los valores (trim para quitar espacios sobrantes)
  const nombre = DOM.inputNombre.value.trim();
  const especialidad = DOM.inputEspecialidad.value.trim();
  const telefono = DOM.inputTelefono.value.trim();

  // 2) Validación: ningún campo puede ir vacío
  if (nombre === "" || especialidad === "" || telefono === "") {
    Swal.fire({
      icon: "warning",
      title: "Campos incompletos",
      text: "Por favor, completa todos los campos antes de guardar.",
    });
    return; // No continuamos si falta info
  }

  // 3) Decidimos según la bandera: ¿estamos editando o agregando?
  if (indiceEdicion === -1) {
    // --- MODO AGREGAR: empujamos un nuevo objeto al array ---
    veterinarios.push({ nombre, especialidad, telefono });
    Toast.fire({ icon: "success", title: "Veterinario agregado" });
  } else {
    // --- MODO EDITAR: reemplazamos el objeto en su posición ---
    veterinarios[indiceEdicion] = { nombre, especialidad, telefono };
    Toast.fire({ icon: "success", title: "Cambios guardados" });
  }

  // 4) Re-dibujamos la tabla, limpiamos y cerramos el drawer
  mostrarVeterinarios();
  limpiarFormulario();
  cerrarSidebar();
}

/* ---- ELIMINAR (con confirmación previa de SweetAlert2) ---- */
function eliminarVeterinario(index) {
  Swal.fire({
    icon: "warning",
    title: "¿Estás seguro?",
    text: `Se eliminará a "${veterinarios[index].nombre}". Esta acción no se puede deshacer.`,
    showCancelButton: true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#dc3545",
  }).then((resultado) => {
    // Solo borramos si el usuario confirmó
    if (resultado.isConfirmed) {
      veterinarios.splice(index, 1); // Quitamos 1 elemento en esa posición
      mostrarVeterinarios(); // Re-dibujamos la tabla
      Toast.fire({ icon: "success", title: "Veterinario eliminado" });
    }
  });
}

/* ---- PREPARAR EDICIÓN: llena el formulario con los datos existentes ---- */
function prepararEdicion(index) {
  // 1) Guardamos qué registro estamos editando
  indiceEdicion = index;
  const vet = veterinarios[index];

  // 2) Volcamos los datos del objeto en los inputs
  DOM.inputNombre.value = vet.nombre;
  DOM.inputEspecialidad.value = vet.especialidad;
  DOM.inputTelefono.value = vet.telefono;

  // 3) Cambiamos los textos del drawer al "modo edición"
  DOM.tituloSidebar.textContent = "Editar Veterinario";
  DOM.btnGuardar.innerHTML =
    '<i class="bi bi-check-lg me-1"></i> Guardar Cambios';

  // 4) Abrimos el drawer
  abrirSidebar();
}

/* ---- LIMPIAR FORMULARIO: lo deja listo para un nuevo registro ---- */
function limpiarFormulario() {
  // Vaciamos los inputs
  DOM.inputNombre.value = "";
  DOM.inputEspecialidad.value = "";
  DOM.inputTelefono.value = "";

  // Reseteamos la bandera a "modo agregar"
  indiceEdicion = -1;

  // Restauramos los textos por defecto
  DOM.tituloSidebar.textContent = "Nuevo Veterinario";
  DOM.btnGuardar.innerHTML = '<i class="bi bi-check-lg me-1"></i> Agregar';
}

/* ============================================================
   INICIALIZACIÓN: dibujamos la tabla al cargar la página
   ============================================================ */
mostrarVeterinarios();
