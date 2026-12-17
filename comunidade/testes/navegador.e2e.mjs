// Teste de ponta a ponta no Chrome sem tela, contra os emuladores do Firebase.
// Rodar: cd comunidade && ./testar-navegador.sh (gera o site em modo emulador, testa e gera de novo normal).
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';

const RAIZ = new URL('..', import.meta.url);
const DOCS = new URL('../docs/', RAIZ).pathname;
const BASE = 'http://127.0.0.1:8765';
const IMAGEM = process.argv[2];
// Servidor falso do registro de acesso (o de verdade é o do MySquad: POST /comunidade/registro).
const registros = [];
const falso = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  let corpo = '';
  req.on('data', (c) => { corpo += c; });
  req.on('end', () => {
    registros.push({ ...JSON.parse(corpo || '{}'), auth: req.headers.authorization || '' });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{"ok":true}');
  });
}).listen(8766, '127.0.0.1');
// Sem &imagens a página fica como no site hoje (imagens desligadas até o Blaze).
const SEM_IMAGENS = `?emulador&registro=${encodeURIComponent('http://127.0.0.1:8766/comunidade/registro')}`;
const Q = `${SEM_IMAGENS}&imagens`;
const erros = [];
const paginas = {};

const env = await initializeTestEnvironment({
  projectId: 'demo-glic-games',
  firestore: { rules: readFileSync(new URL('firestore.rules', RAIZ), 'utf8'), host: '127.0.0.1', port: 8080 },
  storage: { rules: readFileSync(new URL('storage.rules', RAIZ), 'utf8'), host: '127.0.0.1', port: 9199 },
});
await env.clearFirestore();
await env.clearStorage();
async function admin(f) {
  let r;
  await env.withSecurityRulesDisabled(async (c) => { r = await f(c.firestore()); });
  return r;
}

const servidor = spawn('python3', ['-m', 'http.server', '8765', '--bind', '127.0.0.1', '--directory', DOCS], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });

function passo(t) { console.log(`- ${t}`); }
async function captura(page, nome) {
  if (!process.env.CAPTURAS) return;
  await page.setViewport({ width: 1100, height: 900 });
  await page.screenshot({ path: `${process.env.CAPTURAS}/${nome}.png`, fullPage: true });
}

async function abrir(nome, caminho) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') erros.push(`${nome}: ${m.text()}`); });
  page.on('pageerror', (e) => erros.push(`${nome}: ${e.message}`));
  page.on('dialog', (d) => d.accept());
  paginas[nome] = page;
  await recarregar(page, `${caminho}${Q}`);
  return page;
}
async function recarregar(page, caminho) {
  await page.goto('about:blank');
  await page.goto(`${BASE}${caminho}`, { waitUntil: 'networkidle0' });
}
// Espera a tela parar de mudar e digita (a tela pode ser redesenhada quando o login termina).
async function digitar(page, seletor, texto) {
  for (let tentativa = 0; ; tentativa += 1) {
    await page.waitForSelector(seletor, { timeout: 20000 });
    await page.waitForNetworkIdle({ idleTime: 300 }).catch(() => {});
    try {
      await page.type(seletor, texto);
      return;
    } catch (e) {
      if (tentativa >= 2) throw e;
    }
  }
}
const ir = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const esperar = (page, t, timeout = 20000) => page.waitForFunction((x) => document.body.innerText.includes(x), { timeout }, t);
async function clicar(page, seletor, rotulo) {
  await page.waitForFunction((s, r) => [...document.querySelectorAll(s)].some((e) => e.textContent.trim() === r && !e.disabled), { timeout: 20000 }, seletor, rotulo);
  await page.evaluate((s, r) => [...document.querySelectorAll(s)].find((e) => e.textContent.trim() === r).click(), seletor, rotulo);
}
async function entrar(page, uid) {
  await page.waitForFunction(() => typeof window.__entrarTeste === 'function');
  await page.evaluate((u) => window.__entrarTeste(u), uid);
}
async function cadastrar(page, apelido, ano, mes = '05') {
  await page.waitForSelector('#cm-apelido', { timeout: 20000 });
  await digitar(page, '#cm-apelido', apelido);
  await page.select('#cm-mes', mes);
  await digitar(page, '#cm-ano', String(ano));
  await page.click('#cm-aceite');
  await clicar(page, 'button', 'Criar perfil');
}
// Libera a espera de 60 s entre envios (o teste não espera o relógio).
async function zerarEspera(page) {
  const uid = await page.evaluate(() => window.__uid());
  await admin((db) => updateDoc(doc(db, 'contas', uid), { ultimoEnvio: Timestamp.fromMillis(Date.UTC(2000, 0, 1)) }));
  return uid;
}

