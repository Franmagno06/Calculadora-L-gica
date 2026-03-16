const visor = document.getElementById('calc-display');
const visorErro = document.getElementById('calc-error');
const secaoResultados = document.getElementById('results-section');
const corpoTabelaVerdade = document.getElementById('truth-table');
const resumoResultados = document.getElementById('results-summary');

// Precedência dos Operadores (Ordem de Resolução)
const PRECEDENCIA = {
    '~': 5,
    '∧': 4,
    '∨': 3,
    '⊕': 3,
    '→': 2,
    '↔': 1
};

// Funções Lógicas (Como cada operador matemático funciona)
const FUNCOES_LOGICAS = {
    '~': (a) => !a,
    '∧': (a, b) => a && b,
    '∨': (a, b) => a || b,
    '⊕': (a, b) => a !== b,
    '→': (a, b) => !a || b,
    '↔': (a, b) => a === b
};

function inserirCaracter(caracter) {
    if (visor.value === 'Erro' || visor.value === 'Falso' || visor.value === 'Verdadeiro') {
        visor.value = '';
    }
    visor.value += caracter;
    visorErro.value = '';
    // Rolagem para o final do visor
    visor.scrollLeft = visor.scrollWidth;
}

function limparVisor() {
    visor.value = '';
    visorErro.value = '';
    fecharResultados();
}

function apagarUltimo() {
    if (visor.value === 'Erro' || visor.value === 'Falso' || visor.value === 'Verdadeiro') {
        visor.value = '';
    } else {
        visor.value = visor.value.slice(0, -1);
    }
    visorErro.value = '';
}

function fecharResultados() {
    secaoResultados.style.display = 'none';
}

function mostrarErro(mensagem) {
    visorErro.value = mensagem;
    secaoResultados.style.display = 'none';
}

// Tokenizador: Pega o texto e divide em "pedacinhos" com significado
function tokenizarEpressao(expressao) {
    const tokens = [];
    for (let i = 0; i < expressao.length; i++) {
        let caracter = expressao[i];
        if (/\s/.test(caracter)) continue; // Ignora espaços
        if (/[A-Z]/.test(caracter)) {
            tokens.push({ tipo: 'VARIAVEL', valor: caracter });
        } else if (PRECEDENCIA.hasOwnProperty(caracter)) {
            tokens.push({ tipo: 'OPERADOR', valor: caracter });
        } else if (caracter === '(' || caracter === ')') {
            tokens.push({ tipo: 'PARENTESE', valor: caracter });
        } else {
            throw new Error(`Caractere inválido: ${caracter} `);
        }
    }
    return tokens;
}

// Algoritmo "Shunting Yard": Organiza a conta baseada em qual operador é mais importante
function organizarNotacaoPolonesaInversa(tokens) {
    const saida = [];
    const operadores = [];

    for (const token of tokens) {
        if (token.tipo === 'VARIAVEL' || token.tipo === 'BOOLEANO') {
            saida.push(token);
        } else if (token.tipo === 'OPERADOR') {
            while (operadores.length > 0) {
                const topo = operadores[operadores.length - 1];
                if (topo.tipo === 'OPERADOR' && PRECEDENCIA[topo.valor] >= PRECEDENCIA[token.valor]) {
                    if (token.valor === '~' && topo.valor === '~') break; // O 'NÃO' pode acumular (Ex: ~~P)
                    saida.push(operadores.pop());
                } else {
                    break;
                }
            }
            operadores.push(token);
        } else if (token.tipo === 'PARENTESE') {
            if (token.valor === '(') {
                operadores.push(token);
            } else if (token.valor === ')') {
                let achouParenteseEsquerdo = false;
                while (operadores.length > 0) {
                    const topo = operadores.pop();
                    if (topo.valor === '(') {
                        achouParenteseEsquerdo = true;
                        break;
                    } else {
                        saida.push(topo);
                    }
                }
                if (!achouParenteseEsquerdo) {
                    throw new Error('Parênteses desbalanceados (faltou abrir um)');
                }
            }
        }
    }

    while (operadores.length > 0) {
        const topo = operadores.pop();
        if (topo.tipo === 'PARENTESE') {
            throw new Error('Parênteses desbalanceados (faltou fechar um)');
        }
        saida.push(topo);
    }

    return saida;
}

// Avalia/Calcula o resultado da expressão montada acima dado V ou F para cada letra
function calcularResultado(filaPolonesa, ambienteValores) {
    const pilha = [];

    for (const token of filaPolonesa) {
        if (token.tipo === 'VARIAVEL') {
            if (ambienteValores[token.valor] !== undefined) {
                pilha.push(ambienteValores[token.valor]);
            } else {
                throw new Error(`Variável não informada: ${token.valor} `);
            }
        } else if (token.tipo === 'BOOLEANO') {
            pilha.push(token.valor);
        } else if (token.tipo === 'OPERADOR') {
            if (token.valor === '~') {
                if (pilha.length < 1) throw new Error('Cálculo incompleto (falta algo para tentar negar)');
                const a = pilha.pop();
                pilha.push(FUNCOES_LOGICAS['~'](a));
            } else {
                if (pilha.length < 2) throw new Error('Cálculo incompleto (faltam itens antes de um operador)');
                const b = pilha.pop();
                const a = pilha.pop();
                pilha.push(FUNCOES_LOGICAS[token.valor](a, b));
            }
        }
    }

    if (pilha.length !== 1) {
        throw new Error('Expressão mal escrita (Há coisas soltas no final)');
    }

    return pilha[0];
}

