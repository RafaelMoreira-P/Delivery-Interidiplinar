// ============================================================
// SCRIPT.JS — Lógica compartilhada entre todas as páginas
// ============================================================

// Catálogo demonstrativo do delivery
const produtos = [
  { id: "combinado-kai", nome: "Combinado Kai", categoria: "combinados", descricao: "Seleção da casa com salmão, atum e rolls especiais.", preco: 89.9, nota: "4,9", etiqueta: "Favorito", imagem: "combinado-premium.jpg", alt: "Combinado japonês com nigiris e sushis variados" },
  { id: "nigiri-salmao", nome: "Dupla de nigiri", categoria: "sushis", descricao: "Salmão fresco sobre arroz temperado no ponto.", preco: 24.9, nota: "4,8", etiqueta: "Clássico", imagem: "sushi-variado.jpg", alt: "Nigiris de salmão e sushi japonês" },
  { id: "selecao-24", nome: "Seleção 24 peças", categoria: "combinados", descricao: "Uma seleção colorida de makis, uramakis e nigiris.", preco: 74.9, nota: "5,0", etiqueta: "Para compartilhar", imagem: "seleccao-sushi.jpg", alt: "Seleção de sushis e makis vistos de cima" },
  { id: "uramaki-salmao", nome: "Uramaki de salmão", categoria: "sushis", descricao: "Salmão, cream cheese e cebolinha em arroz delicado.", preco: 32.9, nota: "4,9", etiqueta: "Mais pedido", imagem: "sushi-variado.jpg", alt: "Sushi enrolado com salmão" },
  { id: "ramen-miso", nome: "Ramen de missô", categoria: "quentes", descricao: "Caldo encorpado, noodles, cebolinha e toque de gergelim.", preco: 42.9, nota: "4,7", etiqueta: "Quentinho", imagem: "combinado-premium.jpg", alt: "Prato japonês preparado com ingredientes frescos" },
  { id: "cha-verde", nome: "Chá verde gelado", categoria: "bebidas", descricao: "Chá verde leve, servido gelado e sem açúcar.", preco: 9.9, nota: "4,8", etiqueta: "Leve", imagem: "seleccao-sushi.jpg", alt: "Seleção de pratos japoneses frescos" }
];

// Estado inicial carregado do localStorage
let sacola = carregarArmazenamento("kai-sacola", []);
let pedidos = carregarArmazenamento("kai-pedidos", []);
let usuario = carregarArmazenamento("kai-usuario", null);
let categoriaAtual = "todos";
let avisoTemporizador;

// ── Utilitários ──────────────────────────────────────────────

function carregarArmazenamento(chave, valorPadrao) {
  try {
    const valor = localStorage.getItem(chave);
    return valor ? JSON.parse(valor) : valorPadrao;
  } catch {
    return valorPadrao;
  }
}

function salvarArmazenamento(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    mostrarAviso("Não foi possível salvar os dados neste navegador.");
  }
}

