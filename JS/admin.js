/* ============================================================
   SABOR NA BRASA — admin-script.js
   ============================================================ */

const FALLBACK = "https://picsum.photos/seed/food/600/400";

/* ── AUTH ── */
function checkSession() { return sessionStorage.getItem("snb_admin") === "1"; }

function login() {
  const u = document.getElementById("user").value.trim();
  const p = document.getElementById("pass").value;
  if (u === "admin" && p === "1234") {
    sessionStorage.setItem("snb_admin", "1");
    showPanel();
  } else {
    document.getElementById("login-error").textContent = "Usuário ou senha incorretos.";
    document.getElementById("pass").value = "";
  }
}

function logout() {
  sessionStorage.removeItem("snb_admin");
  location.reload();
}

function showPanel() {
  document.getElementById("login-wrap").style.display  = "none";
  document.getElementById("painel").style.display      = "block";
  document.getElementById("headerActions").style.display = "flex";
  renderAll();
}

document.addEventListener("DOMContentLoaded", () => {
  /* Enter no campo senha faz login */
  document.getElementById("pass").addEventListener("keydown", e => {
    if (e.key === "Enter") login();
  });

  /* Preview imagem — novo produto */
  document.getElementById("img").addEventListener("input", function () {
    const p = document.getElementById("preview");
    p.style.display = this.value ? "block" : "none";
    p.src = this.value;
  });

  /* Preview imagem — edição */
  document.getElementById("editImg").addEventListener("input", function () {
    const p = document.getElementById("editPreview");
    p.style.display = this.value ? "block" : "none";
    p.src = this.value;
  });

  /* Fecha modais ao clicar no overlay */
  document.querySelectorAll(".modal-overlay").forEach(o => {
    o.addEventListener("click", e => { if (e.target === o) o.classList.remove("open"); });
  });

  if (checkSession()) showPanel();
});

/* ── DADOS ── */
function getCats()   { try { return JSON.parse(localStorage.getItem("snb_categories") || "[]"); } catch { return []; } }
function saveCats(d) { localStorage.setItem("snb_categories", JSON.stringify(d)); }

function getProds()   { try { return JSON.parse(localStorage.getItem("snb_products") || "[]"); } catch { return []; } }
function saveProds(d) { localStorage.setItem("snb_products", JSON.stringify(d)); }

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

function fmt(v) { return "R$ " + parseFloat(v).toFixed(2).replace(".", ","); }

/* ── TOAST ── */
let toastT;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove("show"), 2400);
}

/* ── MODAL ── */
function openModal(id)  { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }

/* ── RENDER ALL ── */
function renderAll() {
  renderCats();
  renderProds();
  populateSelects();
}

/* ── SEÇÕES ── */
function renderCats() {
  const cats = getCats();
  document.getElementById("catBadge").textContent = cats.length;
  const el = document.getElementById("catList");

  if (!cats.length) {
    el.innerHTML = `<div class="empty-state">Nenhuma seção criada ainda.<br>Crie seções para organizar seu cardápio.</div>`;
    return;
  }

  el.innerHTML = cats.map(c => `
    <div class="cat-item">
      <span class="cat-emoji">${c.emoji || "🍽"}</span>
      <span class="cat-name">${c.name}</span>
      <div class="cat-actions">
        <button class="btn btn-edit" onclick="abrirEditCat('${c.id}')">✏️</button>
        <button class="btn btn-del"  onclick="deletarCat('${c.id}')">🗑</button>
      </div>
    </div>`).join("");
}

function adicionarCat() {
  const emoji = document.getElementById("newEmoji").value.trim() || "🍽";
  const name  = document.getElementById("newCatName").value.trim();
  if (!name) { showToast("Digite o nome da seção"); return; }
  const cats = getCats();
  cats.push({ id: genId(), emoji, name });
  saveCats(cats);
  document.getElementById("newEmoji").value   = "";
  document.getElementById("newCatName").value = "";
  renderAll();
  showToast(`Seção "${name}" criada! ✅`);
}

function deletarCat(id) {
  saveCats(getCats().filter(c => c.id !== id));
  saveProds(getProds().map(p => p.categoryId === id ? { ...p, categoryId: "" } : p));
  renderAll();
  showToast("Seção removida");
}

function abrirEditCat(id) {
  const cat = getCats().find(c => c.id === id);
  if (!cat) return;
  document.getElementById("editCatId").value    = id;
  document.getElementById("editCatEmoji").value = cat.emoji || "";
  document.getElementById("editCatNome").value  = cat.name;
  openModal("editCatModal");
}

function salvarEdicaoCat() {
  const id    = document.getElementById("editCatId").value;
  const emoji = document.getElementById("editCatEmoji").value.trim() || "🍽";
  const name  = document.getElementById("editCatNome").value.trim();
  if (!name) { showToast("Digite o nome"); return; }
  saveCats(getCats().map(c => c.id === id ? { ...c, emoji, name } : c));
  closeModal("editCatModal");
  renderAll();
  showToast("Seção atualizada! ✅");
}

/* ── SELECTS ── */
function populateSelects() {
  const cats = getCats();
  const opts = `<option value="">— Sem seção —</option>` +
    cats.map(c => `<option value="${c.id}">${c.emoji || ""} ${c.name}</option>`).join("");
  document.getElementById("categoria").innerHTML     = opts;
  document.getElementById("editCategoria").innerHTML = opts;
}

