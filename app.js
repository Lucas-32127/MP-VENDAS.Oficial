const WHATSAPP_NUMBER = "244976234420";

// E-mail inicial: admin@mpvendas.com | Senha inicial: MP@Vendas2026#
const DEFAULT_EMAIL_HASH = "598c070954f72f492ad5fc3c9551b8daaeab3e3336b458807785d8b59b297075";
const DEFAULT_PASS_HASH  = "a078125eaebb1a637461eb3b6b31cb86115c585a25cc6a4d46e57a21548aba1b";
const SALT = "MP_VENDAS_SEC_SALT_2026";

let sessionToken = null;
let activeAdminEmail = "";
let inactivityTimer = null;
const INACTIVITY_LIMIT_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 3;
const LOCKOUT_TIME_MS = 5 * 60 * 1000;

async function sha256(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(SALT + text);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

function getStoredHashes() {
    const saved = JSON.parse(localStorage.getItem("mp_vendas_sec_hashes"));
    return {
        emailHash: (saved && saved.emailHash) ? saved.emailHash : DEFAULT_EMAIL_HASH,
        passHash: (saved && saved.passHash) ? saved.passHash : DEFAULT_PASS_HASH
    };
}

function isSessionValid() {
    return typeof sessionToken === "string" && sessionToken.length === 64;
}

function resetInactivityTimer() {
    if (!isSessionValid()) return;
    clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => {
        logoutAdmin(true);
    }, INACTIVITY_LIMIT_MS);
}

function checkLockout() {
    const lockUntil = Number(localStorage.getItem("mp_vendas_lock_until") || 0);
    const now = Date.now();
    const msgBox = document.getElementById("lockout-msg");
    if (lockUntil > now) {
        const mins = Math.ceil((lockUntil - now) / 60000);
        msgBox.style.display = "block";
        msgBox.textContent = `Acesso bloqueado por segurança após tentativas incorretas. Tente novamente dentro de ${mins} minuto(s).`;
        return true;
    }
    msgBox.style.display = "none";
    return false;
}

function accessAdmin(btn) {
    if (isSessionValid()) {
        resetInactivityTimer();
        updateAdminSessionInfo();
        loadAiEndpointInput();
        showSection("adm", btn);
        return;
    }
    checkLockout();
    showSection("adm-login", btn);
}

async function loginAdmin() {
    if (checkLockout()) return;

    const emailInput = document.getElementById("adm-email").value.trim().toLowerCase();
    const passInput = document.getElementById("adm-password").value;

    if (!emailInput || !passInput) {
        return alert("Introduza o e-mail autorizado e a senha.");
    }

    const inputEmailHash = await sha256(emailInput);
    const inputPassHash = await sha256(passInput);
    const stored = getStoredHashes();

    if (inputEmailHash === stored.emailHash && inputPassHash === stored.passHash) {
        localStorage.removeItem("mp_vendas_failed_attempts");
        localStorage.removeItem("mp_vendas_lock_until");

        const rand = new Uint8Array(32);
        crypto.getRandomValues(rand);
        sessionToken = Array.from(rand).map(b => b.toString(16).padStart(2, "0")).join("");
        activeAdminEmail = emailInput;

        document.getElementById("adm-email").value = "";
        document.getElementById("adm-password").value = "";
        updateAdminSessionInfo();
        loadAiEndpointInput();
        resetInactivityTimer();
        showSection("adm", document.getElementById("btn-adm"));
    } else {
        document.getElementById("adm-password").value = "";
        let attempts = Number(localStorage.getItem("mp_vendas_failed_attempts") || 0) + 1;
        localStorage.setItem("mp_vendas_failed_attempts", attempts);

        if (attempts >= MAX_ATTEMPTS) {
            localStorage.setItem("mp_vendas_lock_until", Date.now() + LOCKOUT_TIME_MS);
            localStorage.removeItem("mp_vendas_failed_attempts");
            checkLockout();
        } else {
            alert(`Credenciais inválidas. Restam ${MAX_ATTEMPTS - attempts} tentativa(s) antes do bloqueio temporário.`);
        }
    }
}

