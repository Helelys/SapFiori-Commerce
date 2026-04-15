# UI5 Fiori E-commerce (Demo)

Aplicação web desenvolvida com **OpenUI5 (estilo SAP Fiori)** para simular um e-commerce simples com gestão de catálogo, carrinho e checkout.

## Visão Geral

Este projeto foi construído com foco em uma experiência de catálogo de produtos moderna e incremental, incluindo:

- Busca de produtos por nome
- Seleção por radio button com clique em toda a linha
- CRUD de produtos (adicionar, editar e remover)
- Paginação incremental (5 em 5)
- Carrinho de compras com controlo de quantidades
- Checkout com validação de dados de cartão
- Persistência de catálogo no `localStorage`

## Stack e Tecnologias

- **OpenUI5** (`sap.m`)
- **SAP Horizon Theme**
- **JSONModel** para estado da aplicação
- **XML View + Controller JavaScript**
- **i18n** para textos da interface
- **LocalStorage** para persistência local de dados

## Estrutura do Projeto

```text
webapp/
  Component.js
  index.html
  manifest.json
  controller/
    App.controller.js
  view/
    App.view.xml
  model/
    products.json
  i18n/
    i18n.properties
  css/
    style.css
```

## Funcionalidades

### 1) Catálogo de Produtos

- Catálogo inicial de 20 produtos carregado via `model/products.json`.
- Exibição em lista com nome e preço formatado em BRL.
- Seleção única de item com `RadioButton`.

### 2) Pesquisa de Produtos

- Campo de pesquisa com filtro por nome (case-insensitive).
- Filtro aplicado em tempo real (`liveChange`) e no submit (`search`).
- Responsividade:
  - **Desktop**: ~30% da largura
  - **Mobile**: 100% da largura

### 3) Seleção por Linha Completa

- O utilizador pode clicar em qualquer área da linha do item para selecionar o produto.
- O `RadioButton` é sincronizado com a seleção no modelo.
- O `RadioButton` foi posicionado à direita, conforme requisito visual.

### 4) CRUD de Produtos

- **Adicionar produto**: modal com nome e preço.
- **Editar produto**: modal com valores atuais.
- **Remover produto**: confirmação antes de excluir.
- Validação de campos obrigatórios e preço válido.

### 5) Paginação Incremental (5 em 5)

- Exibição inicial limitada a 5 produtos.
- Botão **Ver mais**: mostra +5 itens por clique.
- Botão **Ver menos**: reduz -5 itens por clique.
- Limite mínimo de exibição: **5 itens**.

### 6) Carrinho de Compras

- Ícone de carrinho no topo direito da página, com contador total de itens.
- Botão **Adicionar ao carrinho** separado da área de CRUD.
- Ao adicionar:
  - Se item já existe, incrementa quantidade.
  - Se não existe, cria novo item com quantidade 1.

### 7) Modal do Carrinho

- Lista os itens adicionados com nome, preço e quantidade.
- Botão de remoção unitária por item (remove 1 unidade por clique).
- Botão para remover todos os itens do carrinho.
- Estado vazio tratado com mensagem apropriada.

### 8) Checkout

- Botão **Checkout / Comprar tudo** no modal do carrinho.
- Abre modal com formulário “Insira seus dados de cartão”.
- Regras de validação:
  - Número do cartão: **10 números**
  - CVV: **3 números**
  - Nome do titular: **mais de 10 letras**
  - CPF: **10 números**
- Resultado:
  - Sucesso: **“Compra aprovada!”**
  - Erro: mensagem de preenchimento inválido
- Em sucesso, carrinho é limpo automaticamente.

### 9) Persistência com LocalStorage

- Produtos adicionados, editados e removidos são persistidos no navegador.
- Ao recarregar a página, o catálogo mantém o estado mais recente.
- O catálogo padrão é gravado na primeira execução.

## Execução Local

Na raiz do projeto:

```bash
npm start
```

Depois, aceda a:

`http://localhost:8080`

## Boas Práticas Aplicadas

- Organização clara entre `view`, `controller`, `model`, `i18n` e `css`
- Reutilização de funções auxiliares no controller
- Feedback de utilizador com `MessageBox` e `MessageToast`
- UX responsiva para diferentes tamanhos de ecrã

## Próximos Passos (Sugestões)

- Persistência do carrinho no `localStorage`
- Exibição do total financeiro no carrinho (subtotal/total)
- Máscara visual para campos de checkout (cartão/CPF)
- Integração com backend (CAP, OData ou REST)

