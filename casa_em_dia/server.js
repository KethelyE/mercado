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

  // 3. Gastos Semanais (Cereais, Proteína Animal, Feira, Pão, Água)
  db.run(`CREATE TABLE IF NOT EXISTS gastos_semanais (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria TEXT NOT NULL,
    descricao TEXT NOT NULL,
    valor REAL NOT NULL,
    data_entrada TEXT NOT NULL,
    semana INTEGER NOT NULL
  )`);

  // 4. Gastos das Filhas
  db.run(`CREATE TABLE IF NOT EXISTS gastos_filhas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filha TEXT NOT NULL,
    categoria TEXT NOT NULL,
    descricao TEXT NOT NULL,
    valor REAL NOT NULL,
    data_entrada TEXT NOT NULL
  )`);

  // 5. Mercado (comparativo de preços)
  db.run(`CREATE TABLE IF NOT EXISTS mercado (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    preco_anterior REAL NOT NULL,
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

  db.get('SELECT COUNT(*) as total FROM gastos_semanais', (err, row) => {
    if (row && row.total === 0) {
      const stmt = db.prepare('INSERT INTO gastos_semanais (categoria, descricao, valor, data_entrada, semana) VALUES (?, ?, ?, ?, ?)');
      stmt.run('Cereais', 'Arroz 5kg e Feijão', 48.50, `${mesAtualPadrao}-03`, 1);
      stmt.run('Proteína Animal', 'Frango e Carne Moída', 89.90, `${mesAtualPadrao}-04`, 1);
      stmt.run('Feira', 'Frutas e Verduras da semana', 54.00, `${mesAtualPadrao}-05`, 1);
      stmt.run('Pão', 'Pão francês e de forma', 22.50, `${mesAtualPadrao}-06`, 1);
      stmt.run('Água', 'Galão de água 20L', 18.00, `${mesAtualPadrao}-06`, 1);
      stmt.run('Proteína Animal', 'Ovos e Peixe', 64.00, `${mesAtualPadrao}-12`, 2);
      stmt.run('Feira', 'Tomate, banana e alface', 41.20, `${mesAtualPadrao}-13`, 2);
      stmt.run('Pão', 'Pães da padaria', 19.80, `${mesAtualPadrao}-13`, 2);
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
      stmt.run('Arroz 5kg', 'Cereais', 26.50, 31.90, dataHojePadrao, 'pct');
      stmt.run('Feijão Carioca 1kg', 'Cereais', 7.20, 8.50, dataHojePadrao, 'pct');
      stmt.run('Peito de Frango 1kg', 'Proteína Animal', 18.90, 22.50, dataHojePadrao, 'kg');
      stmt.run('Pão de Forma', 'Pão', 7.50, 8.90, dataHojePadrao, 'pct');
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

// ==================== GASTOS SEMANAIS ====================
app.get('/api/semanais', (req, res) => {
  const mes = req.query.mes || mesAtualPadrao;
  db.all(
    `SELECT * FROM gastos_semanais WHERE substr(data_entrada, 1, 7) = ? ORDER BY data_entrada DESC, id DESC`,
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

      rows.forEach((item) => {
        const val = Number(item.valor);
        totalMes += val;
        if (porSemana[item.semana] !== undefined) porSemana[item.semana] += val;
        if (porCategoria[item.categoria] !== undefined) porCategoria[item.categoria] += val;
      });

      res.json({ itens: rows, porSemana, porCategoria, totalMes });
    }
  );
});

app.post('/api/semanais', (req, res) => {
  const { categoria, descricao, valor, data_entrada } = req.body;
  const data = data_entrada || dataHojePadrao;
  const semana = calcularSemanaDoMes(data);
  db.run(
    'INSERT INTO gastos_semanais (categoria, descricao, valor, data_entrada, semana) VALUES (?, ?, ?, ?, ?)',
    [categoria, descricao, Number(valor), data, semana],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID, semana });
    }
  );
});

app.delete('/api/semanais/:id', (req, res) => {
  db.run('DELETE FROM gastos_semanais WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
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

// ==================== MERCADO ====================
app.get('/api/mercado', (req, res) => {
  const mes = req.query.mes;
  const sql = mes
    ? `SELECT * FROM mercado WHERE substr(data_entrada, 1, 7) = ? ORDER BY data_entrada DESC, nome ASC`
    : `SELECT * FROM mercado ORDER BY data_entrada DESC, nome ASC`;
  db.all(sql, mes ? [mes] : [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(calcularVariacao(rows));
  });
});

app.post('/api/mercado', (req, res) => {
  const { nome, categoria, preco_anterior, preco_atual, data_entrada, unidade } = req.body;
  db.run(
    'INSERT INTO mercado (nome, categoria, preco_anterior, preco_atual, data_entrada, unidade) VALUES (?, ?, ?, ?, ?, ?)',
    [nome, categoria || 'Cereais', Number(preco_anterior), Number(preco_atual), data_entrada || dataHojePadrao, unidade || 'un'],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID });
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

// ==================== BALANÇO ANUAL ====================
app.get('/api/balanco-anual', (req, res) => {
  const ano = req.query.ano || new Date().toISOString().slice(0, 4);

  const sqlOrc = `SELECT mes, valor FROM orcamentos WHERE substr(mes, 1, 4) = ?`;
  const sqlContas = `SELECT substr(vencimento, 1, 7) as mes, SUM(valor) as total FROM contas WHERE substr(vencimento, 1, 4) = ? GROUP BY mes`;
  const sqlSem = `SELECT substr(data_entrada, 1, 7) as mes, SUM(valor) as total FROM gastos_semanais WHERE substr(data_entrada, 1, 4) = ? GROUP BY mes`;
  const sqlFilhas = `SELECT substr(data_entrada, 1, 7) as mes, SUM(valor) as total FROM gastos_filhas WHERE substr(data_entrada, 1, 4) = ? GROUP BY mes`;

  db.all(sqlOrc, [ano], (err, orcRows) => {
    if (err) return res.status(500).json({ error: err.message });
    db.all(sqlContas, [ano], (err, contaRows) => {
      if (err) return res.status(500).json({ error: err.message });
      db.all(sqlSem, [ano], (err, semRows) => {
        if (err) return res.status(500).json({ error: err.message });
        db.all(sqlFilhas, [ano], (err, filhaRows) => {
          if (err) return res.status(500).json({ error: err.message });

          const nomesMeses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
          const mapaOrc = Object.fromEntries(orcRows.map((r) => [r.mes, Number(r.valor)]));
          const mapaContas = Object.fromEntries(contaRows.map((r) => [r.mes, Number(r.total)]));
          const mapaSem = Object.fromEntries(semRows.map((r) => [r.mes, Number(r.total)]));
          const mapaFilhas = Object.fromEntries(filhaRows.map((r) => [r.mes, Number(r.total)]));

          let totalOrcamentoAno = 0;
          let totalContasAno = 0;
          let totalAlimentacaoAno = 0;
          let totalFilhasAno = 0;

          const meses = nomesMeses.map((nome, index) => {
            const chave = `${ano}-${String(index + 1).padStart(2, '0')}`;
            const orcamento = mapaOrc[chave] || 0;
            const contas = mapaContas[chave] || 0;
            const alimentacao = mapaSem[chave] || 0;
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