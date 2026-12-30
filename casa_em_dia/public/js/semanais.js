async function carregarSemanais() {
  const res = await fetch(`/api/semanais?mes=${getMesAtual()}`).then((r) => r.json());

  for (let i = 1; i <= 5; i++) {
    document.getElementById(`total-sem-${i}`).textContent = fmt(res.porSemana[i] || 0);
  }

  document.getElementById('lista-semanais').innerHTML = res.itens.length
    ? res.itens.map((item) => `
      <tr class="hover:bg-slate-50">
        <td class="p-4 font-medium">${item.categoria}</td>
        <td class="p-4 text-slate-600">${item.descricao}</td>
        <td class="p-4"><span class="bg-slate-100 px-2 py-1 rounded text-xs font-medium">Semana ${item.semana}</span></td>
        <td class="p-4 text-slate-500">${fmtData(item.data_entrada)}</td>
        <td class="p-4 font-semibold">${fmt(item.valor)}</td>
        <td class="p-4">
          <button onclick="deletarItem('mercado', ${item.id}, carregarSemanais)" class="text-xs text-red-600 hover:underline">Excluir</button>
        </td>
      </tr>
    `).join('')
    : `<tr><td colspan="6" class="p-6 text-center text-slate-400">Nenhuma compra registrada no mercado neste mês.</td></tr>`;
}

iniciarMenu(carregarSemanais);
carregarSemanais();