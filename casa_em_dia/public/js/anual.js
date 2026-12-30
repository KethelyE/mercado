let graficoAnual = null;
const inputAno = document.getElementById('filtro-ano');
inputAno.value = hoje.slice(0, 4);
inputAno.addEventListener('change', carregarBalancoAnual);

async function carregarBalancoAnual() {
  const ano = inputAno.value || hoje.slice(0, 4);
  const res = await fetch(`/api/balanco-anual?ano=${ano}`).then((r) => r.json());

  document.getElementById('anual-orcamento').textContent = fmt(res.totais.orcamento);
  document.getElementById('anual-contas').textContent = fmt(res.totais.contas);
  document.getElementById('anual-alimentacao').textContent = fmt(res.totais.alimentacao);
  document.getElementById('anual-filhas').textContent = fmt(res.totais.filhas);

  const elSaldo = document.getElementById('anual-saldo');
  elSaldo.textContent = fmt(res.totais.saldo);
  elSaldo.className = `text-xl font-bold mt-1 ${res.totais.saldo >= 0 ? 'text-emerald-700' : 'text-red-600'}`;

  document.getElementById('lista-anual').innerHTML = res.meses.map((m) => `
    <tr class="hover:bg-slate-50">
      <td class="p-4 font-medium">${m.nome}</td>
      <td class="p-4 text-teal-900">${fmt(m.orcamento)}</td>
      <td class="p-4 text-slate-600">${fmt(m.contas)}</td>
      <td class="p-4 text-slate-600">${fmt(m.alimentacao)}</td>
      <td class="p-4 text-pink-700">${fmt(m.filhas)}</td>
      <td class="p-4 font-semibold">${fmt(m.totalGasto)}</td>
      <td class="p-4 font-bold ${m.saldo >= 0 ? 'text-emerald-600' : 'text-red-600'}">${fmt(m.saldo)}</td>
    </tr>
  `).join('');

  const ctx = document.getElementById('graficoAnual').getContext('2d');
  if (graficoAnual) graficoAnual.destroy();
  graficoAnual = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: res.meses.map((m) => m.nome.slice(0, 3)),
      datasets: [
        { label: 'Orçamento', data: res.meses.map((m) => m.orcamento), backgroundColor: '#0f766e' },
        { label: 'Total Gasto', data: res.meses.map((m) => m.totalGasto), backgroundColor: '#10b981' },
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
  });
}

iniciarMenu();
carregarBalancoAnual();