const hoje = new Date().toISOString().slice(0, 10);
const mesPadrao = hoje.slice(0, 7);

const fmt = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtData = (d) => (d ? d.split('-').reverse().join('/') : '-');

function getMesAtual() {
  return localStorage.getItem('casa_em_dia_mes') || mesPadrao;
}

function setMesAtual(mes) {
  localStorage.setItem('casa_em_dia_mes', mes);
}

function iniciarMenu(aoMudarMes) {
  const inputMes = document.getElementById('filtro-mes');
  if (inputMes) {
    inputMes.value = getMesAtual();
    inputMes.addEventListener('change', () => {
      setMesAtual(inputMes.value);
      if (typeof aoMudarMes === 'function') aoMudarMes();
    });
  }

  const paginaAtual = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach((link) => {
    if (link.getAttribute('href') === paginaAtual) {
      link.classList.add('active');
    }
  });
}

async function deletarItem(tipo, id, callback) {
  await fetch(`/api/${tipo}/${id}`, { method: 'DELETE' });
  if (typeof callback === 'function') callback();
}