function updateAdminSessionInfo() {
    const el = document.getElementById("adm-session-info");
    if (el && activeAdminEmail) {
        el.textContent = `Sessão protegida ativa: ${activeAdminEmail}`;
    }
}

function loadAiEndpointInput() {
    const input = document.getElementById("ai-endpoint-url");
    if (input) {
        input.value = localStorage.getItem("mp_vendas_ai_endpoint") || "";
    }
}

function saveAiEndpoint() {
    if (!isSessionValid()) return logoutAdmin();
    resetInactivityTimer();
    const url = document.getElementById("ai-endpoint-url").value.trim();
    if (url && !url.startsWith("https://")) {
        return alert("Por segurança, use um endereço HTTPS válido.");
    }
    localStorage.setItem("mp_vendas_ai_endpoint", url);
    alert(url ? "Endpoint de IA guardado." : "Endpoint externo removido.");
}

async function changeAdminCredentials() {
    if (!isSessionValid()) return logoutAdmin();
    resetInactivityTimer();

    const currentPass = prompt("Confirme a sua senha atual:");
    if (!currentPass) return;

    const stored = getStoredHashes();
    if ((await sha256(currentPass)) !== stored.passHash) {
        return alert("Senha atual incorreta.");
    }

    const newEmail = prompt("Novo e-mail exclusivo do administrador:");
    if (!newEmail || !newEmail.includes("@") || !newEmail.includes(".")) {
        return alert("Introduza um e-mail válido.");
    }

    const newPass = prompt("Nova senha forte (mínimo 8 caracteres, com letras e números):");
    if (!newPass || newPass.trim().length < 8) {
        return alert("Por segurança, a nova senha deve ter pelo menos 8 caracteres.");
    }

    const newEmailHash = await sha256(newEmail.trim().toLowerCase());
    const newPassHash = await sha256(newPass.trim());

    localStorage.setItem("mp_vendas_sec_hashes", JSON.stringify({
        emailHash: newEmailHash,
        passHash: newPassHash
    }));

    activeAdminEmail = newEmail.trim().toLowerCase();
    updateAdminSessionInfo();
    alert("Credenciais cifradas atualizadas com sucesso.");
}

function logoutAdmin(expired = false) {
    sessionToken = null;
    activeAdminEmail = "";
    clearTimeout(inactivityTimer);
    showSection("loja", document.getElementById("btn-loja"));
    if (expired) {
        alert("Sessão ADM encerrada automaticamente por inatividade.");
    }
}