// Monta todas as 2^n combinações de Verdadeiro / Falso dependendo de quantas letras (P, Q...) há
function gerarCombinacoesDasVariaveis(variavelArray) {
    const qtdVariaveis = variavelArray.length;
    const qtdLinhas = Math.pow(2, qtdVariaveis);
    const combinacoes = [];

    for (let i = 0; i < qtdLinhas; i++) {
        const valoresFila = {};
        for (let j = 0; j < qtdVariaveis; j++) {
            // Conta de base divisora para a montagem em padrão de metades de V e metades de F
            valoresFila[variavelArray[j]] = !((i >> (qtdVariaveis - 1 - j)) & 1);
        }
        combinacoes.push(valoresFila);
    }
    return combinacoes;
}

// A função Principal que é ativada no click de 'Gerar Tabela-Verdade' (=)
function gerarTabelaVerdade() {
    const textoDigitado = visor.value.trim();
    if (!textoDigitado) {
        mostrarErro('Não há nada escrito.');
        return;
    }

    try {
        const tokensSeparados = tokenizarEpressao(textoDigitado);
        if (tokensSeparados.length === 0) return;

        const ordemPolonesa = organizarNotacaoPolonesaInversa(tokensSeparados);

        // Extrai letras (P, Q, etc) tirando repetidas e colocando em ordem afabética
        const listaLetrasDiferentes = Array.from(new Set(tokensSeparados.filter(t => t.tipo === 'VARIAVEL').map(t => t.valor))).sort();

        // Se for um cálculo direto (ex: ~V, V ∧ F), não precisa tabela. Avalia e mostra no visor.
        if (listaLetrasDiferentes.length === 0) {
            const resultadoDireto = calcularResultado(ordemPolonesa, {});
            visor.value = resultadoDireto ? 'Verdadeiro' : 'Falso';
            fecharResultados();
            return;
        }

        const linhasDoCalculo = gerarCombinacoesDasVariaveis(listaLetrasDiferentes);

        let tudoDeuVerdadeiro = true;
        let tudoDeuFalso = true;

        // Limpa a tabela para refazer o HTML
        corpoTabelaVerdade.innerHTML = '';

        // Cria o Cabeçalho da Tabela
        const thead = document.createElement('thead');
        const cabecalhoFila = document.createElement('tr');

        listaLetrasDiferentes.forEach(letra => {
            const th = document.createElement('th');
            th.textContent = letra;
            cabecalhoFila.appendChild(th);
        });

        const questaoTh = document.createElement('th');
        questaoTh.textContent = textoDigitado;
        cabecalhoFila.appendChild(questaoTh);
        thead.appendChild(cabecalhoFila);
        corpoTabelaVerdade.appendChild(thead);

        // Cria o Corpo da Tabela
        const tbody = document.createElement('tbody');

        linhasDoCalculo.forEach(conjuntoValoresDaLinha => {
            const resultadoFinalDaLinha = calcularResultado(ordemPolonesa, conjuntoValoresDaLinha);
            if (resultadoFinalDaLinha) tudoDeuFalso = false;
            else tudoDeuVerdadeiro = false;

            const tr = document.createElement('tr');

            listaLetrasDiferentes.forEach(letra => {
                const td = document.createElement('td');
                td.textContent = conjuntoValoresDaLinha[letra] ? 'V' : 'F';
                td.className = conjuntoValoresDaLinha[letra] ? 'val-t' : 'val-f';
                tr.appendChild(td);
            });

            const celulaFinal = document.createElement('td');
            celulaFinal.textContent = resultadoFinalDaLinha ? 'V' : 'F';
            celulaFinal.className = resultadoFinalDaLinha ? 'val-t' : 'val-f';
            tr.appendChild(celulaFinal);

            tbody.appendChild(tr);
        });

        corpoTabelaVerdade.appendChild(tbody);

        // Avalia o tipo da proposição analisando todos os resultados finais da ultima coluna
        resumoResultados.className = 'results-summary';
        if (tudoDeuVerdadeiro) {
            resumoResultados.textContent = 'A expressão é uma TAUTOLOGIA (Sempre Verdadeira em todas circustâncias).';
            resumoResultados.classList.add('summary-tautologia');
        } else if (tudoDeuFalso) {
            resumoResultados.textContent = 'A expressão é uma CONTRADIÇÃO (Sempre Falsa em todas circustâncias).';
            resumoResultados.classList.add('summary-contradicao');
        } else {
            resumoResultados.textContent = 'A expressão é uma CONTINGÊNCIA (Depende dos valores das variáveis).';
            resumoResultados.classList.add('summary-contingencia');
        }

        secaoResultados.style.display = 'flex';
        // Rolagem natural da página até a seção de resultado
        secaoResultados.scrollIntoView({ behavior: 'smooth' });

    } catch (erro) {
        mostrarErro(erro.message);
    }
}

// Suporte para atalhos de teclado
document.addEventListener('keydown', (e) => {
    // Evita conflitos com inputs (a tecla pressionada vai sem minúscula sempre ser maiúscula)
    const teclaOnda = e.key.toUpperCase();

    if (['P', 'Q', 'R', 'S'].includes(teclaOnda)) inserirCaracter(teclaOnda);
    else if (teclaOnda === '&') inserirCaracter('∧');
    else if (teclaOnda === '|') inserirCaracter('∨');
    else if (teclaOnda === '!') inserirCaracter('~');
    else if (teclaOnda === '(' || teclaOnda === ')') inserirCaracter(e.key);
    else if (e.key === 'Backspace') apagarUltimo();
    else if (e.key === 'Enter') gerarTabelaVerdade();
    else if (e.key === 'Escape') limparVisor();
});