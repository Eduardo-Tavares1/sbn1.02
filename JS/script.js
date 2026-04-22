/* ============================================================
   SABOR NA BRASA — script.js
   ============================================================ */

const PHONE    = "5551993969947";
const FALLBACK = "https://picsum.photos/seed/food/600/400";

/* ── DADOS (compatível com formato original E novo do admin) ── */
function getProdutos() {
  try {
    const novo = JSON.parse(localStorage.getItem("snb_products") || "[]");
    if (novo.length) return novo;
  } catch(e) {}
  try {
    const orig = JSON.parse(localStorage.getItem("produtos") || "[]");
    if (orig.length) return orig;
  } catch(e) {}
  return [];
}

function getCategorias() {
  try { return JSON.parse(localStorage.getItem("snb_categories") || "[]"); } catch { return []; }
}

/* ── CARRINHO (persiste no localStorage) ── */
let cart = [];
try { cart = JSON.parse(localStorage.getItem("snb_cart") || "[]"); } catch { cart = []; }

function salvarCart() { localStorage.setItem("snb_cart", JSON.stringify(cart)); }

/* ── UTIL ── */
function formatarPreco(v) {
  return "R$ " + parseFloat(v).toFixed(2).replace(".", ",");
}

let toastTimer;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
}

/* ── MENU MOBILE ── */
function toggleMenu() {
  document.getElementById("navLinks").classList.toggle("mobile-open");
}

/* ── RENDER CARDÁPIO ── */
let activeTab = "all";

function renderCardapio() {
  const produtos   = getProdutos();
  const categorias = getCategorias();
  const tabsEl     = document.getElementById("catTabs");
  const contentEl  = document.getElementById("menuContent");

  if (!produtos.length) {
    tabsEl.innerHTML = "";
    contentEl.innerHTML = `
      <div class="menu-grid">
        <div class="menu-empty">
          <span class="menu-empty-icon">🍖</span>
          <p style="font-size:1.05rem; margin-bottom:6px;">Cardápio em breve!</p>
          <p>Estamos preparando algo incrível para você.</p>
        </div>
      </div>`;
    return;
  }

  /* Detecta se os produtos usam formato antigo (sem id/categoryId) */
  const usaNovoFormato = produtos[0].id !== undefined;

  /* Monta tabs apenas se houver categorias no novo formato */
  if (usaNovoFormato && categorias.length) {
    const allTab  = `<button class="cat-tab ${activeTab === "all" ? "active" : ""}" data-cat="all">🍽 Tudo</button>`;
    const catTabs = categorias.map(c =>
      `<button class="cat-tab ${activeTab === c.id ? "active" : ""}" data-cat="${c.id}">${c.emoji || ""} ${c.name}</button>`
    ).join("");
    tabsEl.innerHTML = allTab + catTabs;
    tabsEl.querySelectorAll(".cat-tab").forEach(btn => {
      btn.addEventListener("click", () => { activeTab = btn.dataset.cat; renderCardapio(); });
    });
  } else {
    tabsEl.innerHTML = "";
    activeTab = "all";
  }

  /* Filtra apenas ativos */
  const ativos = produtos.filter(p => p.active !== false);

  let html = "";

  if (!usaNovoFormato || !categorias.length) {
    /* Formato original — exibe tudo em grid simples */
    html = `<div class="menu-grid">${ativos.map(itemCard).join("")}</div>`;
  } else if (activeTab === "all") {
    categorias.forEach(cat => {
      const catProds = ativos.filter(p => p.categoryId === cat.id);
      if (!catProds.length) return;
      html += `<h3 class="cat-section-title">${cat.emoji || "🍽"} ${cat.name}</h3>
               <div class="menu-grid">${catProds.map(itemCard).join("")}</div>`;
    });
    const semCat = ativos.filter(p => !p.categoryId);
    if (semCat.length) {
      html += `<h3 class="cat-section-title">🍽 Outros</h3>
               <div class="menu-grid">${semCat.map(itemCard).join("")}</div>`;
    }
  } else {
    const filtered = ativos.filter(p => p.categoryId === activeTab);
    const cat      = categorias.find(c => c.id === activeTab);
    if (cat) html += `<h3 class="cat-section-title">${cat.emoji || "🍽"} ${cat.name}</h3>`;
    html += `<div class="menu-grid">${filtered.length
      ? filtered.map(itemCard).join("")
      : `<div class="menu-empty"><span class="menu-empty-icon">🍖</span><p>Nenhum item nesta seção.</p></div>`
    }</div>`;
  }

  contentEl.innerHTML = html || `<div class="menu-grid"><div class="menu-empty"><span class="menu-empty-icon">🍖</span><p>Nenhum item disponível.</p></div></div>`;

  /* Bind botões */
  contentEl.querySelectorAll(".btn-add-cart").forEach(btn => {
    btn.addEventListener("click", () => {
      const qtdEl = document.getElementById(btn.dataset.qtdId);
      const qtd   = parseInt(qtdEl?.value) || 1;
      addToCart(btn.dataset.nome, parseFloat(btn.dataset.preco), qtd);
    });
  });
}

