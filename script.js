
// =====================================
// MONEYFLOW - CONTROLE FINANCEIRO
// =====================================

// Classe que representa uma movimentação
class Transacao {
    constructor(id, descricao, tipo, categoria, valor, data) {
        this.id = id;
        this.descricao = descricao;
        this.tipo = tipo;
        this.categoria = categoria;
        this.valor = Number(valor);
        this.data = data;
    }
}

// Elementos do HTML
const form = document.getElementById("formTransacao");
const descricaoInput = document.getElementById("descricao");
const categoriaInput = document.getElementById("categoria");
const valorInput = document.getElementById("valor");
const dataInput = document.getElementById("data");
const lista = document.getElementById("listaTransacoes");

const pesquisaInput = document.getElementById("pesquisa");
const filtroCategoria = document.getElementById("filtroCategoria");

const saldoTotal = document.getElementById("saldoTotal");
const totalEntradas = document.getElementById("totalEntradas");
const totalSaidas = document.getElementById("totalSaidas");

const botaoSalvar = document.getElementById("botaoSalvar");
const botaoCancelar = document.getElementById("botaoCancelar");
const editandoId = document.getElementById("editandoId");

const mensagemVazia = document.getElementById("mensagemVazia");

// Lista de movimentações
let transacoes = carregarDados();

// =====================================
// ARMAZENAMENTO
// =====================================

function carregarDados() {
    const dados = localStorage.getItem("moneyflow_transacoes");

    if (!dados) {
        return [];
    }

    try {
        const registros = JSON.parse(dados);

        if (!Array.isArray(registros)) {
            return [];
        }

        return registros.map(item =>
            new Transacao(
                item.id,
                item.descricao,
                item.tipo,
                item.categoria,
                item.valor,
                item.data
            )
        );
    } catch (erro) {
        console.error("Erro ao carregar dados:", erro);
        return [];
    }
}

function salvarDados() {
    localStorage.setItem(
        "moneyflow_transacoes",
        JSON.stringify(transacoes)
    );
}

// =====================================
// FORMATAÇÃO
// =====================================

function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function formatarData(data) {
    if (!data) return "";

    const partes = data.split("-");

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, caractere => {
        const entidades = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entidades[caractere];
    });
}

// =====================================
// CADASTRAR MOVIMENTAÇÃO
// =====================================

form.addEventListener("submit", function(event) {
    event.preventDefault();

    const descricao = descricaoInput.value.trim();
    const tipo = document.querySelector('input[name="tipo"]:checked').value;
    const categoria = categoriaInput.value;
    const valor = Number(valorInput.value);
    const data = dataInput.value;

    if (!descricao || !categoria || !data || !Number.isFinite(valor) || valor <= 0) {
        alert("Preencha todos os campos corretamente.");
        return;
    }

    // Verifica se está editando ou cadastrando
    if (editandoId.value) {

        const id = Number(editandoId.value);

        const indice = transacoes.findIndex(
            item => item.id === id
        );

        if (indice !== -1) {
            transacoes[indice] = new Transacao(
                id,
                descricao,
                tipo,
                categoria,
                valor,
                data
            );
        }

        alert("Movimentação atualizada com sucesso!");

    } else {

        const novaTransacao = new Transacao(
            Date.now(),
            descricao,
            tipo,
            categoria,
            valor,
            data
        );

        transacoes.push(novaTransacao);

        alert("Movimentação cadastrada com sucesso!");
    }

    salvarDados();
    atualizarSistema();
    limparFormulario();
});

// =====================================
// EXIBIR MOVIMENTAÇÕES
// =====================================

