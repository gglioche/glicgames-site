// Firebase, conta e pequenos ajudantes de tela usados pelas três páginas.
import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, onAuthStateChanged,
  connectAuthEmulator,
} from 'firebase/auth';
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, writeBatch, serverTimestamp, Timestamp, collection,
} from 'firebase/firestore/lite';
import { getStorage, connectStorageEmulator, ref, getBlob } from 'firebase/storage';
import { FIREBASE, TERMOS } from './config.js';
import { erroApelido } from './filtros.js';

// Emulador só em localhost com ?emulador na URL (testes do site).
export const EMULADOR = ['localhost', '127.0.0.1'].includes(location.hostname)
  && new URLSearchParams(location.search).has('emulador');

const app = initializeApp(EMULADOR ? { ...FIREBASE, projectId: 'demo-glic-games' } : FIREBASE);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
if (EMULADOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectStorageEmulator(storage, '127.0.0.1', 9199);
  window.__uid = () => auth.currentUser?.uid;
  window.__entrarTeste = (uid) => signInWithCredential(auth, GoogleAuthProvider.credential(
    JSON.stringify({ sub: uid, email: `${uid}@exemplo.com`, email_verified: true })));
}

export { doc, getDoc, writeBatch, serverTimestamp, Timestamp, collection };

// Registro de acesso (Marco Civil, Lei 12.965/2014, art. 15): o servidor dos jogos guarda data e hora, IP e porta de
// cada entrada e de cada gravação por 6 meses. Sem o registro aceito, a página não grava.
const REGISTRO = EMULADOR
  ? new URLSearchParams(location.search).get('registro')
  : 'https://mysquad.glicgames.com.br/comunidade/registro';

