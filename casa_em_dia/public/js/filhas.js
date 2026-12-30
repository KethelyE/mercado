async function carregarFilhas() {
  const res = await fetch(`/api/filhas?mes=${getMesAtual()}`).then((r) => r.json());

  document.getElementById('filhas-total-mes').textContent = fmt(res.totalMes);
  document.getElementById('cat-shampoo').textContent = fmt(res.porCategoria['Shampoo']);
  document.getElementById('cat-creme').textContent = fmt(res.porCategoria['Creme de pentear']);
  document.getElementById('cat-absorvente').textContent = fmt(res.porCategoria['Absorvente']);
  document.getElementById('cat-faculdade').textContent = fmt(res.porCategoria['Faculdade']);
  document.getElementById('cat-escola').textContent = fmt(res.porCategoria['Escola']);

  document.getElementById('lista-filhas').innerHTML = res.itens.length
    ? res.itens.map((item) => `
      <tr class="hover:bg-slate-50">
        <td class="p-4 font-medium">${item.filha}</td>
        <td class="p-4"><span class="bg-pink-50 text-pink-700 px-2 py-1 rounded text-xs font-medium">${item.categoria}</span></td>
        <td class="p-4 text-slate-600">${item.descricao}</td>
        <td class="p-4 text-slate-500">${fmtData(item.data_entrada)}</td>
        <td class="p-4 font-semibold">${fmt(item.valor)}</td>
        <td class="p-4">
          <button onclick="deletarItem('filhas', ${item.id}, carregarFilhas)" class="text-xs text-red-600 hover:underline">Excluir</button>
        </td>
      </tr>
    `).join('')
    : `<tr><td colspan="6" class="p-6 text-center text-slate-400">Nenhum gasto das filhas registrado neste mês.</td></tr>`;
}

iniciarMenu(carregarFilhas);
carregarFilhas();