function itemCard(p) {
  const nome  = p.nome  || p.name  || "";
  const preco = p.preco || p.price || 0;
  const img   = ((p.img || p.image || "").trim()) || FALLBACK;
  const desc  = p.description || p.descricao || "";
  const qtdId = "qtd-" + (p.id || nome).toString().replace(/\W/g, "_");

  return `
  <div class="item">
    <div class="item-img-wrap">
      <img src="${img}" alt="${nome}" loading="lazy" onerror="this.src='${FALLBACK}'">
    </div>
    <div class="item-body">
      <h3>${nome}</h3>
      ${desc ? `<p class="item-desc">${desc}</p>` : ""}
      <p class="item-price">${formatarPreco(preco)}</p>
      <div class="item-controls">
        <input type="number" value="1" min="1" id="${qtdId}">
        <button class="btn-add-cart"
          data-nome="${nome}"
          data-preco="${preco}"
          data-qtd-id="${qtdId}">+ Adicionar</button>
      </div>
    </div>
  </div>`;
}

/* ── CARRINHO ── */
function addToCart(nome, preco, qtd) {
  qtd = qtd || 1;
  const item = cart.find(i => i.nome === nome);
  if (item) item.qtd += qtd;
  else cart.push({ nome, preco, qtd });
  salvarCart();
  atualizarCarrinho();
  abrirCarrinho();
  showToast(nome + " adicionado! 🔥");

  /* bump badge */
  const badge = document.getElementById("cart-count");
  badge.classList.remove("bump");
  void badge.offsetWidth;
  badge.classList.add("bump");
}

function removerItem(nome) {
  cart = cart.filter(i => i.nome !== nome);
  salvarCart();
  atualizarCarrinho();
}

function alterarQtd(nome, delta) {
  const item = cart.find(i => i.nome === nome);
  if (!item) return;
  item.qtd += delta;
  if (item.qtd <= 0) cart = cart.filter(i => i.nome !== nome);
  salvarCart();
  atualizarCarrinho();
}

function atualizarCarrinho() {
  const countEl = document.getElementById("cart-count");
  const footer  = document.getElementById("cartFooter");
  const body    = document.getElementById("cartBody");
  const totalEl = document.getElementById("total");

  let total = 0, qtdTotal = 0;

  if (!cart.length) {
    body.innerHTML = `<div class="cart-empty-msg"><span>🍽</span><p>Seu carrinho está vazio.<br>Adicione itens do cardápio.</p></div>`;
    footer.style.display = "none";
    countEl.textContent  = "0";
    return;
  }

  body.innerHTML = `<ul id="cart-items"></ul>`;
  const lista = document.getElementById("cart-items");
  footer.style.display = "block";

  cart.forEach(i => {
    const sub  = i.qtd * i.preco;
    total     += sub;
    qtdTotal  += i.qtd;

    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${i.nome}</strong>
        <span>${formatarPreco(i.preco)} cada</span>
      </div>
      <div class="cart-item-right">
        <span class="cart-item-subtotal">${formatarPreco(sub)}</span>
        <div class="qty-controls">
          <button class="qty-btn" onclick="alterarQtd('${i.nome}', -1)">−</button>
          <span class="qty-num">${i.qtd}</span>
          <button class="qty-btn" onclick="alterarQtd('${i.nome}', 1)">+</button>
        </div>
        <button class="btn-del-item" onclick="removerItem('${i.nome}')" title="Remover">✕</button>
      </div>`;
    lista.appendChild(li);
  });

  totalEl.textContent = "Total: " + formatarPreco(total);
  countEl.textContent = qtdTotal;
}

/* ── UI ── */
function toggleCart() {
  document.getElementById("cart").classList.toggle("open");
  document.getElementById("cart-overlay").classList.toggle("active");
}

function abrirCarrinho() {
  document.getElementById("cart").classList.add("open");
  document.getElementById("cart-overlay").classList.add("active");
}

function finalizarPedido() {
  if (!cart.length) { showToast("Carrinho vazio!"); return; }
  const total = cart.reduce((acc, i) => acc + i.preco * i.qtd, 0);
  let msg = "Olá! Gostaria de fazer um pedido:%0A%0A";
  cart.forEach(i => { msg += `${i.qtd}x ${i.nome} — ${formatarPreco(i.preco * i.qtd)}%0A`; });
  msg += `%0A*Total: ${formatarPreco(total)}*`;
  window.open("https://wa.me/" + PHONE + "?text=" + msg);
}

/* ── CONTATO WHATSAPP ── */
const contactMsg = encodeURIComponent("Olá! Vim pelo site do Sabor na Brasa e gostaria de mais informações. 😊🔥");
document.getElementById("whatsappContactLink").href = "https://wa.me/" + PHONE + "?text=" + contactMsg;

/* ── INIT ── */
document.addEventListener("DOMContentLoaded", () => {
  renderCardapio();
  atualizarCarrinho();
});

/* Atualiza se admin salvar em outra aba */
window.addEventListener("storage", () => renderCardapio());