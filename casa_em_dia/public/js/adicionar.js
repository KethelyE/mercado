document.getElementById('sem-data-entrada').value = hoje;
document.getElementById('conta-data-entrada').value = hoje;
document.getElementById('filha-data-entrada').value = hoje;
document.getElementById('mercado-data-entrada').value = hoje;

document.getElementById('form-semanal').addEventListener('submit', async (e) => {
  e.preventDefault();
  await fetch('/api/semanais', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      categoria: document.getElementById('sem-categoria').value,
      descricao: document.getElementById('sem-descricao').value,
      valor: document.getElementById('sem-valor').value,
      data_entrada: document.getElementById('sem-data-entrada').value,
    }),
  });
  window.location.href = 'semanais.html';
});

document.getElementById('form-conta').addEventListener('submit', async (e) => {
  e.preventDefault();
  await fetch('/api/contas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nome: document.getElementById('conta-nome').value,
      categoria: document.getElementById('conta-categoria').value,
      valor: document.getElementById('conta-valor').value,
      data_entrada: document.getElementById('conta-data-entrada').value,
      vencimento: document.getElementById('conta-vencimento').value,
    }),
  });
  window.location.href = 'contas.html';
});

document.getElementById('form-filhas').addEventListener('submit', async (e) => {
  e.preventDefault();
  await fetch('/api/filhas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filha: document.getElementById('filha-nome').value,
      categoria: document.getElementById('filha-categoria').value,
      descricao: document.getElementById('filha-descricao').value,
      valor: document.getElementById('filha-valor').value,
      data_entrada: document.getElementById('filha-data-entrada').value,
    }),
  });
  window.location.href = 'filhas.html';
});

document.getElementById('form-mercado').addEventListener('submit', async (e) => {
  e.preventDefault();
  await fetch('/api/mercado', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nome: document.getElementById('mercado-nome').value,
      categoria: document.getElementById('mercado-categoria').value,
      preco_anterior: document.getElementById('mercado-anterior').value,
      preco_atual: document.getElementById('mercado-atual').value,
      data_entrada: document.getElementById('mercado-data-entrada').value,
    }),
  });
  window.location.href = 'mercado.html';
});

iniciarMenu();