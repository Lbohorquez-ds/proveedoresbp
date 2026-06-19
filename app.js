import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  doc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

//configuracion de Firebase
  const firebaseConfig = {
    apiKey: "AIzaSyBphavVGIGfMRp4XCG9iZebst99I8AWh2A",
    authDomain: "proveedores-dani.firebaseapp.com",
    projectId: "proveedores-dani",
    storageBucket: "proveedores-dani.firebasestorage.app",
    messagingSenderId: "211058538996",
    appId: "1:211058538996:web:f6736106d5e308128021a1",
    measurementId: "G-LL92GLQZKK"
  };

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const proveedoresRef = collection(db, "proveedores-dani");

const $ = (id) => document.getElementById(id);
const dom = {
  btnNuevoProveedor: $("btnNuevoProveedor"), listaProveedores: $("listaProveedores"), resumenGeneral: $("resumenGeneral"), resumenSemanal: $("resumenSemanal"),
  panelInicio: $("panelInicio"), fichaProveedor: $("fichaProveedor"), tituloProveedor: $("tituloProveedor"), datoRubro: $("datoRubro"), datoTelefono: $("datoTelefono"), datoContacto: $("datoContacto"), datoSaldo: $("datoSaldo"),
  tablaCompras: $("tablaCompras"), tablaPagos: $("tablaPagos"), totalComprado: $("totalComprado"), totalPagado: $("totalPagado"), saldoPendiente: $("saldoPendiente"), notasProveedor: $("notasProveedor"),
  btnNuevaCompra: $("btnNuevaCompra"), btnNuevoPago: $("btnNuevoPago"), btnEliminarProveedor: $("btnEliminarProveedor"),
  modalProveedor: $("modalProveedor"), formProveedor: $("formProveedor"), cancelarProveedor: $("cancelarProveedor"), proveedorNombre: $("proveedorNombre"), proveedorRubro: $("proveedorRubro"), proveedorTelefono: $("proveedorTelefono"), proveedorContacto: $("proveedorContacto"),
  modalCompra: $("modalCompra"), formCompra: $("formCompra"), cancelarCompra: $("cancelarCompra"), compraFecha: $("compraFecha"), compraDetalle: $("compraDetalle"), compraMonto: $("compraMonto"), compraMedio: $("compraMedio"),
  modalPago: $("modalPago"), formPago: $("formPago"), cancelarPago: $("cancelarPago"), pagoFecha: $("pagoFecha"), pagoMonto: $("pagoMonto"), pagoForma: $("pagoForma"), pagoObs: $("pagoObs")
};

let proveedores = [];
let proveedorActualId = null;

const hoy = () => new Date().toISOString().slice(0, 10);
const dinero = (n) => (Number(n) || 0).toLocaleString("es-AR", { style: "currency", currency: "ARS" });
const ordenarFechaDesc = (a, b) => (b.fecha || "").localeCompare(a.fecha || "");
const total = (arr) => arr.reduce((acc, item) => acc + (Number(item.monto) || 0), 0);
const proveedorActual = () => proveedores.find((p) => p.id === proveedorActualId);

function semanaDeFecha(fechaStr) {
  const fecha = new Date(`${fechaStr}T00:00:00`);
  const dia = fecha.getDay() || 7;
  const lunes = new Date(fecha);
  lunes.setDate(fecha.getDate() - dia + 1);
  const domingo = new Date(lunes);
  domingo.setDate(lunes.getDate() + 6);
  return { inicio: lunes.toISOString().slice(0, 10), fin: domingo.toISOString().slice(0, 10) };
}

function comprasUltimaSemana() {
  const compras = proveedores.flatMap(p => (p.compras || []).map(c => ({ ...c, proveedor: p.nombre })));
  if (!compras.length) return { compras: [], inicio: null, fin: null, total: 0 };
  compras.sort(ordenarFechaDesc);
  const ultima = compras[0].fecha;
  const semana = semanaDeFecha(ultima);
  const comprasSemana = compras.filter(c => c.fecha >= semana.inicio && c.fecha <= semana.fin);
  return { compras: comprasSemana, inicio: semana.inicio, fin: semana.fin, total: total(comprasSemana) };
}