function formatarPreco(valor) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function escaparTexto(valor = "") {
  return String(valor).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function mostrarAviso(mensagem) {
  const aviso = document.getElementById("aviso-flutuante");
  if (!aviso) return;
  aviso.textContent = mensagem;
  aviso.classList.add("visivel");
  window.clearTimeout(avisoTemporizador);
  avisoTemporizador = window.setTimeout(() => aviso.classList.remove("visivel"), 3000);
}

// ── Detecção de página atual ──────────────────────────────────

function paginaAtual() {
  const path = location.pathname.split("/").pop() || "index.html";
  if (path === "" || path === "index.html") return "inicio";
  if (path === "produtos.html") return "produtos";
  if (path === "carrinho.html") return "carrinho";
  if (path === "pedidos.html") return "pedidos";
  if (path === "perfil.html") return "perfil";
  return "inicio";
}

// ── Contador da sacola ────────────────────────────────────────

function atualizarContadorSacola() {
  const el = document.getElementById("contador-carrinho");
  if (!el) return;
  el.textContent = sacola.reduce((soma, item) => soma + item.quantidade, 0);
}

// ── Cartão de produto ─────────────────────────────────────────

function criarCartaoProduto(produto) {
  const favoritos = carregarArmazenamento("kai-favoritos", []);
  const favoritado = favoritos.includes(produto.id);
  return `
    <article class="cartao-produto">
      <div class="imagem-produto">
        <img src="${produto.imagem}" alt="${produto.alt}" loading="lazy">
        <span class="etiqueta-produto">${produto.etiqueta}</span>
        <button class="botao-favorito ${favoritado ? "favoritado" : ""}" data-favorito="${produto.id}" aria-label="${favoritado ? "Remover dos" : "Adicionar aos"} favoritos">${favoritado ? "♥" : "♡"}</button>
      </div>
      <div class="detalhes-produto">
        <div class="linha-titulo-produto"><h3>${produto.nome}</h3><span class="nota-produto"><span>★</span> ${produto.nota}</span></div>
        <p class="descricao-produto">${produto.descricao}</p>
        <div class="rodape-produto">
          <span class="preco-produto">${formatarPreco(produto.preco)} <small>/ porção</small></span>
          <button class="botao-adicionar" data-adicionar="${produto.id}" aria-label="Adicionar ${produto.nome} à sacola">+</button>
        </div>
      </div>
    </article>`;
}

// ── Vitrine (index) ───────────────────────────────────────────

function renderizarVitrine() {
  const el = document.getElementById("produtos-vitrine");
  if (!el) return;
  const itens = categoriaAtual === "todos"
    ? produtos.slice(0, 3)
    : produtos.filter(p => p.categoria === categoriaAtual).slice(0, 3);
  el.innerHTML = itens.map(criarCartaoProduto).join("");
}

// ── Cardápio completo (produtos) ──────────────────────────────

function renderizarProdutos() {
  const el = document.getElementById("grade-produtos");
  if (!el) return;
  const busca = (document.getElementById("busca-produtos")?.value || "").trim().toLocaleLowerCase("pt-BR");
  const ordem = document.getElementById("ordenar-produtos")?.value || "destaques";
  let resultado = produtos.filter(p => {
    const categoriaOk = categoriaAtual === "todos" || p.categoria === categoriaAtual;
    const texto = `${p.nome} ${p.descricao} ${p.categoria}`.toLocaleLowerCase("pt-BR");
    return categoriaOk && texto.includes(busca);
  });
  if (ordem === "menor-preco") resultado.sort((a, b) => a.preco - b.preco);
  if (ordem === "maior-preco") resultado.sort((a, b) => b.preco - a.preco);
  el.innerHTML = resultado.map(criarCartaoProduto).join("");
  const vazio = document.getElementById("mensagem-vazia");
  if (vazio) vazio.hidden = resultado.length > 0;
}

// ── Sacola (carrinho) ─────────────────────────────────────────

function adicionarNaSacola(id) {
  const item = sacola.find(p => p.id === id);
  if (item) item.quantidade += 1;
  else sacola.push({ id, quantidade: 1 });
  salvarArmazenamento("kai-sacola", sacola);
  atualizarContadorSacola();
  renderizarSacola();
  const produto = produtos.find(p => p.id === id);
  mostrarAviso(`${produto.nome} adicionado à sua sacola.`);
}

function alterarQuantidade(id, diferenca) {
  const item = sacola.find(p => p.id === id);
  if (!item) return;
  item.quantidade += diferenca;
  sacola = sacola.filter(p => p.quantidade > 0);
  salvarArmazenamento("kai-sacola", sacola);
  atualizarContadorSacola();
  renderizarSacola();
}

function renderizarSacola() {
  const contenedor = document.getElementById("itens-carrinho");
  const resumo = document.getElementById("resumo-carrinho");
  if (!contenedor) return;

  if (!sacola.length) {
    contenedor.innerHTML = `
      <div class="estado-vazio">
        <span>🍣</span>
        <h2>Sua sacola está esperando.</h2>
        <p>Escolha algo gostoso no cardápio para começar seu pedido.</p>
        <a class="botao-principal" href="produtos.html">Explorar cardápio <span>→</span></a>
      </div>`;
    if (resumo) resumo.innerHTML = "";
    return;
  }

  contenedor.innerHTML = sacola.map(item => {
    const p = produtos.find(x => x.id === item.id);
    if (!p) return "";
    return `
      <article class="item-carrinho">
        <img src="${p.imagem}" alt="${p.alt}">
        <div>
          <h3>${p.nome}</h3>
          <p>${p.descricao}</p>
          <div class="controles-quantidade">
            <button data-quantidade="-1" data-id="${p.id}" aria-label="Diminuir quantidade de ${p.nome}">−</button>
            <span>${item.quantidade}</span>
            <button data-quantidade="1" data-id="${p.id}" aria-label="Aumentar quantidade de ${p.nome}">+</button>
          </div>
        </div>
        <span class="preco-item">${formatarPreco(p.preco * item.quantidade)}</span>
      </article>`;
  }).join("");

  const subtotal = sacola.reduce((soma, item) => {
    return soma + (produtos.find(p => p.id === item.id)?.preco || 0) * item.quantidade;
  }, 0);
  const frete = subtotal >= 99 ? 0 : 8.9;

  if (resumo) {
    resumo.innerHTML = `
      <h2>Resumo do pedido</h2>
      <div class="linha-resumo"><span>Subtotal</span><span>${formatarPreco(subtotal)}</span></div>
      <div class="linha-resumo"><span>Entrega</span><span>${frete === 0 ? "Grátis" : formatarPreco(frete)}</span></div>
      <div class="linha-resumo total"><span>Total</span><span>${formatarPreco(subtotal + frete)}</span></div>
      <button class="botao-principal" id="finalizar-pedido">Finalizar pedido <span>→</span></button>
      <p class="aviso-frete">${frete === 0 ? "Você ganhou frete grátis!" : `Faltam ${formatarPreco(99 - subtotal)} para o frete grátis.`}</p>`;
  }
}

// ── Pedidos ───────────────────────────────────────────────────

function renderizarPedidos() {
  const lista = document.getElementById("lista-pedidos");
  if (!lista) return;

  if (!pedidos.length) {
    lista.innerHTML = `
      <div class="estado-vazio">
        <span>🧾</span>
        <h2>Seus pedidos aparecem por aqui.</h2>
        <p>Quando fizer seu primeiro pedido, você poderá acompanhar tudo nesta página.</p>
        <a class="botao-principal" href="produtos.html">Ver o cardápio <span>→</span></a>
      </div>`;
    return;
  }

  lista.innerHTML = pedidos.map(pedido => {
    const nomes = pedido.itens.map(item => {
      const nome = produtos.find(p => p.id === item.id)?.nome || "Item";
      return `${item.quantidade}× ${escaparTexto(nome)}`;
    }).join(", ");
    return `
      <article class="cartao-pedido">
        <div class="informacoes-pedido">
          <span class="icone-pedido">🍣</span>
          <span>
            <b>Pedido #${escaparTexto(pedido.numero)}</b>
            <small>${escaparTexto(pedido.data)}</small>
          </span>
        </div>
        <span class="estado-pedido">${escaparTexto(pedido.estado)}</span>
        <div class="detalhes-pedido">
          <span>${nomes}</span>
          <span>Total: <b>${formatarPreco(pedido.total)}</b></span>
          <button class="botao-repetir" data-repetir="${escaparTexto(pedido.numero)}">Pedir de novo</button>
        </div>
      </article>`;
  }).join("");
}

function finalizarPedido() {
  if (!sacola.length) return;
  if (!usuario) {
    mostrarAviso("Entre ou crie uma conta para concluir seu pedido.");
    abrirModalAcesso("entrar");
    return;
  }
  const subtotal = sacola.reduce((soma, item) => {
    return soma + (produtos.find(p => p.id === item.id)?.preco || 0) * item.quantidade;
  }, 0);
  const frete = subtotal >= 99 ? 0 : 8.9;
  const novoPedido = {
    numero: String(Date.now()).slice(-6),
    data: new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" }).format(new Date()),
    estado: "Recebido",
    itens: sacola.map(item => ({ ...item })),
    total: subtotal + frete
  };
  pedidos.unshift(novoPedido);
  salvarArmazenamento("kai-pedidos", pedidos);
  sacola = [];
  salvarArmazenamento("kai-sacola", sacola);
  atualizarContadorSacola();
  mostrarAviso("Pedido confirmado! A cozinha já recebeu seu pedido.");
  setTimeout(() => {
    window.location.href = "pedidos.html";
  }, 1200);
}

function repetirPedido(numero) {
  const pedido = pedidos.find(p => p.numero === numero);
  if (!pedido) return;
  pedido.itens.forEach(itemPedido => {
    const itemAtual = sacola.find(i => i.id === itemPedido.id);
    if (itemAtual) itemAtual.quantidade += itemPedido.quantidade;
    else sacola.push({ ...itemPedido });
  });
  salvarArmazenamento("kai-sacola", sacola);
  atualizarContadorSacola();
  mostrarAviso("Itens adicionados novamente à sua sacola.");
  setTimeout(() => {
    window.location.href = "carrinho.html";
  }, 1200);
}

// ── Perfil ────────────────────────────────────────────────────

function preencherPerfil() {
  const pessoa = usuario || {};
  const nomePerfil = document.getElementById("nome-perfil");
  const emailPerfil = document.getElementById("email-perfil");
  const avatarPerfil = document.getElementById("avatar-perfil");
  if (nomePerfil) nomePerfil.textContent = pessoa.nome ? `Olá, ${pessoa.nome.split(" ")[0]}` : "Olá, visitante";
  if (emailPerfil) emailPerfil.textContent = pessoa.email || "Entre ou crie sua conta para salvar seus dados.";
  if (avatarPerfil) avatarPerfil.textContent = pessoa.nome ? pessoa.nome.trim().charAt(0).toLocaleUpperCase("pt-BR") : "K";
  const campos = { "perfil-nome": "nome", "perfil-email": "email", "perfil-cpf": "cpf", "perfil-telefone": "telefone", "perfil-endereco": "endereco" };
  Object.entries(campos).forEach(([id, chave]) => {
    const el = document.getElementById(id);
    if (el) el.value = pessoa[chave] || "";
  });
  const botao = document.getElementById("botao-editar-perfil");
  if (botao) botao.textContent = usuario ? "Conta ativa" : "Entrar / cadastrar";
}

// ── Categorias ────────────────────────────────────────────────

function selecionarCategoria(categoria) {
  categoriaAtual = categoria;
  document.querySelectorAll(".filtro-produto, .categoria-atalho").forEach(botao => {
    botao.classList.toggle("selecionado", botao.dataset.filtro === categoria);
  });
  renderizarProdutos();
  renderizarVitrine();
}

// ── Modal de acesso ───────────────────────────────────────────

function abrirModalAcesso(aba = "entrar") {
  const modal = document.getElementById("fundo-modal");
  if (!modal) return;
  modal.classList.add("aberto");
  modal.setAttribute("aria-hidden", "false");
  selecionarAbaModal(aba);
  document.body.style.overflow = "hidden";
}

function fecharModalAcesso() {
  const modal = document.getElementById("fundo-modal");
  if (!modal) return;

  const botaoAtivo = document.activeElement;
  if (modal.contains(botaoAtivo)) {
    botaoAtivo.blur();
  }

  modal.classList.remove("aberto");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}


function selecionarAbaModal(aba) {
  document.querySelectorAll(".aba-modal").forEach(b => b.classList.toggle("ativa", b.dataset.aba === aba));
  const entrar = document.getElementById("formulario-entrar");
  const cadastrar = document.getElementById("formulario-cadastro");
  if (entrar) entrar.classList.toggle("ativo", aba === "entrar");
  if (cadastrar) cadastrar.classList.toggle("ativo", aba === "cadastrar");
}

// ── Máscaras ──────────────────────────────────────────────────

function aplicarMascara(campo) {
  const digitos = campo.value.replace(/\D/g, "");
  const ehCpf = campo.name === "cpf" || campo.classList.contains("campo-cpf") || campo.id === "perfil-cpf";
  if (ehCpf) {
    const v = digitos.slice(0, 11);
    campo.value = v.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  } else {
    const v = digitos.slice(0, 11);
    campo.value = v.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d{1,4})$/, "$1-$2");
  }
}

