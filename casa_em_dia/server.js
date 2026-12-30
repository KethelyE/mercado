const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new sqlite3.Database('./casa_em_dia.db', (err) => {
  if (err) console.error('Erro ao conectar no SQLite:', err.message);
  else console.log('Conectado ao banco SQLite (casa_em_dia.db)');
});

const mesAtualPadrao = new Date().toISOString().slice(0, 7);
const dataHojePadrao = new Date().toISOString().slice(0, 10);

function calcularSemanaDoMes(dataStr) {
  const dia = parseInt((dataStr || dataHojePadrao).slice(8, 10), 10);
  if (dia <= 7) return 1;
  if (dia <= 14) return 2;
  if (dia <= 21) return 3;
  if (dia <= 28) return 4;
  return 5;
}

const calcularVariacao = (rows) => rows.map((item) => ({
  ...item,
  variacao_percentual: item.preco_anterior > 0
    ? (((item.preco_atual - item.preco_anterior) / item.preco_anterior) * 100).toFixed(1)
    : 0,
}));

db.serialize(() => {
  // 1. Orçamento mensal
  db.run(`CREATE TABLE IF NOT EXISTS orcamentos (
    mes TEXT PRIMARY KEY,
    valor REAL NOT NULL DEFAULT 6000,
    data_entrada TEXT NOT NULL
  )`);
  db.run(`INSERT OR IGNORE INTO orcamentos (mes, valor, data_entrada) VALUES (?, ?, ?)`, [
    mesAtualPadrao, 6000, `${mesAtualPadrao}-01`,
  ]);

  // 2. Contas da casa
  db.run(`CREATE TABLE IF NOT EXISTS contas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    valor REAL NOT NULL,
    vencimento TEXT NOT NULL,
    data_entrada TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pendente'
  )`);

  // 3. Gastos das Filhas
  db.run(`CREATE TABLE IF NOT EXISTS gastos_filhas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filha TEXT NOT NULL,
    categoria TEXT NOT NULL,
    descricao TEXT NOT NULL,
    valor REAL NOT NULL,
    data_entrada TEXT NOT NULL
  )`);

  // 4. Mercado (fonte única para comparação de preços E histórico semanal)
  db.run(`CREATE TABLE IF NOT EXISTS mercado (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    preco_anterior REAL NOT NULL DEFAULT 0,
    preco_atual REAL NOT NULL,
    data_entrada TEXT NOT NULL,
    unidade TEXT NOT NULL DEFAULT 'un'
  )`);

  // Dados iniciais (apenas se as tabelas estiverem vazias)
  db.get('SELECT COUNT(*) as total FROM contas', (err, row) => {
    if (row && row.total === 0) {
      const stmt = db.prepare('INSERT INTO contas (nome, categoria, valor, vencimento, data_entrada, status) VALUES (?, ?, ?, ?, ?, ?)');
      stmt.run('Aluguel', 'Moradia', 1800.00, `${mesAtualPadrao}-10`, `${mesAtualPadrao}-01`, 'Pago');
      stmt.run('Energia Elétrica', 'Utilidades', 245.50, `${mesAtualPadrao}-15`, `${mesAtualPadrao}-02`, 'Pendente');
      stmt.run('Água e Saneamento', 'Utilidades', 98.00, `${mesAtualPadrao}-20`, `${mesAtualPadrao}-03`, 'Pendente');
      stmt.run('Internet Fibra', 'Serviços', 119.90, `${mesAtualPadrao}-05`, `${mesAtualPadrao}-01`, 'Pago');
      stmt.finalize();
    }
  });

  db.get('SELECT COUNT(*) as total FROM gastos_filhas', (err, row) => {
    if (row && row.total === 0) {
      const stmt = db.prepare('INSERT INTO gastos_filhas (filha, categoria, descricao, valor, data_entrada) VALUES (?, ?, ?, ?, ?)');
      stmt.run('Filha 1', 'Faculdade', 'Mensalidade', 650.00, `${mesAtualPadrao}-05`);
      stmt.run('Filha 1', 'Shampoo', 'Shampoo e condicionador', 38.90, `${mesAtualPadrao}-08`);
      stmt.run('Filha 1', 'Absorvente', 'Pacote econômico', 24.50, `${mesAtualPadrao}-10`);
      stmt.run('Filha 2', 'Escola', 'Mensalidade escolar', 480.00, `${mesAtualPadrao}-05`);
      stmt.run('Filha 2', 'Creme de pentear', 'Creme para cachos 1kg', 32.00, `${mesAtualPadrao}-12`);
      stmt.finalize();
    }
  });

  db.get('SELECT COUNT(*) as total FROM mercado', (err, row) => {
    if (row && row.total === 0) {
      const stmt = db.prepare('INSERT INTO mercado (nome, categoria, preco_anterior, preco_atual, data_entrada, unidade) VALUES (?, ?, ?, ?, ?, ?)');
      stmt.run('Arroz 5kg', 'Cereais', 26.50, 31.90, `${mesAtualPadrao}-03`, 'pct');
      stmt.run('Feijão Carioca 1kg', 'Cereais', 7.20, 8.50, `${mesAtualPadrao}-03`, 'pct');
      stmt.run('Peito de Frango 1kg', 'Proteína Animal', 18.90, 22.50, `${mesAtualPadrao}-04`, 'kg');
      stmt.run('Pão de Forma', 'Pão', 7.50, 8.90, `${mesAtualPadrao}-06`, 'pct');
      stmt.run('Galão de água 20L', 'Água', 16.00, 18.00, `${mesAtualPadrao}-06`, 'un');
      stmt.finalize();
    }
  });
});