/* ── PRODUTOS ── */
function add() {
  const nome  = document.getElementById("nome").value.trim();
  const preco = parseFloat(document.getElementById("preco").value);
  const desc  = document.getElementById("desc").value.trim();
  const img   = document.getElementById("img").value.trim();
  const cat   = document.getElementById("categoria").value;

  if (!nome) { showToast("⚠️ Digite o nome do produto"); return; }
  if (isNaN(preco) || preco <= 0) { showToast("⚠️ Preço inválido"); return; }

  const prods = getProds();
  prods.push({
    id:          genId(),
    nome:        nome,
    name:        nome,
    preco:       preco,
    price:       preco,
    description: desc,
    img:         img || FALLBACK,
    image:       img || FALLBACK,
    categoryId:  cat,
    active:      true
  });
  saveProds(prods);

  document.getElementById("nome").value  = "";
  document.getElementById("desc").value  = "";
  document.getElementById("preco").value = "";
  document.getElementById("img").value   = "";
  document.getElementById("preview").style.display = "none";
  document.getElementById("categoria").value = "";

  renderProds();
  showToast(`"${nome}" adicionado! 🔥`);
}

function renderProds() {
  const prods = getProds();
  const cats  = getCats();
  document.getElementById("prodBadge").textContent = prods.length;
  const el = document.getElementById("lista");

  if (!prods.length) {
    el.innerHTML = `<div class="empty-state">Nenhum produto cadastrado.<br>Adicione produtos no painel ao lado.</div>`;
    return;
  }

  let html = "";

  /* Agrupa por categoria */
  cats.forEach(cat => {
    const cp = prods.filter(p => p.categoryId === cat.id);
    if (!cp.length) return;
    html += `<div class="prod-section-header">${cat.emoji || "🍽"} ${cat.name} <span class="sc">(${cp.length})</span></div>`;
    html += cp.map(prodItem).join("");
  });

  /* Sem categoria */
  const sc = prods.filter(p => !p.categoryId);
  if (sc.length) {
    html += `<div class="prod-section-header">🍽 Sem seção <span class="sc">(${sc.length})</span></div>`;
    html += sc.map(prodItem).join("");
  }

  el.innerHTML = html;
}

function prodItem(p) {
  const nome  = p.nome || p.name || "";
  const preco = p.preco || p.price || 0;
  const img   = (p.img || p.image || FALLBACK).trim() || FALLBACK;
  const ativo = p.active !== false;
  return `
    <div class="produto-item ${ativo ? "" : "inactive"}" id="pi-${p.id}">
      <img src="${img}" alt="${nome}" onerror="this.src='${FALLBACK}'">
      <div class="produto-info">
        <strong title="${nome}">${nome}</strong>
        <div class="produto-meta">
          <span class="produto-price">${fmt(preco)}</span>
          ${p.description ? `<span>· ${p.description.slice(0, 30)}${p.description.length > 30 ? "…" : ""}</span>` : ""}
        </div>
      </div>
      <div class="produto-actions">
        <button class="btn btn-edit" onclick="abrirEdit('${p.id}')">✏️</button>
        <button class="toggle-btn ${ativo ? "on" : "off"}" onclick="toggleAtivo('${p.id}')">${ativo ? "✅ Ativo" : "❌ Inativo"}</button>
        <button class="btn btn-del" onclick="remover('${p.id}')">🗑</button>
      </div>
    </div>`;
}

function toggleAtivo(id) {
  saveProds(getProds().map(p => p.id === id ? { ...p, active: p.active === false ? true : false } : p));
  renderProds();
  showToast("Disponibilidade atualizada");
}

function remover(id) {
  const prods = getProds();
  const prod  = prods.find(p => p.id === id);
  if (!prod) return;
  if (!confirm(`Excluir "${prod.nome || prod.name}"?`)) return;
  saveProds(prods.filter(p => p.id !== id));
  renderProds();
  showToast("Produto removido");
}

/* ── EDIÇÃO ── */
function abrirEdit(id) {
  const prod = getProds().find(p => p.id === id);
  if (!prod) return;
  populateSelects();
  document.getElementById("editId").value        = id;
  document.getElementById("editNome").value      = prod.nome || prod.name || "";
  document.getElementById("editDesc").value      = prod.description || "";
  document.getElementById("editPreco").value     = prod.preco || prod.price || "";
  document.getElementById("editCategoria").value = prod.categoryId || "";
  const imgVal = prod.img || prod.image || "";
  document.getElementById("editImg").value = imgVal;
  const prev = document.getElementById("editPreview");
  prev.src   = imgVal || FALLBACK;
  prev.style.display = imgVal ? "block" : "none";
  openModal("editModal");
}

function salvarEdicao() {
  const id    = document.getElementById("editId").value;
  const nome  = document.getElementById("editNome").value.trim();
  const preco = parseFloat(document.getElementById("editPreco").value);
  const desc  = document.getElementById("editDesc").value.trim();
  const img   = document.getElementById("editImg").value.trim();
  const cat   = document.getElementById("editCategoria").value;

  if (!nome) { showToast("⚠️ Digite o nome"); return; }
  if (isNaN(preco) || preco <= 0) { showToast("⚠️ Preço inválido"); return; }

  saveProds(getProds().map(p => p.id === id
    ? { ...p, nome, name: nome, preco, price: preco, description: desc,
        img: img || FALLBACK, image: img || FALLBACK, categoryId: cat }
    : p));
  closeModal("editModal");
  renderAll();
  showToast(`"${nome}" atualizado! ✅`);
}