const defaultProducts = [
    { id: 1, name: "Fones Bluetooth Pro", price: 12000, category: "Novidades", img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400" },
    { id: 2, name: "Smartwatch Série 8", price: 25000, category: "Eletrónicos", img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400" },
    { id: 3, name: "Ténis Urbano Casual", price: 18500, category: "Moda", img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400" },
    { id: 4, name: "Candeeiro Mesa Moderno", price: 9500, category: "Casa", img: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400" }
];

let products = JSON.parse(localStorage.getItem("mp_vendas_products")) || defaultProducts;
let cart = [];
let currentFilter = "Todos";

function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function renderProducts() {
    const list = document.getElementById("products-list");
    const searchEl = document.getElementById("search-input");
    const term = searchEl ? searchEl.value.trim().toLowerCase() : "";

    list.innerHTML = "";
    const filtered = products.filter(p => {
        const matchCat = currentFilter === "Todos" || p.category === currentFilter;
        const matchSearch = !term || p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term);
        return matchCat && matchSearch;
    });

    document.getElementById("products-count-label").innerText = `${filtered.length} ${filtered.length === 1 ? "item" : "itens"}`;

    if (filtered.length === 0) {
        list.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--muted);padding:24px 0;">Nenhum produto encontrado nesta categoria ou pesquisa.</p>`;
    }

    filtered.forEach(p => {
        list.innerHTML += `
            <div class="card">
                <div class="card-img-wrap">
                    <span class="badge">${escapeHTML(p.category)}</span>
                    <img src="${escapeHTML(p.img || 'https://via.placeholder.com/300x200?text=MP+Vendas')}" alt="${escapeHTML(p.name)}">
                </div>
                <div class="card-body">
                    <div class="card-title">${escapeHTML(p.name)}</div>
                    <div class="card-price">${Number(p.price).toLocaleString()} Kz</div>
                    <button class="add-btn" onclick="addToCart(${p.id})">+ Adicionar ao Carrinho</button>
                </div>
            </div>
        `;
    });
    renderAdminList();
}

function filterProducts(cat, btn) {
    currentFilter = cat;
    document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderProducts();
}

function addToCart(id) {
    const prod = products.find(p => p.id === id);
    if (!prod) return;
    cart.push(prod);
    updateCartUI();
    alert(`"${prod.name}" adicionado ao carrinho da MP Vendas!`);
}

function updateCartUI() {
    document.getElementById("cart-count").innerText = cart.length;
    document.getElementById("floating-count").innerText = cart.length;

    const container = document.getElementById("cart-items");
    container.innerHTML = cart.length === 0 ? '<p style="color:var(--muted);">O carrinho está vazio.</p>' : "";

    let subtotal = 0;
    cart.forEach((item, index) => {
        subtotal += Number(item.price);
        container.innerHTML += `
            <div class="cart-item">
                <span>${escapeHTML(item.name)}</span>
                <span>
                    <strong>${Number(item.price).toLocaleString()} Kz</strong>
                    <button onclick="removeFromCart(${index})" style="color:var(--danger);border:none;background:none;margin-left:8px;font-weight:700;cursor:pointer;">X</button>
                </span>
            </div>
        `;
    });

    const delivery = cart.length === 0 ? 0 : Number(document.getElementById("delivery-zone").value);
    const total = subtotal + delivery;

    document.getElementById("cart-subtotal").innerText = `${subtotal.toLocaleString()} Kz`;
    document.getElementById("cart-delivery").innerText = `${delivery.toLocaleString()} Kz`;
    document.getElementById("cart-total").innerText = `${total.toLocaleString()} Kz`;
    document.getElementById("floating-total").innerText = `${total.toLocaleString()} Kz`;
}

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartUI();
}

function checkoutWhatsApp() {
    if (cart.length === 0) return alert("Adicione produtos primeiro!");
    const zoneSelect = document.getElementById("delivery-zone");
    const zoneText = zoneSelect.options[zoneSelect.selectedIndex].text;
    const subtotal = document.getElementById("cart-subtotal").innerText;
    const total = document.getElementById("cart-total").innerText;

    let msg = "Olá *MP Vendas*! Gostaria de fazer o seguinte pedido:%0A%0A";
    cart.forEach(item => {
        msg += `- ${encodeURIComponent(item.name)} (${Number(item.price).toLocaleString()} Kz)%0A`;
    });
    msg += `%0A*Subtotal:* ${encodeURIComponent(subtotal)}%0A*Entrega:* ${encodeURIComponent(zoneText)}%0A*Total:* ${encodeURIComponent(total)}`;

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
}

function appendChatMessage(text, sender) {
    const box = document.getElementById("ai-chat-box");
    const div = document.createElement("div");
    div.className = `msg msg-${sender}`;
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
}

function buildStoreAnswer(query) {
    const q = query.toLowerCase();

    const matchedProducts = products.filter(p =>
        q.includes(p.name.toLowerCase()) ||
        p.name.toLowerCase().split(" ").some(word => word.length > 3 && q.includes(word.toLowerCase()))
    );

    if (matchedProducts.length > 0 && (q.includes("preço") || q.includes("preco") || q.includes("quanto") || q.includes("custa") || q.includes("valor") || q.includes("comprar") || matchedProducts.length === 1)) {
        return matchedProducts.map(p =>
            `• ${p.name} (${p.category}): ${Number(p.price).toLocaleString()} Kz`
        ).join("\n") + "\n\nPode adicionar na aba Loja e finalizar no WhatsApp (+244 976 234 420).";
    }

    if (q.includes("entrega") || q.includes("taxa") || q.includes("zona") || q.includes("frete")) {
        return "Taxas de entrega da MP Vendas:\n• Levantamento na Loja: Grátis (0 Kz)\n• Centro da Cidade: + 1.500 Kz\n• Zonas Arredores: + 2.500 Kz\n• Outras Zonas: + 4.000 Kz\n\nO total é calculado automaticamente no Carrinho.";
    }

    if (q.includes("whatsapp") || q.includes("contacto") || q.includes("contato") || q.includes("telefone") || q.includes("falar")) {
        return "O WhatsApp oficial da MP Vendas é +244 976 234 420. Você pode enviar seu carrinho pronto ou falar diretamente pelo botão na Loja.";
    }

    if (q.includes("produto") || q.includes("catálogo") || q.includes("catalogo") || q.includes("categoria") || q.includes("tem")) {
        if (!products.length) return "Não há produtos cadastrados no momento.";
        const listText = products.slice(0, 8).map(p => `• ${p.name} — ${Number(p.price).toLocaleString()} Kz (${p.category})`).join("\n");
        return `Produtos disponíveis na MP Vendas:\n${listText}`;
    }

    return null;
}

function sendQuickPrompt(text) {
    document.getElementById("ai-input").value = text;
    askAI();
}

async function askAI() {
    const input = document.getElementById("ai-input");
    const promptText = input.value.trim();
    if (!promptText) return;

    appendChatMessage(promptText, "user");
    input.value = "";

    const storeReply = buildStoreAnswer(promptText);
    if (storeReply) {
        appendChatMessage(storeReply, "bot");
        return;
    }

    const endpoint = localStorage.getItem("mp_vendas_ai_endpoint") || "";
    if (endpoint) {
        const loadingMsg = appendChatMessage("A consultar conhecimento global...", "bot");
        try {
            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt: promptText,
                    storeContext: {
                        name: "MP Vendas",
                        whatsapp: "+244 976 234 420",
                        products: products.map(p => ({ name: p.name, price: p.price, category: p.category }))
                    }
                })
            });
            const data = await res.json();
            loadingMsg.textContent = data.reply || "Não foi possível obter uma resposta do serviço de IA.";
        } catch (err) {
            loadingMsg.textContent = "Não consegui ligar ao serviço externo de IA agora. Para pedidos e atendimento da MP Vendas, fale no WhatsApp +244 976 234 420.";
        }
        return;
    }

    appendChatMessage(
        "Para perguntas fora do catálogo local com conhecimento global, ligue um endpoint HTTPS na secção ADM.\n\nSobre a MP Vendas, pergunte por produtos, preços, taxas de entrega ou WhatsApp (+244 976 234 420).",
        "bot"
    );
}