function render() {
  renderIndice();
  renderFicha();
}

function renderIndice() {
  const totalCompras = proveedores.reduce((acc, p) => acc + total(p.compras || []), 0);
  const totalPagos = proveedores.reduce((acc, p) => acc + total(p.pagos || []), 0);
  const saldo = totalCompras - totalPagos;
  dom.resumenGeneral.innerHTML = `
    <div class="metric"><small>Total comprado</small><strong>${dinero(totalCompras)}</strong></div>
    <div class="metric"><small>Total pagado</small><strong>${dinero(totalPagos)}</strong></div>
    <div class="metric"><small>Saldo pendiente</small><strong>${dinero(saldo)}</strong></div>`;

  const semana = comprasUltimaSemana();
  dom.resumenSemanal.innerHTML = semana.inicio ? `
    <div class="metric"><small>${formatearFecha(semana.inicio)} al ${formatearFecha(semana.fin)}</small><strong>${dinero(semana.total)}</strong></div>
    <div class="metric"><small>Cantidad de compras</small><strong>${semana.compras.length}</strong></div>` : `<p class="vacio">Todavía no cargaste compras.</p>`;

  dom.listaProveedores.innerHTML = proveedores.length ? proveedores.map(p => {
    const comprado = total(p.compras || []);
    const pagado = total(p.pagos || []);
    const activo = p.id === proveedorActualId ? "activo" : "";
    return `<button class="proveedor-item ${activo}" data-id="${p.id}"><strong>${p.nombre}</strong><span>Comprado: ${dinero(comprado)} · Saldo: ${dinero(comprado - pagado)}</span></button>`;
  }).join("") : `<p class="vacio">No hay proveedores cargados.</p>`;

  document.querySelectorAll(".proveedor-item").forEach(btn => btn.addEventListener("click", () => {
    proveedorActualId = btn.dataset.id;
    render();
  }));
}

function renderFicha() {
  const p = proveedorActual();
  if (!p) {
    dom.panelInicio.classList.remove("oculto");
    dom.fichaProveedor.classList.add("oculto");
    return;
  }

  dom.panelInicio.classList.add("oculto");
  dom.fichaProveedor.classList.remove("oculto");
  const compras = (p.compras || []).slice().sort(ordenarFechaDesc);
  const pagos = (p.pagos || []).slice().sort(ordenarFechaDesc);
  const comprado = total(compras);
  const pagado = total(pagos);
  const saldo = comprado - pagado;

  dom.tituloProveedor.textContent = p.nombre;
  dom.datoRubro.textContent = p.rubro || "-";
  dom.datoTelefono.textContent = p.telefono || "-";
  dom.datoContacto.textContent = p.contacto || "-";
  dom.datoSaldo.textContent = dinero(saldo);
  dom.totalComprado.textContent = dinero(comprado);
  dom.totalPagado.textContent = dinero(pagado);
  dom.saldoPendiente.textContent = dinero(saldo);
  dom.notasProveedor.value = p.notas || "";

  dom.tablaCompras.innerHTML = compras.length ? compras.map(c => `
    <tr><td>${formatearFecha(c.fecha)}</td><td>${c.detalle || "-"}</td><td>${dinero(c.monto)}</td><td>${c.medio || "-"}</td><td><button class="btn-mini" data-tipo="compra" data-id="${c.id}">Eliminar</button></td></tr>`).join("") : `<tr><td colspan="5" class="vacio">Sin compras cargadas.</td></tr>`;

  dom.tablaPagos.innerHTML = pagos.length ? pagos.map(pago => `
    <tr><td>${formatearFecha(pago.fecha)}</td><td>${dinero(pago.monto)}</td><td>${pago.forma || "-"}</td><td>${pago.obs || "-"}</td><td><button class="btn-mini" data-tipo="pago" data-id="${pago.id}">Eliminar</button></td></tr>`).join("") : `<tr><td colspan="5" class="vacio">Sin pagos cargados.</td></tr>`;

  document.querySelectorAll(".btn-mini").forEach(btn => btn.addEventListener("click", async () => eliminarMovimiento(btn.dataset.tipo, btn.dataset.id)));
}

