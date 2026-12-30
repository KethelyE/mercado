async function carregarContas() {
  const contas = await fetch(`/api/contas?mes=${getMesAtual()}`).then((r) => r.json());

  document.getElementById('lista-contas').innerHTML = contas.length
    ? contas.map((c) => `
      <tr class="hover:bg-slate-50">
        <td class="p-4 font-medium">${c.nome} <span class="block text-xs text-slate-400">${c.categoria}</span></td>
        <td class="p-4 text-slate-500">${fmtData(c.data_entrada)}</td>
        <td class="p-4">${fmtData(c.vencimento)}</td>
        <td class="p-4 font-semibold">${fmt(c.valor)}</td>
        <td class="p-4">
          <span class="px-2 py-1 rounded-full text-xs font-medium ${c.status === 'Pago' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${c.status}</span>
        </td>
        <td class="p-4 space-x-2">
          <button onclick="alternarStatus(${c.id}, '${c.status === 'Pago' ? 'Pendente' : 'Pago'}')" class="text-xs text-teal-700 hover:underline">${c.status === 'Pago' ? 'Reabrir' : 'Marcar Pago'}</button>
          <button onclick="deletarItem('contas', ${c.id}, carregarContas)" class="text-xs text-red-600 hover:underline">Excluir</button>
        </td>
      </tr>
    `).join('')
    : `<tr><td colspan="6" class="p-6 text-center text-slate-400">Nenhuma conta lançada para este mês.</td></tr>`;
}

async function alternarStatus(id, status) {
  await fetch(`/api/contas/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  carregarContas();
}

iniciarMenu(carregarContas);
carregarContas();