function validarDadosNumericos(formulario) {
  const campoCpf = formulario.querySelector('[name="cpf"]');
  const campoTelefone = formulario.querySelector('[name="telefone"]');
  if (campoCpf && campoCpf.value.replace(/\D/g, "").length !== 11) {
    mostrarAviso("Digite um CPF com 11 números.");
    campoCpf.focus();
    return false;
  }
  if (campoTelefone && ![10, 11].includes(campoTelefone.value.replace(/\D/g, "").length)) {
    mostrarAviso("Digite um celular com DDD e 10 ou 11 números.");
    campoTelefone.focus();
    return false;
  }
  return true;
}

// ── Tema ──────────────────────────────────────────────────────

const botaoTema = document.getElementById("alternar-tema");

function aplicarTema(escuro) {
  document.body.classList.toggle("tema-escuro", escuro);
  if (botaoTema) {
    botaoTema.innerHTML = escuro ? '<span aria-hidden="true">☀</span>' : '<span aria-hidden="true">☾</span>';
    botaoTema.setAttribute("aria-label", escuro ? "Ativar modo claro" : "Ativar modo escuro");
  }
  salvarArmazenamento("kai-tema-escuro", escuro);
}

aplicarTema(carregarArmazenamento("kai-tema-escuro", false));
if (botaoTema) botaoTema.addEventListener("click", () => aplicarTema(!document.body.classList.contains("tema-escuro")));