export async function registrar(acao, alvo = '') {
  if (!REGISTRO) return;
  const usuario = auth.currentUser;
  if (!usuario) throw new Error('Entre com a sua conta.');
  let r;
  try {
    r = await fetch(REGISTRO, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${await usuario.getIdToken()}` },
      body: JSON.stringify({ acao, alvo }),
    });
  } catch {
    throw new Error('Sem conexão com o servidor da comunidade. Tente de novo em instantes.');
  }
  if (r.status === 429) throw new Error('Muitas ações seguidas. Espere um minuto.');
  if (!r.ok) throw new Error('Não deu para registrar o acesso agora, e a comunidade só grava com o registro. Tente de novo em instantes.');
}

// Campo-isca: invisível para pessoas; robôs que preenchem tudo são barrados.
export function isca() {
  return h('input', { type: 'text', name: 'site', class: 'cm-isca', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
}

export function entrar() {
  return signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => {
    if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return;
    if (e?.code === 'auth/popup-blocked') throw new Error('O navegador bloqueou a janela do Google. Libere janelas deste site e tente de novo.');
    throw e;
  });
}

export function sair() {
  return signOut(auth);
}

export function aoMudarLogin(f) {
  return onAuthStateChanged(auth, (u) => {
    if (u) registrar('entrada').catch((e) => console.warn(e.message));
    return f(u);
  });
}

// ---------- Datas (hora de Brasília, como nas regras) ----------

const fmtData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const fmtDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

export function data(ts) {
  if (!ts) return '';
  return fmtData.format(ts.toDate ? ts.toDate() : ts);
}

export function hojeBR() {
  return fmtDia.format(new Date());
}

export function idadeMeses(nascimento) {
  const [a, m] = hojeBR().split('-').map(Number);
  const [na, nm] = nascimento.split('-').map(Number);
  return a * 12 + m - (na * 12 + nm);
}

export function ehMenor(conta) {
  return idadeMeses(conta.nascimento) < 216;
}

export function contaAtiva(c) {
  const banVencido = c.estado === 'banida' && c.banimento?.ate && c.banimento.ate.toMillis() < Date.now();
  return (c.estado === 'ativa' || banVencido) && c.aceite?.versao === TERMOS;
}

export function tempoEsgotado(c) {
  return c.limiteMinutos > 0 && c.uso?.dia === hojeBR() && c.uso.minutos >= c.limiteMinutos;
}

export function pode(c, acao) {
  if (!c || !contaAtiva(c)) return false;
  if (!ehMenor(c)) return true;
  return !!c.responsavel && c.permissoes?.[acao] === true && !tempoEsgotado(c);
}

// Segundos que faltam para poder enviar de novo (as regras do Firebase recusam antes disso).
export function esperaEnvio(c, intervalo) {
  if (!c?.ultimoEnvio) return 0;
  return Math.max(0, Math.ceil(intervalo - (Date.now() - c.ultimoEnvio.toMillis()) / 1000) + 1);
}

// ---------- Conta ----------

export async function lerConta(uid) {
  const s = await getDoc(doc(db, 'contas', uid));
  return s.exists() ? { id: uid, ...s.data() } : null;
}

export async function criarConta(uid, apelido, nascimento) {
  await registrar('cadastro', `contas/${uid}`);
  const b = writeBatch(db);
  b.set(doc(db, 'registro', `aceite-${uid}-${TERMOS}`),
    { tipo: 'aceite', autor: uid, em: serverTimestamp(), alvo: `contas/${uid}`, detalhe: `Termos e Regras da Comunidade ${TERMOS}` });
  b.set(doc(db, 'contas', uid), {
    apelido, nascimento, criadaEm: serverTimestamp(), aceite: { versao: TERMOS, em: serverTimestamp() },
    estado: 'ativa', ultimoEnvio: Timestamp.fromMillis(Date.UTC(2000, 0, 1)), responsavel: null,
    responsavelEmail: null, vinculadoEm: null, vinculoCodigo: null,
    permissoes: { postar: false, responder: false, respostasNosPosts: false }, limiteMinutos: 0,
    uso: { dia: '', minutos: 0 }, menores: [], banimento: null,
  });
  await b.commit();
}

export async function aceitarTermos(uid) {
  await registrar('aceite', `contas/${uid}`);
  const b = writeBatch(db);
  b.set(doc(db, 'registro', `aceite-${uid}-${TERMOS}`),
    { tipo: 'aceite', autor: uid, em: serverTimestamp(), alvo: `contas/${uid}`, detalhe: `Termos e Regras da Comunidade ${TERMOS}` });
  b.update(doc(db, 'contas', uid), { aceite: { versao: TERMOS, em: serverTimestamp() } });
  await b.commit();
}

// ---------- Imagens (sempre pelo SDK: a regra confere se o post continua publicado) ----------

const cacheImagens = new Map();

export async function urlImagem(caminho) {
  if (!cacheImagens.has(caminho)) {
    cacheImagens.set(caminho, getBlob(ref(storage, caminho)).then((b) => URL.createObjectURL(b)));
  }
  try {
    return await cacheImagens.get(caminho);
  } catch (e) {
    cacheImagens.delete(caminho);
    throw e;
  }
}

export function imagens(caminhos) {
  const caixa = h('div', { class: 'cm-imagens' });
  for (const c of caminhos || []) {
    const img = h('img', { alt: 'Imagem enviada pelo usuário', loading: 'lazy' });
    const link = h('a', { class: 'cm-img', target: '_blank', rel: 'noopener' }, img);
    caixa.append(link);
    urlImagem(c).then((u) => { img.src = u; link.href = u; }).catch(() => { link.replaceWith(h('span', { class: 'cm-muted' }, 'Imagem indisponível')); });
  }
  return caixa;
}

// ---------- Tela ----------

// Cria elementos sem HTML: todo texto de usuário entra como texto, nunca como marcação.
export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) {
    if (f === null || f === undefined || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

export function limpar(el, ...filhos) {
  el.replaceChildren(...filhos.flat().filter(Boolean));
  return el;
}

export function mensagemErro(e) {
  const codigo = e?.code || '';
  if (codigo === 'permission-denied' || codigo === 'storage/unauthorized') {
    return 'O envio foi recusado. Confira: sem links, dentro do limite de tamanho e respeitando a espera entre envios. Se a conta foi suspensa ou precisa de autorização do responsável, o aviso aparece no topo.';
  }
  if (codigo === 'unavailable' || codigo === 'storage/retry-limit-exceeded') return 'Sem conexão com o servidor. Tente de novo em instantes.';
  if (codigo === 'resource-exhausted' || codigo === 'storage/quota-exceeded') return 'A comunidade atingiu o limite de uso por agora. Tente mais tarde.';
  return e?.message || 'Algo deu errado. Tente de novo.';
}

export function aviso(el, texto, tipo = 'erro') {
  el.replaceChildren();
  if (texto) el.append(h('p', { class: `cm-msg cm-${tipo}`, role: tipo === 'erro' ? 'alert' : 'status' }, texto));
}

export function botao(texto, onclick, classe = 'button') {
  return h('button', { type: 'button', class: classe, onclick }, texto);
}

// Executa a ação mostrando "Aguarde" no botão e o erro na caixa de mensagem.
export async function executar(btn, caixa, f) {
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Aguarde...';
  if (caixa) aviso(caixa, '');
  try {
    return await f();
  } catch (e) {
    console.error(e);
    if (caixa) aviso(caixa, mensagemErro(e));
    return undefined;
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// Cadastro na comunidade: apelido, mês e ano de nascimento e o aceite.
export function formularioCadastro(uid, aoCriar, { soAdulto = false } = {}) {
  const apelido = h('input', { id: 'cm-apelido', maxlength: '20', autocomplete: 'nickname', required: true });
  const mes = h('select', { id: 'cm-mes', required: true },
    h('option', { value: '' }, 'Mês'), ...MESES.map((m, i) => h('option', { value: String(i + 1).padStart(2, '0') }, m)));
  const ano = h('input', { id: 'cm-ano', type: 'number', inputmode: 'numeric', min: '1900', max: String(new Date().getFullYear()), placeholder: 'Ano', required: true });
  const aceite = h('input', { id: 'cm-aceite', type: 'checkbox' });
  const campoIsca = isca();
  const msg = h('div');
  const enviar = h('button', { type: 'submit', class: 'button' }, 'Criar perfil');
  const form = h('form', { class: 'panel cm-form', novalidate: true },
    h('h3', {}, 'Seu perfil na comunidade'),
    h('p', {}, 'Use um apelido, não o seu nome. A data de nascimento não aparece para ninguém: serve para aplicar as proteções para menores de 18 anos.'),
    h('label', { for: 'cm-apelido' }, 'Apelido'), apelido,
    h('label', { for: 'cm-mes' }, 'Mês e ano de nascimento'), h('div', { class: 'cm-linha' }, mes, ano),
    h('label', { class: 'cm-check' }, aceite, ' Li e aceito os ',
      h('a', { href: '/comunidade/termos', target: '_blank' }, 'Termos de Uso da Comunidade'), ' e as ',
      h('a', { href: '/comunidade/regras', target: '_blank' }, 'Regras'), ', e li o ',
      h('a', { href: '/comunidade/privacidade', target: '_blank' }, 'Aviso de Privacidade'), '.'),
    campoIsca, msg, enviar);
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (campoIsca.value) return;
    const a = apelido.value.trim();
    const erro = erroApelido(a);
    if (erro) return aviso(msg, erro);
    const y = Number(ano.value);
    if (!mes.value || !(y >= 1900 && y <= new Date().getFullYear())) return aviso(msg, 'Informe o mês e o ano de nascimento.');
    const nasc = `${y}-${mes.value}`;
    const meses = idadeMeses(nasc);
    if (meses < 0 || meses >= 1440) return aviso(msg, 'Confira o mês e o ano de nascimento.');
    if (soAdulto && meses < 216) return aviso(msg, 'O painel do responsável é só para maiores de 18 anos.');
    if (!aceite.checked) return aviso(msg, 'Para participar, aceite os Termos e as Regras.');
    executar(enviar, msg, async () => {
      await criarConta(uid, a, nasc);
      aoCriar();
    });
  });
  return form;
}
