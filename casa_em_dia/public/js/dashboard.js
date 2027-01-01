let grafico = null;
let orcamentoSalvo = { valor: 0, data_entrada: '' };

function mostrarStatusOrcamento(texto, erro = false) {
  const el = document.getElementById('status-orcamento');
  el.textContent = texto;
  el.className = `text-xs font-medium ${erro ? 'text-red-600' : 'text-emerald-600'}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3000);
}

async function carregarDashboard() {
  const mes = getMesAtual();
  const [orcRes, contasRes, semRes, filhasRes] = await Promise.all([
    fetch(`/api/orcamento?mes=${mes}`).then((r) => r.json()),
    fetch(`/api/contas?mes=${mes}`).then((r) => r.json()),
    fetch(`/api/semanais?mes=${mes}`).then((r) => r.json()),
    fetch(`/api/filhas?mes=${mes}`).then((r) => r.json()),
  ]);

  const orc = orcRes.valor || 0;
  orcamentoSalvo = {
    valor: orc,
    data_entrada: orcRes.data_entrada || `${mes}-01`,
  };

  const totalContas = contasRes.reduce((s, c) => s + Number(c.valor), 0);
  const pendentes = contasRes.filter((c) => c.status !== 'Pago').length;
  const totalAlimentacao = semRes.totalMes || 0;
  const totalFilhas = filhasRes.totalMes || 0;
  const saldoReal = orc - totalContas - totalAlimentacao - totalFilhas;

  document.getElementById('label-entrada-dash').textContent = `Entrada do orçamento: ${fmtData(orcRes.data_entrada)}`;
  document.getElementById('card-orcamento').textContent = fmt(orc);
  document.getElementById('card-saldo').textContent = `Saldo livre: ${fmt(saldoReal)}`;
  document.getElementById('card-saldo').className = `text-xs font-medium mt-1 ${saldoReal >= 0 ? 'text-emerald-600' : 'text-red-600'}`;
  document.getElementById('card-semanais-mes').textContent = fmt(totalAlimentacao);
  document.getElementById('card-media-semana').textContent = `Média/semana: ${fmt(totalAlimentacao / 4)}`;
  document.getElementById('card-contas').textContent = fmt(totalContas);
  document.getElementById('card-contas-status').textContent = `${pendentes} pendente(s)`;
  document.getElementById('card-filhas').textContent = fmt(totalFilhas);
  document.getElementById('card-filhas-qtd').textContent = `${filhasRes.itens.length} registro(s)`;

  document.getElementById('dash-cat-cereais').textContent = fmt(semRes.porCategoria['Cereais']);
  document.getElementById('dash-cat-proteina').textContent = fmt(semRes.porCategoria['Proteína Animal']);
  document.getElementById('dash-cat-feira').textContent = fmt(semRes.porCategoria['Feira']);
  document.getElementById('dash-cat-pao').textContent = fmt(semRes.porCategoria['Pão']);
  document.getElementById('dash-cat-agua').textContent = fmt(semRes.porCategoria['Água']);
  document.getElementById('dash-cat-industrializados').textContent = fmt(semRes.porCategoria['Industrializados']);

  document.getElementById('input-orcamento').value = orc;
  document.getElementById('input-orcamento-data').value = orcamentoSalvo.data_entrada;
  document.getElementById('regra-50').textContent = fmt(orc * 0.5);
  document.getElementById('regra-30').textContent = fmt(orc * 0.3);
  document.getElementById('regra-20').textContent = fmt(orc * 0.2);

  const ctx = document.getElementById('graficoOrcamento').getContext('2d');
  if (grafico) grafico.destroy();
  grafico = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Contas', 'Alimentação', 'Filhas', 'Saldo Livre'],
      datasets: [{
        data: [totalContas, totalAlimentacao, totalFilhas, Math.max(0, saldoReal)],
        backgroundColor: ['#0f766e', '#10b981', '#db2777', '#e2e8f0'],
      }],
    },
    options: { plugins: { legend: { position: 'bottom' } } },
  });
}

async function salvarOrcamento() {
  const valor = Number(document.getElementById('input-orcamento').value);
  const data_entrada = document.getElementById('input-orcamento-data').value;

  if (isNaN(valor) || valor < 0) {
    mostrarStatusOrcamento('Informe um valor válido (maior ou igual a zero).', true);
    return;
  }

  const res = await fetch('/api/orcamento', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mes: getMesAtual(), valor, data_entrada }),
  });

  if (!res.ok) {
    mostrarStatusOrcamento('Erro ao atualizar o orçamento.', true);
    return;
  }

  mostrarStatusOrcamento('Orçamento atualizado com sucesso!');
  carregarDashboard();
}

function restaurarOrcamento() {
  document.getElementById('input-orcamento').value = orcamentoSalvo.valor;
  document.getElementById('input-orcamento-data').value = orcamentoSalvo.data_entrada;
  mostrarStatusOrcamento('Valores restaurados para o último salvo.');
}

async function zerarOrcamento() {
  if (!confirm(`Tem certeza que deseja zerar o orçamento de ${getMesAtual()}?`)) return;

  await fetch(`/api/orcamento?mes=${getMesAtual()}`, { method: 'DELETE' });
  mostrarStatusOrcamento('Orçamento do mês zerado.');
  carregarDashboard();
}

iniciarMenu(carregarDashboard);
carregarDashboard();