// ── Eventos globais (delegação) ───────────────────────────────

document.addEventListener("click", evento => {
  const abrirAcesso = evento.target.closest("[data-abrir-acesso]");
  if (abrirAcesso) {
    abrirModalAcesso(abrirAcesso.dataset.abrirAcesso);
    return;
  }

  const adicionar = evento.target.closest("[data-adicionar]");
  if (adicionar) {
    adicionarNaSacola(adicionar.dataset.adicionar);
    return;
  }

  const alterar = evento.target.closest("[data-quantidade]");
  if (alterar) {
    alterarQuantidade(alterar.dataset.id, Number(alterar.dataset.quantidade));
    return;
  }

  const favorito = evento.target.closest("[data-favorito]");
  if (favorito) {
    const favoritos = carregarArmazenamento("kai-favoritos", []);
    const id = favorito.dataset.favorito;
    const atualizados = favoritos.includes(id) ? favoritos.filter(i => i !== id) : [...favoritos, id];
    salvarArmazenamento("kai-favoritos", atualizados);
    renderizarProdutos();
    renderizarVitrine();
    return;
  }

  const categoria = evento.target.closest("[data-filtro]");
  if (categoria) {
    selecionarCategoria(categoria.dataset.filtro);
    return;
  }

  const repetir = evento.target.closest("[data-repetir]");
  if (repetir) {
    repetirPedido(repetir.dataset.repetir);
    return;
  }

  if (evento.target.closest("#finalizar-pedido")) {
    finalizarPedido();
  }
});

