# Casa em Dia

Aplicação web completa para controle financeiro doméstico mensal e semanal, com tela de login, histórico automático de compras de mercado, comparação automática de preços, gestão de contas da casa, gastos das filhas e balanço anual.

---

## Funcionalidades

- **Tela de Login e Proteção de Rotas:**
  - Acesso protegido por usuário e senha (`login.html` + `POST /api/login`).
  - Redirecionamento automático para o login ao tentar abrir qualquer página sem estar autenticado.
  - Botão **Sair** adicionado automaticamente no menu lateral de todas as páginas.
- **Dashboard (Resumo Geral):**
  - Orçamento mensal com regra 50 / 30 / 20 (Essenciais, Lazer e Reserva).
  - Controles para **Salvar / Corrigir**, **Restaurar** (desfaz alterações não salvas) e **Zerar Mês**.
  - Resumo por categoria de alimentação (**Cereais**, **Proteína Animal**, **Feira**, **Pão**, **Água** e **Industrializados**) e gráfico de distribuição dos gastos.
- **Mercado (Comparação Automática de Preços):**
  - Ao cadastrar uma compra, basta informar o nome do produto e o preço pago.
  - O sistema busca automaticamente o último valor registrado para o mesmo produto e calcula o preço anterior e a variação percentual (%).
- **Gastos da Semana (Histórico Automático):**
  - Não exige preenchimento manual: é gerado automaticamente a partir das compras registradas no Mercado, agrupando os valores por semana (1 a 5) e por categoria.
- **Contas da Casa:**
  - Controle de contas fixas e variáveis com data de entrada, vencimento e status (`Pago` / `Pendente`).
- **Gastos das Filhas:**
  - Acompanhamento separado por filha e por categoria: **Shampoo**, **Creme de pentear**, **Absorvente**, **Faculdade** e **Escola**.
- **Balanço Anual:**
  - Comparativo mês a mês de orçamento, contas, alimentação, gastos das filhas, total gasto e saldo final do ano, com gráfico em barras.
- **Layout Responsivo e Expansivo:**
  - Interface adaptada para monitores grandes, notebooks e celulares, ocupando toda a largura da tela.

---

## Tecnologias Utilizadas

- **Front-end:** HTML5, CSS3, Tailwind CSS (via CDN), Chart.js e JavaScript (Vanilla).
- **Back-end:** Node.js, Express e CORS.
- **Banco de Dados:** SQLite (`sqlite3`).

---

## Estrutura de Pastas

```text
casa_em_dia/
├── .gitignore
├── package.json
├── server.js
└── public/
    ├── login.html          # Tela de login
    ├── index.html          # Dashboard (Resumo)
    ├── semanais.html       # Histórico automático da semana
    ├── contas.html         # Contas da casa
    ├── filhas.html         # Gastos das filhas
    ├── mercado.html        # Mercado (comparação de preços)
    ├── anual.html          # Balanço anual
    ├── adicionar.html      # Formulários (Mercado, Contas e Filhas)
    ├── css/
    │   └── style.css       # Estilos globais
    └── js/
        ├── app.js          # Funções compartilhadas (login, mês, moeda, menu)
        ├── dashboard.js    # Lógica do index.html
        ├── semanais.js     # Lógica do semanais.html
        ├── contas.js       # Lógica do contas.html
        ├── filhas.js       # Lógica do filhas.html
        ├── mercado.js      # Lógica do mercado.html
        ├── anual.js        # Lógica do anual.html
        └── adicionar.js    # Lógica do adicionar.html
```

---

## Como Rodar Localmente

### Pré-requisitos
- [Node.js (versão LTS)](https://nodejs.org/) instalado.

### Passo a passo

1. Clone o repositório:
   ```bash
   git clone [https://github.com/SEU-USUARIO/casa-em-dia.git](https://github.com/SEU-USUARIO/casa-em-dia.git)
   ```

2. Entre na pasta do projeto (`casa_em_dia`):
   ```bash
   cd casa_em_dia
   ```

3. Instale as dependências:
   ```bash
   npm install
   ```

4. Inicie o servidor:
   ```bash
   npm start
   ```

5. Acesse no navegador:
   ```text
   http://localhost:3000
   ```

> O banco de dados `casa_em_dia.db` é criado automaticamente na primeira execução do servidor.

---

## Configuração de Login

As credenciais de acesso são lidas das variáveis de ambiente `APP_USER` e `APP_PASS` (ou dos valores padrão definidos no final do arquivo `server.js`).

Para hospedagem (Render, Railway, etc.), recomenda-se definir `APP_USER` e `APP_PASS` diretamente nas variáveis de ambiente da plataforma.

---

## Rotas da API

| Recurso | Método | Rota | Descrição |
| :--- | :--- | :--- | :--- |
| Login | `POST` | `/api/login` | Valida usuário e senha |
| Orçamento | `GET` / `PUT` / `DELETE` | `/api/orcamento` | Consulta, salva/corrige ou zera o orçamento do mês |
| Contas | `GET` / `POST` / `DELETE` | `/api/contas` | Lista, cria ou remove contas da casa |
| Status da Conta | `PATCH` | `/api/contas/:id/status` | Alterna entre `Pago` e `Pendente` |
| Mercado | `GET` / `POST` / `DELETE` | `/api/mercado` | Lista, registra (com comparação automática) ou exclui itens |
| Atualizar Preço | `PUT` | `/api/mercado/:id/preco` | Atualiza o preço de um produto existente |
| Semanais | `GET` | `/api/semanais` | Retorna o histórico semanal automático do mercado |
| Filhas | `GET` / `POST` / `DELETE` | `/api/filhas` | Lista, adiciona ou exclui gastos das filhas (ou limpa todos) |
| Balanço Anual | `GET` | `/api/balanco-anual` | Retorna totais e resumo mensal do ano |

---

## Licença

Projeto desenvolvido para uso pessoal e estudo.