// ==================== ORÇAMENTO ====================
app.get('/api/orcamento', (req, res) => {
  const mes = req.query.mes || mesAtualPadrao;
  db.get('SELECT * FROM orcamentos WHERE mes = ?', [mes], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(row || { mes, valor: 0, data_entrada: `${mes}-01` });
  });
});

app.put('/api/orcamento', (req, res) => {
  const { mes, valor, data_entrada } = req.body;
  const mesAlvo = mes || mesAtualPadrao;
  const dataEnt = data_entrada || `${mesAlvo}-01`;
  db.run(
    `INSERT INTO orcamentos (mes, valor, data_entrada) VALUES (?, ?, ?)
     ON CONFLICT(mes) DO UPDATE SET valor = excluded.valor, data_entrada = excluded.data_entrada`,
    [mesAlvo, Number(valor), dataEnt],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ mes: mesAlvo, valor: Number(valor), data_entrada: dataEnt });
    }
  );
});

app.delete('/api/orcamento', (req, res) => {
  const mes = req.query.mes || mesAtualPadrao;
  db.run('DELETE FROM orcamentos WHERE mes = ?', [mes], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

// ==================== CONTAS ====================
app.get('/api/contas', (req, res) => {
  const mes = req.query.mes;
  const sql = mes
    ? `SELECT * FROM contas WHERE substr(vencimento, 1, 7) = ? ORDER BY vencimento ASC`
    : `SELECT * FROM contas ORDER BY vencimento ASC`;
  db.all(sql, mes ? [mes] : [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/contas', (req, res) => {
  const { nome, categoria, valor, vencimento, data_entrada, status } = req.body;
  db.run(
    'INSERT INTO contas (nome, categoria, valor, vencimento, data_entrada, status) VALUES (?, ?, ?, ?, ?, ?)',
    [nome, categoria || 'Geral', Number(valor), vencimento, data_entrada || dataHojePadrao, status || 'Pendente'],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.patch('/api/contas/:id/status', (req, res) => {
  db.run('UPDATE contas SET status = ? WHERE id = ?', [req.body.status, req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ updated: this.changes });
  });
});

app.delete('/api/contas/:id', (req, res) => {
  db.run('DELETE FROM contas WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

// ==================== MERCADO (COMPARAÇÃO AUTOMÁTICA) ====================
app.get('/api/mercado', (req, res) => {
  const mes = req.query.mes;
  const sql = mes
    ? `SELECT * FROM mercado WHERE substr(data_entrada, 1, 7) = ? ORDER BY data_entrada DESC, id DESC`
    : `SELECT * FROM mercado ORDER BY data_entrada DESC, id DESC`;
  db.all(sql, mes ? [mes] : [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(calcularVariacao(rows));
  });
});

app.post('/api/mercado', (req, res) => {
  const { nome, categoria, preco_atual, data_entrada, unidade } = req.body;
  const nomeLimpo = (nome || '').trim();
  const data = data_entrada || dataHojePadrao;
  const precoNovo = Number(preco_atual);

  // Busca automaticamente o último preço registrado para esse mesmo produto
  db.get(
    `SELECT preco_atual FROM mercado WHERE lower(trim(nome)) = lower(trim(?)) ORDER BY data_entrada DESC, id DESC LIMIT 1`,
    [nomeLimpo],
    (err, ultimo) => {
      if (err) return res.status(500).json({ error: err.message });

      const precoAnterior = ultimo ? Number(ultimo.preco_atual) : precoNovo;

      db.run(
        'INSERT INTO mercado (nome, categoria, preco_anterior, preco_atual, data_entrada, unidade) VALUES (?, ?, ?, ?, ?, ?)',
        [nomeLimpo, categoria || 'Cereais', precoAnterior, precoNovo, data, unidade || 'un'],
        function (err) {
          if (err) return res.status(500).json({ error: err.message });
          res.status(201).json({
            id: this.lastID,
            preco_anterior: precoAnterior,
            preco_atual: precoNovo,
            comparado_automaticamente: Boolean(ultimo),
          });
        }
      );
    }
  );
});

app.put('/api/mercado/:id/preco', (req, res) => {
  const { novo_preco, data_entrada } = req.body;
  db.get('SELECT preco_atual, data_entrada FROM mercado WHERE id = ?', [req.params.id], (err, row) => {
    if (err || !row) return res.status(404).json({ error: 'Item não encontrado.' });
    db.run(
      'UPDATE mercado SET preco_anterior = ?, preco_atual = ?, data_entrada = ? WHERE id = ?',
      [row.preco_atual, Number(novo_preco), data_entrada || row.data_entrada, req.params.id],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ updated: this.changes });
      }
    );
  });
});

app.delete('/api/mercado/:id', (req, res) => {
  db.run('DELETE FROM mercado WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

// ==================== HISTÓRICO SEMANAL (AUTOMÁTICO DO MERCADO) ====================
app.get('/api/semanais', (req, res) => {
  const mes = req.query.mes || mesAtualPadrao;
  db.all(
    `SELECT * FROM mercado WHERE substr(data_entrada, 1, 7) = ? ORDER BY data_entrada DESC, id DESC`,
    [mes],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });

      const porSemana = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      const porCategoria = {
        'Cereais': 0,
        'Proteína Animal': 0,
        'Feira': 0,
        'Pão': 0,
        'Água': 0,
      };
      let totalMes = 0;

      const itens = rows.map((row) => {
        const val = Number(row.preco_atual);
        const semana = calcularSemanaDoMes(row.data_entrada);
        totalMes += val;
        if (porSemana[semana] !== undefined) porSemana[semana] += val;
        if (porCategoria[row.categoria] !== undefined) porCategoria[row.categoria] += val;

        return {
          id: row.id,
          categoria: row.categoria,
          descricao: row.nome,
          valor: val,
          data_entrada: row.data_entrada,
          semana,
        };
      });

      res.json({ itens, porSemana, porCategoria, totalMes });
    }
  );
});

// ==================== GASTOS DAS FILHAS ====================
app.get('/api/filhas', (req, res) => {
  const mes = req.query.mes || mesAtualPadrao;
  db.all(
    `SELECT * FROM gastos_filhas WHERE substr(data_entrada, 1, 7) = ? ORDER BY data_entrada DESC, id DESC`,
    [mes],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });

      const porCategoria = {
        'Shampoo': 0,
        'Creme de pentear': 0,
        'Absorvente': 0,
        'Faculdade': 0,
        'Escola': 0,
      };
      let totalMes = 0;

      rows.forEach((item) => {
        const val = Number(item.valor);
        totalMes += val;
        if (porCategoria[item.categoria] !== undefined) porCategoria[item.categoria] += val;
      });

      res.json({ itens: rows, porCategoria, totalMes });
    }
  );
});

app.post('/api/filhas', (req, res) => {
  const { filha, categoria, descricao, valor, data_entrada } = req.body;
  db.run(
    'INSERT INTO gastos_filhas (filha, categoria, descricao, valor, data_entrada) VALUES (?, ?, ?, ?, ?)',
    [filha || 'Filha', categoria, descricao || categoria, Number(valor), data_entrada || dataHojePadrao],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.delete('/api/filhas/:id', (req, res) => {
  db.run('DELETE FROM gastos_filhas WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

// ==================== BALANÇO ANUAL ====================
app.get('/api/balanco-anual', (req, res) => {
  const ano = req.query.ano || new Date().toISOString().slice(0, 4);

  const sqlOrc = `SELECT mes, valor FROM orcamentos WHERE substr(mes, 1, 4) = ?`;
  const sqlContas = `SELECT substr(vencimento, 1, 7) as mes, SUM(valor) as total FROM contas WHERE substr(vencimento, 1, 4) = ? GROUP BY mes`;
  const sqlMercado = `SELECT substr(data_entrada, 1, 7) as mes, SUM(preco_atual) as total FROM mercado WHERE substr(data_entrada, 1, 4) = ? GROUP BY mes`;
  const sqlFilhas = `SELECT substr(data_entrada, 1, 7) as mes, SUM(valor) as total FROM gastos_filhas WHERE substr(data_entrada, 1, 4) = ? GROUP BY mes`;

  db.all(sqlOrc, [ano], (err, orcRows) => {
    if (err) return res.status(500).json({ error: err.message });
    db.all(sqlContas, [ano], (err, contaRows) => {
      if (err) return res.status(500).json({ error: err.message });
      db.all(sqlMercado, [ano], (err, mercadoRows) => {
        if (err) return res.status(500).json({ error: err.message });
        db.all(sqlFilhas, [ano], (err, filhaRows) => {
          if (err) return res.status(500).json({ error: err.message });

          const nomesMeses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
          const mapaOrc = Object.fromEntries(orcRows.map((r) => [r.mes, Number(r.valor)]));
          const mapaContas = Object.fromEntries(contaRows.map((r) => [r.mes, Number(r.total)]));
          const mapaMercado = Object.fromEntries(mercadoRows.map((r) => [r.mes, Number(r.total)]));
          const mapaFilhas = Object.fromEntries(filhaRows.map((r) => [r.mes, Number(r.total)]));

          let totalOrcamentoAno = 0;
          let totalContasAno = 0;
          let totalAlimentacaoAno = 0;
          let totalFilhasAno = 0;

          const meses = nomesMeses.map((nome, index) => {
            const chave = `${ano}-${String(index + 1).padStart(2, '0')}`;
            const orcamento = mapaOrc[chave] || 0;
            const contas = mapaContas[chave] || 0;
            const alimentacao = mapaMercado[chave] || 0;
            const filhas = mapaFilhas[chave] || 0;
            const totalGasto = contas + alimentacao + filhas;
            const saldo = orcamento - totalGasto;

            totalOrcamentoAno += orcamento;
            totalContasAno += contas;
            totalAlimentacaoAno += alimentacao;
            totalFilhasAno += filhas;

            return { mes: chave, nome: `${nome}/${ano}`, orcamento, contas, alimentacao, filhas, totalGasto, saldo };
          });

          const totalGastoAno = totalContasAno + totalAlimentacaoAno + totalFilhasAno;
          res.json({
            ano,
            totais: {
              orcamento: totalOrcamentoAno,
              contas: totalContasAno,
              alimentacao: totalAlimentacaoAno,
              filhas: totalFilhasAno,
              totalGasto: totalGastoAno,
              saldo: totalOrcamentoAno - totalGastoAno,
            },
            meses,
          });
        });
      });
    });
  });
});

app.listen(PORT, () => {
  console.log(`Servidor Casa em Dia rodando em http://localhost:${PORT}`);
});