// Menu mobile
const botaoMenu = document.getElementById("alternar-menu");
if (botaoMenu) {
  botaoMenu.addEventListener("click", () => {
    const nav = document.getElementById("navegacao-principal");
    const aberta = nav.classList.toggle("aberta");
    botaoMenu.setAttribute("aria-expanded", String(aberta));
  });
}

// Busca e ordenação (página de produtos)
document.getElementById("busca-produtos")?.addEventListener("input", renderizarProdutos);
document.getElementById("ordenar-produtos")?.addEventListener("change", renderizarProdutos);

// Atalho de teclado Ctrl/Cmd+K
document.addEventListener("keydown", evento => {
  if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
    evento.preventDefault();
    const busca = document.getElementById("busca-produtos");
    if (busca) {
      busca.focus();
      return;
    }
    window.location.href = "produtos.html";
  }
  if (evento.key === "Escape") fecharModalAcesso();
});

// Máscaras em inputs
document.addEventListener("input", evento => {
  const campo = evento.target;
  if (campo.matches('[name="cpf"],[name="telefone"],.campo-cpf,.campo-telefone,#perfil-cpf,#perfil-telefone')) {
    aplicarMascara(campo);
  }
});

// Modal — abas e fechamento
document.querySelectorAll(".aba-modal").forEach(b => b.addEventListener("click", () => selecionarAbaModal(b.dataset.aba)));
document.getElementById("fechar-modal")?.addEventListener("click", fecharModalAcesso);
document.getElementById("fundo-modal")?.addEventListener("click", e => {
  if (e.target.id === "fundo-modal") fecharModalAcesso();
});

// ============================================================
// SCRIPT.JS — Lógica compartilhada
// ============================================================

// --- (MANTENHA A LISTA DE PRODUTOS E FUNÇÕES DE UTILITÁRIOS AQUI) ---