function addProduct() {
    if (!isSessionValid()) {
        alert("Acesso negado. Apenas o administrador autenticado pode alterar o catálogo.");
        return logoutAdmin();
    }
    resetInactivityTimer();

    const name = document.getElementById("prod-name").value.trim();
    const price = document.getElementById("prod-price").value;
    const category = document.getElementById("prod-cat").value;
    const img = document.getElementById("prod-img").value.trim();

    if (!name || !price || Number(price) <= 0) return alert("Preencha o nome e um preço válido!");

    const newProd = { id: Date.now(), name, price: Number(price), category, img };
    products.unshift(newProd);
    localStorage.setItem("mp_vendas_products", JSON.stringify(products));

    document.getElementById("prod-name").value = "";
    document.getElementById("prod-price").value = "";
    document.getElementById("prod-img").value = "";

    renderProducts();
    alert("Produto publicado na MP Vendas com sucesso!");
}

function deleteProduct(id) {
    if (!isSessionValid()) {
        alert("Acesso negado. Apenas o administrador autenticado pode remover produtos.");
        return logoutAdmin();
    }
    resetInactivityTimer();

    products = products.filter(p => p.id !== id);
    localStorage.setItem("mp_vendas_products", JSON.stringify(products));
    renderProducts();
}

function renderAdminList() {
    const adminList = document.getElementById("admin-products-list");
    adminList.innerHTML = "";
    products.forEach(p => {
        adminList.innerHTML += `
            <div class="cart-item">
                <span>${escapeHTML(p.name)} (${escapeHTML(p.category)})</span>
                <button onclick="deleteProduct(${p.id})" style="background:var(--danger);color:#fff;border:none;padding:5px 10px;border-radius:6px;font-weight:600;cursor:pointer;">Apagar</button>
            </div>
        `;
    });
}

