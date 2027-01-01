const hoje = new Date().toISOString().slice(0, 10);
const mesPadrao = hoje.slice(0, 7);

// Proteção de login em todas as páginas
const paginaAtualGlobal = window.location.pathname.split('/').pop() || 'index.html';
if (paginaAtualGlobal !== 'login.html' && localStorage.getItem('casa_em_dia_logado') !== 'true') {
  window.location.href = 'login.html';
}

const fmt = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtData = (d) => (d ? d.split('-').reverse().join('/') : '-');

function getMesAtual() {
  return localStorage.getItem('casa_em_dia_mes') || mesPadrao;
}

function setMesAtual(mes) {
  localStorage.setItem('casa_em_dia_mes', mes);
}

function sair() {
  localStorage.removeItem('casa_em_dia_logado');
  window.location.href = 'login.html';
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

  document.querySelectorAll('.nav-link').forEach((link) => {
    if (link.getAttribute('href') === paginaAtualGlobal) {
      link.classList.add('active');
    }
  });

  // Adiciona botão Sair automaticamente no final do menu lateral
  const nav = document.querySelector('aside nav');
  if (nav && !document.getElementById('btn-sair')) {
    const btn = document.createElement('button');
    btn.id = 'btn-sair';
    btn.type = 'button';
    btn.textContent = 'Sair';
    btn.className = 'nav-link text-red-200 hover:bg-red-700 mt-auto';
    btn.addEventListener('click', sair);
    nav.appendChild(btn);
  }
}

async function deletarItem(tipo, id, callback) {
  await fetch(`/api/${tipo}/${id}`, { method: 'DELETE' });
  if (typeof callback === 'function') callback();
}