// ── Modal de acesso ───────────────────────────────────────────
function abrirModalAcesso(aba = "entrar") {
  const modal = document.getElementById("fundo-modal");
  if (!modal) return;
  modal.classList.add("aberto");
  modal.setAttribute("aria-hidden", "false");
  selecionarAbaModal(aba);
  document.body.style.overflow = "hidden";
}

function fecharModalAcesso() {
  const modal = document.getElementById("fundo-modal");
  if (!modal) return;
  modal.classList.remove("aberto");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function selecionarAbaModal(aba) {
  document.querySelectorAll(".aba-modal").forEach(b => b.classList.toggle("ativa", b.dataset.aba === aba));
  document.getElementById("formulario-entrar")?.classList.toggle("ativo", aba === "entrar");
  document.getElementById("formulario-cadastro")?.classList.toggle("ativo", aba === "cadastrar");
}

// ── Eventos globais (DELEGAÇÃO CORRIGIDA) ──────────────────────
document.addEventListener("click", evento => {
  // Botão de abrir modal
  const abrirAcesso = evento.target.closest("[data-abrir-acesso]");
  if (abrirAcesso) {
    abrirModalAcesso(abrirAcesso.dataset.abrirAcesso);
    return;
  }
  
  // Fechar modal
  if (evento.target.id === "fechar-modal" || evento.target.id === "fundo-modal") {
    fecharModalAcesso();
  }
  
  // Outros eventos...
});

// ── Cadastro (VERSÃO DE DEPURAÇÃO) ──────────────────────
document.getElementById("formulario-cadastro")?.addEventListener("submit", async evento => {
  evento.preventDefault();
  
  // FormData coleta tudo automaticamente pelos atributos 'name'
  const formData = new FormData(evento.currentTarget);
  const novoCliente = {
    Nome: formData.get("nome"),      // Deve ser igual ao name="nome"
    Email: formData.get("email"),
    CPF: formData.get("cpf"),
    Telefone: formData.get("telefone"), // Deve ser igual ao name="telefone"
    Endereco: "Não informado",
    Senha: formData.get("senha")
};


  console.log("Dados coletados:", novoCliente); // Veja no console se os dados aparecem

  try {
    const resposta = await fetch("https://localhost:7246/api/Clientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(novoCliente)
    });

    if (resposta.ok) {
      alert("Conta criada com sucesso!");
      evento.currentTarget.reset();
      fecharModalAcesso();
    } else {
      alert("Erro ao criar conta. Verifique o console.");
    }
  } catch (erro) {
    alert("Erro de conexão com a API.");
  }
});



// ── Inicialização ─────────────────────────────────────────────
document.querySelectorAll(".aba-modal").forEach(b => b.addEventListener("click", () => selecionarAbaModal(b.dataset.aba)));



// Login
document.getElementById("formulario-entrar")?.addEventListener("submit", async evento => {
  evento.preventDefault();
  mostrarAviso("Login ainda não foi implementado no backend.");
});

// Formulário de perfil
document.getElementById("formulario-perfil")?.addEventListener("submit", evento => {
  evento.preventDefault();
  const form = evento.currentTarget;
  if (!validarDadosNumericos(form)) return;
  const dados = new FormData(form);
  usuario = {
    ...(usuario || {}),
    nome: String(dados.get("nome")).trim(),
    email: String(dados.get("email")).trim(),
    cpf: String(dados.get("cpf")),
    telefone: String(dados.get("telefone")),
    endereco: String(dados.get("endereco")).trim()
  };
  salvarArmazenamento("kai-usuario", usuario);
  preencherPerfil();
  mostrarAviso("Seus dados foram salvos neste navegador.");
});

// Formulário de novidades
document.getElementById("formulario-novidades")?.addEventListener("submit", evento => {
  evento.preventDefault();
  evento.currentTarget.reset();
  mostrarAviso("E-mail anotado! Obrigado por acompanhar as novidades da KAI.");
});

// ── Inicialização por página ──────────────────────────────────

atualizarContadorSacola();

switch (paginaAtual()) {
  case "inicio":
    renderizarVitrine();
    break;
  case "produtos":
    renderizarProdutos();
    break;
  case "carrinho":
    renderizarSacola();
    break;
  case "pedidos":
    renderizarPedidos();
    break;
  case "perfil":
    preencherPerfil();
    break;
}