function exibirTransacoes() {

    const pesquisa = pesquisaInput.value.toLowerCase().trim();
    const categoriaSelecionada = filtroCategoria.value;

    const filtradas = transacoes.filter(item => {

        const correspondeDescricao =
            item.descricao.toLowerCase().includes(pesquisa);

        const correspondeCategoria =
            categoriaSelecionada === "" ||
            item.categoria === categoriaSelecionada;

        return correspondeDescricao && correspondeCategoria;
    });

    // Ordena pelas datas mais recentes
    filtradas.sort((a, b) => {
        return b.data.localeCompare(a.data) || b.id - a.id;
    });

    lista.innerHTML = "";

    mensagemVazia.style.display =
        filtradas.length === 0 ? "block" : "none";

    filtradas.forEach(item => {

        const linha = document.createElement("tr");

        const tipoClasse =
            item.tipo === "entrada"
                ? "valor-entrada"
                : "valor-saida";

        const sinal =
            item.tipo === "entrada" ? "+" : "-";

        linha.innerHTML = `
            <td>
                <strong>${escaparHTML(item.descricao)}</strong>
                <br>
                <small>${item.tipo === "entrada" ? "Entrada" : "Saída"}</small>
            </td>

            <td>
                <span class="categoria-tag">
                    ${escaparHTML(item.categoria)}
                </span>
            </td>

            <td>${formatarData(item.data)}</td>

            <td class="${tipoClasse}">
                ${sinal} ${formatarMoeda(item.valor)}
            </td>

            <td>
                <div class="acoes">
                    <button
                        class="editar"
                        data-acao="editar"
                        data-id="${item.id}"
                        title="Editar"
                        aria-label="Editar movimentação"
                    >✎</button>

                    <button
                        class="excluir"
                        data-acao="excluir"
                        data-id="${item.id}"
                        title="Excluir"
                        aria-label="Excluir movimentação"
                    >✕</button>
                </div>
            </td>
        `;

        lista.appendChild(linha);
    });
}

// =====================================
// EDITAR E EXCLUIR
// =====================================

lista.addEventListener("click", function(event) {

    const botao = event.target.closest("button[data-acao]");

    if (!botao) return;

    const id = Number(botao.dataset.id);
    const acao = botao.dataset.acao;

    if (acao === "editar") {
        editarTransacao(id);
    }

    if (acao === "excluir") {
        excluirTransacao(id);
    }
});

function editarTransacao(id) {

    const item = transacoes.find(
        transacao => transacao.id === id
    );

    if (!item) return;

    editandoId.value = item.id;

    descricaoInput.value = item.descricao;
    categoriaInput.value = item.categoria;
    valorInput.value = item.valor;
    dataInput.value = item.data;

    document.querySelector(
        `input[name="tipo"][value="${item.tipo}"]`
    ).checked = true;

    botaoSalvar.textContent = "Salvar alterações";
    botaoCancelar.hidden = false;

    document.querySelector(".formulario-painel").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function excluirTransacao(id) {

    const confirmar = confirm(
        "Tem certeza que deseja excluir esta movimentação?"
    );

    if (!confirmar) return;

    transacoes = transacoes.filter(
        item => item.id !== id
    );

    if (Number(editandoId.value) === id) {
        limparFormulario();
    }

    salvarDados();
    atualizarSistema();

    alert("Movimentação excluída com sucesso!");
}

// =====================================
// RESUMO FINANCEIRO
// =====================================

function atualizarResumo() {

    let entradas = 0;
    let saidas = 0;

    transacoes.forEach(item => {

        if (item.tipo === "entrada") {
            entradas += item.valor;
        } else {
            saidas += item.valor;
        }
    });

    const saldo = entradas - saidas;

    totalEntradas.textContent = formatarMoeda(entradas);
    totalSaidas.textContent = formatarMoeda(saidas);
    saldoTotal.textContent = formatarMoeda(saldo);

    saldoTotal.style.color =
        saldo < 0 ? "#E05252" : "#145A43";
}

// =====================================
// LIMPAR FORMULÁRIO
// =====================================

function limparFormulario() {

    form.reset();

    editandoId.value = "";

    document.querySelector(
        'input[name="tipo"][value="entrada"]'
    ).checked = true;

    botaoSalvar.textContent = "+ Adicionar movimentação";

    botaoCancelar.hidden = true;

    dataInput.value = obterDataLocal();
}

function obterDataLocal() {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

// =====================================
// PESQUISA E FILTROS
// =====================================

pesquisaInput.addEventListener("input", exibirTransacoes);

filtroCategoria.addEventListener("change", exibirTransacoes);

botaoCancelar.addEventListener("click", limparFormulario);

// =====================================
// DATA DO CABEÇALHO
// =====================================

document.getElementById("dataAtual").textContent =
    new Date().toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    });

// =====================================
// ATUALIZAR SISTEMA
// =====================================

function atualizarSistema() {
    atualizarResumo();
    exibirTransacoes();
}

// Inicialização
dataInput.value = obterDataLocal();

atualizarSistema();