function showSection(id, btn) {
    if (id === "adm" && !isSessionValid()) {
        id = "adm-login";
    }
    document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
    document.querySelectorAll(".nav-btns button").forEach(b => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    else if (id === "adm" || id === "adm-login") document.getElementById("btn-adm").classList.add("active");
}

["click", "keydown", "touchstart"].forEach(evt => {
    document.addEventListener(evt, () => {
        if (isSessionValid()) resetInactivityTimer();
    }, { passive: true });
});

renderProducts();
updateCartUI();

// Demo 3D de 30 segundos no topo da loja
const DEMO_DURATION_SEC = 30;
let demoElapsed = 0;
let demoPlaying = true;

const demoSteps = [
    {
        at: 0,
        caption: "Passo 1: O cliente explora o catálogo da MP Vendas e adiciona o produto ao carrinho.",
        clientAct: "Escolhe produto",
        storeAct: "Catálogo ativo",
        active: "char-cliente"
    },
    {
        at: 10,
        caption: "Passo 2: O carrinho calcula automaticamente a taxa de entrega conforme a zona escolhida.",
        clientAct: "Seleciona zona",
        storeAct: "Calcula taxa",
        active: "char-loja"
    },
    {
        at: 20,
        caption: "Passo 3: Pedido enviado direto para o WhatsApp (+244 976 234 420) para confirmação rápida.",
        clientAct: "Envia no WhatsApp",
        storeAct: "Recebe pedido",
        active: "char-cliente"
    }
];

function updateDemo3DUI() {
    const timerEl = document.getElementById("demo-timer-label");
    const captionEl = document.getElementById("demo-caption-text");
    const clientActEl = document.getElementById("action-cliente");
    const storeActEl = document.getElementById("action-loja");
    const charClient = document.getElementById("char-cliente");
    const charStore = document.getElementById("char-loja");
    if (!timerEl || !captionEl) return;

    const shownSec = String(demoElapsed).padStart(2, "0");
    timerEl.textContent = `${shownSec}s / 30s`;

    let currentStep = demoSteps[0];
    for (const step of demoSteps) {
        if (demoElapsed >= step.at) currentStep = step;
    }

    captionEl.textContent = currentStep.caption;
    clientActEl.textContent = currentStep.clientAct;
    storeActEl.textContent = currentStep.storeAct;

    charClient.classList.toggle("active-step", currentStep.active === "char-cliente");
    charStore.classList.toggle("active-step", currentStep.active === "char-loja");
}

function toggleDemo3D() {
    demoPlaying = !demoPlaying;
    const btn = document.getElementById("btn-toggle-demo");
    if (btn) btn.textContent = demoPlaying ? "Pausar Demo" : "Reproduzir Demo";
}

function restartDemo3D() {
    demoElapsed = 0;
    demoPlaying = true;
    const btn = document.getElementById("btn-toggle-demo");
    if (btn) btn.textContent = "Pausar Demo";
    updateDemo3DUI();
}

setInterval(() => {
    if (!demoPlaying) return;
    demoElapsed += 1;
    if (demoElapsed > DEMO_DURATION_SEC) {
        demoElapsed = 0;
    }
    updateDemo3DUI();
}, 1000);

updateDemo3DUI();

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
}