try {
  const ano = new Date().getFullYear();

  passo('leitura sem conta');
  const anon = await abrir('anon', '/mysquad/comunidade/');
  await esperar(anon, 'Nenhum post ainda');

  passo('adulto cria perfil e posta com imagem');
  const ana = await abrir('ana', '/mysquad/comunidade/');
  await entrar(ana, 'ana');
  await cadastrar(ana, 'Ana Tecnica', 1990);
  await esperar(ana, 'Novo post');
  const uidAna = await zerarEspera(ana);
  await ir(ana, '#novo');
  await ana.waitForSelector('#cm-titulo');
  await digitar(ana, '#cm-titulo', 'Melhor tática contra 4-4-2');
  await digitar(ana, '#cm-texto', 'Uso 3-5-2 com alas avançados.\nFunciona bem fora de casa.');
  const input = await ana.$('input[type=file]');
  await input.uploadFile(IMAGEM);
  await ana.waitForSelector('.cm-previas img');
  await clicar(ana, 'button', 'Publicar');
  await esperar(ana, 'Respostas');
  await ana.waitForFunction(() => document.querySelector('.cm-imagens img')?.src.startsWith('blob:'), { timeout: 20000 });
  const postId = await ana.evaluate(() => location.hash.split('/')[1]);
  await captura(ana, '1-post');
  const post = (await admin((db) => getDoc(doc(db, 'comunidades/mysquad/posts', postId)))).data();
  assert.equal(post.status, 'publicado');
  assert.equal(post.imagens.length, 1);
  assert.match(post.imagens[0], new RegExp(`^comunidade/mysquad/posts/${postId}/${uidAna}/0\\.(webp|jpg)$`));

  passo('com as imagens desligadas (como no site hoje), não aparece o anexo');
  await recarregar(ana, `/mysquad/comunidade/${SEM_IMAGENS}#novo`);
  await ana.waitForSelector('#cm-titulo');
  assert.equal(await ana.$('input[type=file]'), null);

  passo('link é barrado no site; palavra retida avisa da análise');
  await zerarEspera(ana);
  await ir(ana, '#novo');
  await ana.waitForSelector('#cm-titulo');
  await digitar(ana, '#cm-titulo', 'Arquivo');
  await digitar(ana, '#cm-texto', 'baixa em www.exemplo.com');
  await esperar(ana, 'Links e endereços de site não são permitidos');
  await clicar(ana, 'button', 'Publicar');
  await esperar(ana, 'Tire os links antes de publicar');

  passo('outro adulto lê sem conta, responde e denuncia');
  await anon.reload({ waitUntil: 'networkidle0' });
  await esperar(anon, 'Melhor tática contra 4-4-2');
  const bia = await abrir('bia', `/mysquad/comunidade/`);
  await entrar(bia, 'bia');
  await cadastrar(bia, 'Bia', 1985);
  await esperar(bia, 'Melhor tática contra 4-4-2');
  await ir(bia, `#post/${postId}`);
  await bia.waitForSelector('#cm-resposta');
  await digitar(bia, '#cm-resposta', 'Também uso! Me chama no whats');
  await esperar(bia, 'vai para análise');
  await clicar(bia, 'button', 'Responder');
  await esperar(bia, 'Em análise');
  await clicar(bia, 'button', 'Denunciar');
  await bia.waitForSelector('dialog[open]');
  await bia.click('input[value="direitos"]');
  await clicar(bia, 'button', 'Enviar denúncia');
  await esperar(bia, 'Denúncia enviada');
  await clicar(bia, 'button', 'Fechar');
  await captura(bia, '2-respostas');
  // A resposta em análise não aparece para quem não é o autor.
  await recarregar(anon, `/mysquad/comunidade/${Q}#post/${postId}`);
  await esperar(anon, 'Nenhuma resposta ainda');

  passo('menor só lê até o responsável autorizar');
  const kid = await abrir('kid', '/mysquad/comunidade/');
  await entrar(kid, 'kid');
  await cadastrar(kid, 'Kid Craque', ano - 13, '01');
  await esperar(kid, 'um pai, mãe ou responsável precisa autorizar');
  assert.ok(!(await kid.evaluate(() => document.body.innerText.includes('Novo post'))));
  await ir(kid, '#conta');
  await clicar(kid, 'button', 'Gerar código para o responsável');
  await kid.waitForSelector('.cm-codigo');
  const codigo = await kid.$eval('.cm-codigo', (e) => e.textContent.trim());
  assert.match(codigo, /^[A-HJ-NP-Z2-9]{8}$/);

  passo('responsável liga a conta e libera postar');
  const mae = await abrir('mae', '/comunidade/responsavel/');
  await entrar(mae, 'mae');
  await cadastrar(mae, 'Mae do Kid', 1980);
  await mae.waitForSelector('#cm-codigo');
  await digitar(mae, '#cm-codigo', codigo.toLowerCase());
  await clicar(mae, 'button', 'Continuar');
  await esperar(mae, 'Conta encontrada');
  await mae.click('#novo-postar');
  await mae.click('#cm-declaro');
  await clicar(mae, 'button', 'Ligar as contas');
  await esperar(mae, 'Kid Craque');
  await esperar(mae, 'Tempo hoje com a conta logada');

  passo('menor posta com respostas fechadas; responsável vê o post');
  await recarregar(kid, `/mysquad/comunidade/${Q}`);
  await esperar(kid, 'Novo post');
  await zerarEspera(kid);
  await ir(kid, '#novo');
  await kid.waitForSelector('#cm-titulo');
  assert.ok(await kid.$eval('#cm-respostas', (e) => e.disabled && !e.checked));
  await digitar(kid, '#cm-titulo', 'Meu primeiro título');
  await digitar(kid, '#cm-texto', 'Ganhei a liga no primeiro ano!');
  await clicar(kid, 'button', 'Publicar');
  await esperar(kid, 'Sua conta ainda não pode responder');
  await mae.reload({ waitUntil: 'networkidle0' });
  await esperar(mae, 'Meu primeiro título');
  await captura(mae, '3-responsavel');

  passo('moderação: lista de moderadores, denúncia e remoção com aviso');
  const mod = await abrir('mod', '/comunidade/moderacao/');
  await entrar(mod, 'moderador');
  await esperar(mod, 'não está na lista da moderação');
  const uidMod = await mod.$eval('.cm-codigo', (e) => e.textContent.trim());
  await admin((db) => setDoc(doc(db, 'config/moderacao'), { uids: [uidMod] }));
  await mod.reload({ waitUntil: 'networkidle0' });
  await esperar(mod, 'Em análise (1)');
  await clicar(mod, 'button', 'Aprovar');
  await esperar(mod, 'Nada em análise');
  await ir(mod, '#denuncias');
  await esperar(mod, 'Denúncias abertas (1)');
  await captura(mod, '4-moderacao');
  await digitar(mod, '.cm-decisao input', 'Indicava onde baixar base real');
  await clicar(mod, 'button', 'Remover');
  await esperar(mod, 'Nenhuma denúncia aberta');
  await recarregar(anon, `/mysquad/comunidade/${Q}#post/${postId}`);
  await esperar(anon, 'Post não encontrado ou removido');

  passo('autor vê o aviso e recorre; moderação aceita e o post volta');
  await recarregar(ana, `/mysquad/comunidade/${Q}#avisos`);
  await esperar(ana, 'Conteúdo removido');
  await esperar(ana, 'Indicava onde baixar base real');
  await digitar(ana, 'textarea', 'Não tem base real, é só a minha tática no jogo.');
  await clicar(ana, 'button', 'Enviar recurso');
  await esperar(ana, 'em análise');
  await ir(mod, '#recursos');
  await esperar(mod, 'Recursos abertos (1)');
  await digitar(mod, 'textarea', 'Revisamos: era só a tática.');
  await clicar(mod, 'button', 'Aceitar (desfaz a decisão)');
  await esperar(mod, 'Nenhum recurso aberto');
  await anon.reload({ waitUntil: 'networkidle0' });
  await esperar(anon, 'Melhor tática contra 4-4-2');
  await anon.waitForFunction(() => document.querySelector('.cm-imagens img')?.src.startsWith('blob:'), { timeout: 20000 });

  passo('aprovação prévia ligada pela moderação: o post novo espera a análise');
  await ir(mod, '#fila');
  await clicar(mod, 'button', 'Ligar a aprovação prévia de tudo');
  await esperar(mod, 'Aprovação prévia LIGADA');
  await zerarEspera(bia);
  await recarregar(bia, `/mysquad/comunidade/${Q}`);
  await ir(bia, '#novo');
  await esperar(bia, 'a moderação aprova os posts antes de aparecerem');
  await digitar(bia, '#cm-titulo', 'Dúvida de tática');
  await digitar(bia, '#cm-texto', 'Como marcar o meia?');
  await clicar(bia, 'button', 'Publicar');
  await esperar(bia, 'Só você vê este post até a moderação aprovar');
  await clicar(mod, 'button', 'Desligar a aprovação prévia');
  await esperar(mod, 'Aprovação prévia desligada');

  passo('suspensão: conta suspensa vê o aviso e não posta');
  await ir(mod, `#conta/${uidAna}`);
  await esperar(mod, 'Suspender a conta');
  await digitar(mod, '.cm-form input[placeholder^="Motivo"]', 'Teste de suspensão');
  await clicar(mod, 'button', 'Suspender a conta');
  await esperar(mod, 'Encerrar a suspensão');
  await recarregar(ana, `/mysquad/comunidade/${Q}`);
  await esperar(ana, 'Conta suspensa');
  assert.ok(!(await ana.evaluate(() => document.body.innerText.includes('Novo post'))));

  passo('exclusão pedida pelo responsável e concluída pela moderação');
  await mae.reload({ waitUntil: 'networkidle0' });
  await clicar(mae, 'button', 'Pedir a exclusão da conta');
  await esperar(mae, 'exclusão pedida');
  await ir(mod, '#exclusoes');
  await esperar(mod, 'Kid Craque');
  await clicar(mod, 'button', 'Concluir a exclusão');
  await esperar(mod, 'posts e respostas apagados');

  passo('registro de acesso chamado antes de cada gravação, sempre com o token');
  const acoes = new Set(registros.map((r) => r.acao));
  for (const a of ['entrada', 'cadastro', 'post', 'resposta', 'denuncia', 'codigo', 'vinculo', 'moderacao', 'recurso', 'exclusao']) {
    assert.ok(acoes.has(a), `faltou o registro de ${a}`);
  }
  assert.ok(registros.every((r) => r.auth.startsWith('Bearer ')));
  assert.ok(registros.some((r) => r.acao === 'post' && r.alvo === `mysquad/posts/${postId}`));

  const csp = erros.filter((e) => /Content Security Policy|Refused to/.test(e));
  assert.deepEqual(csp, [], 'violação da política de segurança');
  const outros = erros.filter((e) => !/Failed to load resource|permission|PERMISSION_DENIED|403/.test(e));
  if (outros.length) console.log('Erros no console:', outros);
  console.log('OK: navegador de ponta a ponta');
} catch (e) {
  console.error('FALHOU:', e);
  console.error('Erros no console:', erros);
  for (const [nome, p] of Object.entries(paginas)) {
    const t = await p.evaluate(() => `${location.href}\n${document.getElementById('comunidade')?.innerText}`).catch(() => '');
    console.error(`--- ${nome}:\n${t.slice(0, 1500)}`);
  }
  process.exitCode = 1;
} finally {
  await browser.close();
  servidor.kill();
  falso.close();
  await env.cleanup();
}