function formatearFecha(fecha) {
  if (!fecha) return "-";
  const [y, m, d] = fecha.split("-");
  return `${d}/${m}/${y}`;
}

function abrirModal(modal) {
  if (typeof modal.showModal === "function") modal.showModal();
  else alert("Tu navegador no soporta modales dialog. Probá con Chrome actualizado.");
}

async function guardarProveedor(e) {
  e.preventDefault();
  const docRef = await addDoc(proveedoresRef, {
    nombre: dom.proveedorNombre.value.trim(),
    rubro: dom.proveedorRubro.value.trim(),
    telefono: dom.proveedorTelefono.value.trim(),
    contacto: dom.proveedorContacto.value.trim(),
    compras: [], pagos: [], notas: "", creado: serverTimestamp()
  });
  proveedorActualId = docRef.id;
  dom.formProveedor.reset();
  dom.modalProveedor.close();
}

async function guardarCompra(e) {
  e.preventDefault();
  const p = proveedorActual();
  if (!p) return;
  const compra = { id: crypto.randomUUID(), fecha: dom.compraFecha.value, detalle: dom.compraDetalle.value.trim(), monto: Number(dom.compraMonto.value), medio: dom.compraMedio.value };
  await updateDoc(doc(db, "proveedores-dani", p.id), { compras: [...(p.compras || []), compra] });
  dom.formCompra.reset();
  dom.modalCompra.close();
}

async function guardarPago(e) {
  e.preventDefault();
  const p = proveedorActual();
  if (!p) return;
  const pago = { id: crypto.randomUUID(), fecha: dom.pagoFecha.value, monto: Number(dom.pagoMonto.value), forma: dom.pagoForma.value, obs: dom.pagoObs.value.trim() };
  await updateDoc(doc(db, "proveedores-dani", p.id), { pagos: [...(p.pagos || []), pago] });
  dom.formPago.reset();
  dom.modalPago.close();
}

async function eliminarMovimiento(tipo, id) {
  const p = proveedorActual();
  if (!p) return;
  const campo = tipo === "compra" ? "compras" : "pagos";
  const filtrados = (p[campo] || []).filter(item => item.id !== id);
  await updateDoc(doc(db, "proveedores-dani", p.id), { [campo]: filtrados });
}

async function eliminarProveedor() {
  const p = proveedorActual();
  if (!p || !confirm(`¿Eliminar a ${p.nombre}?`)) return;
  await deleteDoc(doc(db, "proveedores-dani", p.id));
  proveedorActualId = null;
}

let timerNotas;
function guardarNotas() {
  clearTimeout(timerNotas);
  timerNotas = setTimeout(async () => {
    const p = proveedorActual();
    if (p) await updateDoc(doc(db, "proveedores-dani", p.id), { notas: dom.notasProveedor.value });
  }, 600);
}

dom.btnNuevoProveedor.addEventListener("click", () => abrirModal(dom.modalProveedor));
dom.cancelarProveedor.addEventListener("click", () => dom.modalProveedor.close());
dom.formProveedor.addEventListener("submit", guardarProveedor);
dom.btnNuevaCompra.addEventListener("click", () => { dom.compraFecha.value = hoy(); abrirModal(dom.modalCompra); });
dom.cancelarCompra.addEventListener("click", () => dom.modalCompra.close());
dom.formCompra.addEventListener("submit", guardarCompra);
dom.btnNuevoPago.addEventListener("click", () => { dom.pagoFecha.value = hoy(); abrirModal(dom.modalPago); });
dom.cancelarPago.addEventListener("click", () => dom.modalPago.close());
dom.formPago.addEventListener("submit", guardarPago);
dom.btnEliminarProveedor.addEventListener("click", eliminarProveedor);
dom.notasProveedor.addEventListener("input", guardarNotas);

onSnapshot(query(proveedoresRef, orderBy("nombre")), (snapshot) => {
  proveedores = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  if (proveedorActualId && !proveedores.some(p => p.id === proveedorActualId)) proveedorActualId = null;
  render();
}, (error) => {
  console.error(error);
  dom.resumenGeneral.innerHTML = `<p class="vacio">Error conectando Firebase. Revisá firebaseConfig y reglas de Firestore.</p>`;
});
