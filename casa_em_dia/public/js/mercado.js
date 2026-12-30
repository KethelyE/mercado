async function carregarMercado() {
  const itens = await fetch(`/api/mercado?mes=${getMesAtual()}`).then((r) => r.json());

  document.getElementById('lista-mercado').innerHTML = itens.length
    ? itens.map((m) => {
      const v = Number(m.variacao_percentual);
      const cor = v > 0 ? 'text-red-600' : (v < 0 ? 'text-emerald-600' : 'text-slate-500');
      return `
        <tr class="hover:bg-slate-50">
          <td class="p-4 font-medium">${m.nome} <span class="block text-xs text-slate-400">${m.categoria}</span></td>
          <td class="p-4 text-slate-500">${fmtData(m.data_entrada)}</td>
          <td class="p-4 text-slate-500">${fmt(m.preco_anterior)}</td>
          <td class="p-4 font-semibold">${fmt(m.preco_atual)}</td>
          <td class="p-4 font-bold ${cor}">${v > 0 ? '+' : ''}${v}%</td>
          <td class="p-4 space-x-2">
            <button onclick="atualizarPreco(${m.id}, ${m.preco_atual})" class="text-xs text-teal-700 hover:underline">Atualizar</button>
            <button onclick="deletarItem('mercado', ${m.id}, carregarMercado)" class="text-xs text-red-600 hover:underline">Excluir</button>
          </td>
        </tr>
      `;
    }).join('')
    : `<tr><td colspan="6" class="p-6 text-center text-slate-400">Nenhum produto registrado neste mês.</td></tr>`;
}

async function atualizarPreco(id, precoAtual) {
  const novo = prompt('Digite o novo preço (R$):', precoAtual);
  if (novo !== null && !isNaN(parseFloat(novo))) {
    await fetch(`/api/mercado/${id}/preco`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ novo_preco: parseFloat(novo), data_entrada: hoje }),
    });
    carregarMercado();
  }
}

iniciarMenu(carregarMercado);
carregarMercado();