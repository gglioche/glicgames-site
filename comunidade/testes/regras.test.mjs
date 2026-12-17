// Testes das regras do Firestore e do Storage no emulador.
// Rodar: cd comunidade && npm run testar (precisa de Java 21 e dos emuladores do firebase-tools).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp,
  collection, query, where, orderBy, limit,
} from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';
import * as filtros from '../src/filtros.js';

const RAIZ = new URL('..', import.meta.url);
const regrasFirestore = readFileSync(new URL('firestore.rules', RAIZ), 'utf8');
const regrasStorage = readFileSync(new URL('storage.rules', RAIZ), 'utf8');
const TERMOS = '2026-12-16';
const ANTIGO = Timestamp.fromDate(new Date('2000-01-01T00:00:00Z'));
const ANO = new Date().getFullYear();
const ADULTO = '1990-05';
const MENOR = `${ANO - 14}-01`;
const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-glic-games',
    firestore: { rules: regrasFirestore, host: '127.0.0.1', port: 8080 },
    storage: { rules: regrasStorage, host: '127.0.0.1', port: 9199 },
  });
});

after(async () => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'config/moderacao'), { uids: ['moderador1'] });
  });
});

const db = (uid) => (uid
  ? env.authenticatedContext(uid, { email: `${uid}@exemplo.com`, email_verified: true }).firestore()
  : env.unauthenticatedContext().firestore());
const st = (uid) => (uid ? env.authenticatedContext(uid, { email: `${uid}@exemplo.com`, email_verified: true })
  : env.unauthenticatedContext()).storage();

function contaNova(apelido, nascimento) {
  return {
    apelido, nascimento, criadaEm: serverTimestamp(), aceite: { versao: TERMOS, em: serverTimestamp() },
    estado: 'ativa', ultimoEnvio: ANTIGO, responsavel: null, responsavelEmail: null, vinculadoEm: null,
    vinculoCodigo: null, permissoes: { postar: false, responder: false, respostasNosPosts: false },
    limiteMinutos: 0, uso: { dia: '', minutos: 0 }, menores: [], banimento: null,
  };
}

function lote(uid, f) {
  const d = db(uid);
  const b = writeBatch(d);
  f(b, d);
  return b.commit();
}

function criarConta(uid, nascimento = ADULTO, apelido = `Tecnico ${uid}`.slice(0, 20)) {
  return lote(uid, (b, d) => {
    b.set(doc(d, `registro/aceite-${uid}-${TERMOS}`),
      { tipo: 'aceite', autor: uid, em: serverTimestamp(), alvo: `contas/${uid}`, detalhe: null });
    b.set(doc(d, `contas/${uid}`), contaNova(apelido, nascimento));
  });
}

function dadosPost(uid, extra = {}) {
  return {
    autor: uid, autorApelido: `Tecnico ${uid}`.slice(0, 20), titulo: 'Minha tática', texto: 'Uso 4-3-3.',
    imagens: [], criadoEm: serverTimestamp(), status: 'publicado', responsavel: null,
    respostasAbertas: true, moderacao: null, apagadoEm: null, ...extra,
  };
}

function postar(uid, id, extra = {}, jogo = 'mysquad') {
  return lote(uid, (b, d) => {
    b.set(doc(d, `comunidades/${jogo}/posts/${id}`), dadosPost(uid, extra));
    b.update(doc(d, `contas/${uid}`), { ultimoEnvio: serverTimestamp() });
  });
}

function dadosResposta(uid, postId, autorDoPost, extra = {}) {
  return {
    postId, autor: uid, autorApelido: `Tecnico ${uid}`.slice(0, 20), texto: 'Boa!', imagens: [],
    criadoEm: serverTimestamp(), status: 'publicado', autorDoPost, responsavel: null,
    responsavelDoPost: null, moderacao: null, apagadoEm: null, ...extra,
  };
}

function responder(uid, id, postId, autorDoPost, extra = {}) {
  return lote(uid, (b, d) => {
    b.set(doc(d, `comunidades/mysquad/respostas/${id}`), dadosResposta(uid, postId, autorDoPost, extra));
    b.update(doc(d, `contas/${uid}`), { ultimoEnvio: serverTimestamp() });
  });
}

async function vincular(menor, resp, codigo = 'ABCD2345', permissoes = { postar: true, responder: true, respostasNosPosts: false }, limite = 0) {
  await assertSucceeds(setDoc(doc(db(menor), `vinculos/${codigo}`), {
    menor, apelido: `Tecnico ${menor}`.slice(0, 20), criadoEm: serverTimestamp(), usadoPor: null, usadoEm: null,
  }));
  return lote(resp, (b, d) => {
    b.update(doc(d, `vinculos/${codigo}`), { usadoPor: resp, usadoEm: serverTimestamp() });
    b.update(doc(d, `contas/${menor}`), {
      responsavel: resp, responsavelEmail: `${resp}@exemplo.com`, vinculadoEm: serverTimestamp(),
      vinculoCodigo: codigo, permissoes, limiteMinutos: limite,
    });
    b.set(doc(d, `registro/vinculo-${codigo}`),
      { tipo: 'vinculo', autor: resp, em: serverTimestamp(), alvo: `contas/${menor}`, detalhe: null });
  });
}

function prazo() {
  return Timestamp.fromDate(new Date(Date.now() + 15 * 86400e3));
}

function remover(mod, jogo, colecao, id, autor, reg = 'reg1', comAviso = true) {
  return lote(mod, (b, d) => {
    b.set(doc(d, `registro/${reg}`), {
      tipo: 'remocao', autor: mod, em: serverTimestamp(), alvo: `comunidades/${jogo}/${colecao}/${id}`, detalhe: 'teste',
    });
    if (comAviso) {
      b.set(doc(d, `contas/${autor}/avisos/${reg}`), {
        tipo: 'remocao', jogo, alvo: colecao === 'posts' ? 'post' : 'resposta', alvoId: id, postId: id,
        trecho: 'Minha tática', motivo: 'Indica onde baixar base real', regra: 'Regra 4', revisao: 'humana',
        em: serverTimestamp(), prazoRecurso: prazo(), lido: false,
      });
    }
    b.update(doc(d, `comunidades/${jogo}/${colecao}/${id}`), {
      status: 'removido',
      moderacao: { acao: 'remocao', motivo: 'Base real', regra: 'Regra 4', por: mod, em: serverTimestamp(), registro: reg },
    });
  });
}

// ---------------- Filtros iguais nas regras e no site ----------------

test('padrões das regras iguais aos do site', () => {
  const ler = (nome) => regrasFirestore.match(new RegExp(`function ${nome}\\(\\) \\{\\s*return '([^']*)';`))[1];
  assert.equal(ler('padraoRetido'), filtros.PADRAO_RETIDO);
  assert.equal(ler('padraoApelido'), filtros.PADRAO_APELIDO);
  assert.equal(ler('padraoApelidoReservado'), filtros.PADRAO_APELIDO_RESERVADO);
  assert.match(regrasFirestore, new RegExp(`function termos\\(\\) \\{ return '${TERMOS}'; \\}`));
  assert.match(regrasStorage, new RegExp(`function termos\\(\\) \\{ return '${TERMOS}'; \\}`));
});

test('filtros do site', () => {
  // Links permitidos (17/12/2026): viram pedaços clicáveis, só http(s) e www.
  assert.deepEqual(filtros.partesDoTexto('veja https://exemplo.com/tatica?x=1. Boa!'),
    [{ texto: 'veja ' }, { link: 'https://exemplo.com/tatica?x=1', texto: 'https://exemplo.com/tatica?x=1' }, { texto: '. Boa!' }]);
  assert.deepEqual(filtros.partesDoTexto('(www.glicgames.com.br)'),
    [{ texto: '(' }, { link: 'https://www.glicgames.com.br/', texto: 'www.glicgames.com.br' }, { texto: ')' }]);
  for (const t of ['javascript:alert(1)', 'Ganhei 3.5 pontos', 'Ex.: 4-4-2', 'http://semponto', 'data:text/html,oi']) {
    assert.ok(filtros.partesDoTexto(t).every((p) => !p.link), t);
  }
  assert.deepEqual(filtros.partesDoTexto(''), []);
  for (const t of ['onde acho a base real?', 'me chama no whats', 'tem patch?', 'meu número 21 98765-4321', 'manda o pix',
    'grupo em t.me/glic', 'fala comigo: wa.me/5521999999999', 'entra no discord.gg/xx', 'baixa em mega.nz/abc']) {
    assert.ok(filtros.vaiParaAnalise(t), t);
  }
  for (const t of ['joguei no pixel 7', 'base de dados fictícia', 'melhor tática 4-3-3']) {
    assert.ok(!filtros.vaiParaAnalise(t), t);
  }
  assert.equal(filtros.erroApelido('Zé Técnico'), '');
  assert.notEqual(filtros.erroApelido('Moderador'), '');
  assert.notEqual(filtros.erroApelido('ab'), '');
  assert.notEqual(filtros.erroApelido(' Joao'), '');
});

// ---------------- Conta ----------------

test('conta: criar com aceite registrado', async () => {
  await assertSucceeds(criarConta('ana'));
  await assertSucceeds(getDoc(doc(db('ana'), 'contas/ana')));
  await assertFails(getDoc(doc(db('bia'), 'contas/ana')));
  await assertFails(getDoc(doc(db(null), 'contas/ana')));
});

test('conta: sem o registro do aceite, recusa', async () => {
  await assertFails(setDoc(doc(db('ana'), 'contas/ana'), contaNova('Ana', ADULTO)));
});

test('conta: apelido reservado, nascimento futuro e permissões próprias recusados', async () => {
  await assertFails(criarConta('ana', ADULTO, 'Glic Oficial'));
  await assertFails(criarConta('ana', `${ANO + 1}-01`));
  await assertSucceeds(criarConta('ana', MENOR));
  await assertFails(updateDoc(doc(db('ana'), 'contas/ana'), { permissoes: { postar: true, responder: true, respostasNosPosts: true } }));
  await assertFails(updateDoc(doc(db('ana'), 'contas/ana'), { nascimento: ADULTO }));
  await assertFails(updateDoc(doc(db('ana'), 'contas/ana'), { limiteMinutos: 0, responsavel: 'ana' }));
  await assertSucceeds(updateDoc(doc(db('ana'), 'contas/ana'), { apelido: 'Ana Nova' }));
});

test('conta: uso do dia só sobe aos poucos', async () => {
  await criarConta('ana', MENOR);
  await assertSucceeds(updateDoc(doc(db('ana'), 'contas/ana'), { uso: { dia: hojeBR(), minutos: 1 } }));
  await assertFails(updateDoc(doc(db('ana'), 'contas/ana'), { uso: { dia: hojeBR(), minutos: 0 } }));
  await assertFails(updateDoc(doc(db('ana'), 'contas/ana'), { uso: { dia: hojeBR(), minutos: 30 } }));
  await assertFails(updateDoc(doc(db('ana'), 'contas/ana'), { uso: { dia: '2020-01-01', minutos: 0 } }));
});

// ---------------- Posts ----------------

test('post: adulto posta; leitura pública só do publicado', async () => {
  await criarConta('ana');
  await assertSucceeds(postar('ana', 'p1'));
  await assertSucceeds(getDoc(doc(db(null), 'comunidades/mysquad/posts/p1')));
  await assertSucceeds(getDocs(query(collection(db(null), 'comunidades/mysquad/posts'),
    where('status', '==', 'publicado'), orderBy('criadoEm', 'desc'), limit(20))));
  await assertFails(getDocs(query(collection(db(null), 'comunidades/mysquad/posts'), limit(20))));
});

test('post: sem conta, sem lote com a conta ou jogo errado, recusa', async () => {
  await assertFails(setDoc(doc(db('ana'), 'comunidades/mysquad/posts/p1'), dadosPost('ana')));
  await criarConta('ana');
  await assertFails(setDoc(doc(db('ana'), 'comunidades/mysquad/posts/p1'), dadosPost('ana')));
  await assertFails(postar('ana', 'p1', {}, 'outro-jogo'));
  await assertFails(postar('ana', 'p1', { autorApelido: 'Outro Nome' }));
});

test('post: intervalo de 60 s entre envios', async () => {
  await criarConta('ana');
  await assertSucceeds(postar('ana', 'p1'));
  await assertFails(postar('ana', 'p2'));
});

test('post: link aceito; palavra retida vai para análise', async () => {
  await criarConta('bia');
  await assertSucceeds(postar('bia', 'p0', { texto: 'minha tática: https://www.exemplo.com/4-4-2' }));
  await criarConta('cris');
  await assertFails(postar('cris', 'p2', { texto: 'grupo em t.me/glic' }));
  await assertSucceeds(postar('cris', 'p2', { texto: 'grupo em t.me/glic', status: 'em_analise' }));
  await criarConta('ana');
  await assertFails(postar('ana', 'p1', { texto: 'quem tem a base real?' }));
  await assertSucceeds(postar('ana', 'p1', { texto: 'quem tem a base real?', status: 'em_analise' }));
  await assertFails(getDoc(doc(db(null), 'comunidades/mysquad/posts/p1')));
  await assertFails(getDoc(doc(db('bia'), 'comunidades/mysquad/posts/p1')));
  await assertSucceeds(getDoc(doc(db('ana'), 'comunidades/mysquad/posts/p1')));
  await assertSucceeds(getDocs(query(collection(db('ana'), 'comunidades/mysquad/posts'),
    where('autor', '==', 'ana'), orderBy('criadoEm', 'desc'))));
});

test('post: em análise não pode ser marcado à toa', async () => {
  await criarConta('ana');
  await assertFails(postar('ana', 'p1', { status: 'em_analise' }));
  await assertFails(postar('ana', 'p1', { status: 'removido' }));
});

test('post: imagens só com o caminho do próprio autor', async () => {
  await criarConta('ana');
  await assertFails(postar('ana', 'p1', { imagens: ['comunidade/mysquad/posts/p1/bia/0.webp'] }));
  await assertFails(postar('ana', 'p1', { imagens: ['comunidade/mysquad/posts/p9/ana/0.webp'] }));
  await assertSucceeds(postar('ana', 'p1', { imagens: ['comunidade/mysquad/posts/p1/ana/0.webp', 'comunidade/mysquad/posts/p1/ana/1.jpg'] }));
});

test('post: autor apaga o próprio; outro não', async () => {
  await criarConta('ana');
  await postar('ana', 'p1');
  await assertFails(updateDoc(doc(db('bia'), 'comunidades/mysquad/posts/p1'), { status: 'apagado', apagadoEm: serverTimestamp() }));
  await assertFails(updateDoc(doc(db('ana'), 'comunidades/mysquad/posts/p1'), { titulo: 'Mudou' }));
  await assertSucceeds(updateDoc(doc(db('ana'), 'comunidades/mysquad/posts/p1'), { status: 'apagado', apagadoEm: serverTimestamp() }));
  await assertFails(getDoc(doc(db(null), 'comunidades/mysquad/posts/p1')));
});

// ---------------- Menores e responsáveis ----------------

test('menor: sem responsável só lê; com responsável posta conforme a permissão', async () => {
  await criarConta('kid', MENOR);
  await criarConta('mae');
  await criarConta('ana');
  await assertFails(postar('kid', 'p1', { responsavel: null }));
  await assertSucceeds(vincular('kid', 'mae'));
  await assertSucceeds(getDoc(doc(db('mae'), 'contas/kid')));
  await assertFails(getDoc(doc(db('ana'), 'contas/kid')));
  // Respostas abertas no post do menor dependem do responsável.
  await assertFails(postar('kid', 'p1', { responsavel: 'mae', respostasAbertas: true }));
  await assertFails(postar('kid', 'p1', { responsavel: null, respostasAbertas: false }));
  await assertSucceeds(postar('kid', 'p1', { responsavel: 'mae', respostasAbertas: false }));
  // Ninguém responde no post fechado, nem a mãe; o próprio menor sim.
  await assertFails(responder('ana', 'r1', 'p1', 'kid', { responsavelDoPost: 'mae' }));
  // Responsável vê os posts do menor, inclusive em análise.
  await env.withSecurityRulesDisabled(async (c) => {
    await updateDoc(doc(c.firestore(), 'contas/kid'), { ultimoEnvio: ANTIGO });
  });
  await assertSucceeds(postar('kid', 'p2', { responsavel: 'mae', respostasAbertas: false, texto: 'me chama no whats', status: 'em_analise' }));
  const r = await assertSucceeds(getDocs(query(collection(db('mae'), 'comunidades/mysquad/posts'),
    where('responsavel', '==', 'mae'), orderBy('criadoEm', 'desc'))));
  assert.equal(r.size, 2);
  await assertFails(getDocs(query(collection(db('ana'), 'comunidades/mysquad/posts'),
    where('responsavel', '==', 'mae'), orderBy('criadoEm', 'desc'))));
});

test('menor: código de vínculo não serve para outro menor nem vence a regra de idade', async () => {
  await criarConta('kid', MENOR);
  await criarConta('kid2', MENOR);
  await assertFails(vincular('kid', 'kid2'));
  await criarConta('mae');
  await assertFails(setDoc(doc(db('mae'), 'vinculos/ZZZZ2345'), { menor: 'mae', apelido: 'Tecnico mae', criadoEm: serverTimestamp(), usadoPor: null, usadoEm: null }));
  // Responsável sem o código usado no mesmo lote não consegue se vincular.
  await assertFails(updateDoc(doc(db('mae'), 'contas/kid'), {
    responsavel: 'mae', responsavelEmail: 'mae@exemplo.com', vinculadoEm: serverTimestamp(), vinculoCodigo: 'ABCD2345',
    permissoes: { postar: true, responder: true, respostasNosPosts: true }, limiteMinutos: 0,
  }));
});

test('menor: responsável muda permissões e limite; tempo esgotado bloqueia o envio', async () => {
  await criarConta('kid', MENOR);
  await criarConta('mae');
  await vincular('kid', 'mae');
  await assertSucceeds(updateDoc(doc(db('mae'), 'contas/kid'), { limiteMinutos: 1 }));
  await assertFails(updateDoc(doc(db('ana'), 'contas/kid'), { limiteMinutos: 0 }));
  await assertSucceeds(updateDoc(doc(db('kid'), 'contas/kid'), { uso: { dia: hojeBR(), minutos: 1 } }));
  await assertFails(postar('kid', 'p1', { responsavel: 'mae', respostasAbertas: false }));
  await assertSucceeds(updateDoc(doc(db('mae'), 'contas/kid'), { limiteMinutos: 0 }));
  await assertSucceeds(postar('kid', 'p1', { responsavel: 'mae', respostasAbertas: false }));
});

test('menor: ele mesmo ou o responsável desfaz o vínculo e perde as permissões', async () => {
  await criarConta('kid', MENOR);
  await criarConta('mae');
  await vincular('kid', 'mae');
  const desfazer = (uid) => lote(uid, (b, d) => {
    b.set(doc(d, 'registro/desvinculo-ABCD2345'), { tipo: 'desvinculo', autor: uid, em: serverTimestamp(), alvo: 'contas/kid', detalhe: null });
    b.update(doc(d, 'contas/kid'), {
      responsavel: null, responsavelEmail: null, vinculadoEm: null, vinculoCodigo: null,
      permissoes: { postar: false, responder: false, respostasNosPosts: false },
    });
  });
  await assertFails(desfazer('ana'));
  await assertSucceeds(desfazer('kid'));
  await assertFails(postar('kid', 'p1', { responsavel: null, respostasAbertas: false }));
});

test('menor: respostas liberadas pelo responsável; ele vê quem respondeu', async () => {
  await criarConta('kid', MENOR);
  await criarConta('mae');
  await criarConta('ana');
  await vincular('kid', 'mae', 'ABCD2345', { postar: true, responder: false, respostasNosPosts: true });
  await assertSucceeds(postar('kid', 'p1', { responsavel: 'mae', respostasAbertas: true }));
  await assertFails(responder('ana', 'r1', 'p1', 'kid'));
  await assertSucceeds(responder('ana', 'r1', 'p1', 'kid', { responsavelDoPost: 'mae' }));
  const r = await assertSucceeds(getDocs(query(collection(db('mae'), 'comunidades/mysquad/respostas'),
    where('responsavelDoPost', '==', 'mae'), orderBy('criadoEm', 'desc'))));
  assert.equal(r.docs[0].data().autorApelido, 'Tecnico ana');
  // Sem a permissão de responder, o menor não responde nem no próprio post.
  await env.withSecurityRulesDisabled(async (c) => {
    await updateDoc(doc(c.firestore(), 'contas/kid'), { ultimoEnvio: ANTIGO });
  });
  await assertFails(responder('kid', 'r2', 'p1', 'kid', { responsavel: 'mae', responsavelDoPost: 'mae' }));
  // O responsável fecha as respostas do post do menor.
  await assertSucceeds(updateDoc(doc(db('mae'), 'comunidades/mysquad/posts/p1'), { respostasAbertas: false }));
  await assertFails(updateDoc(doc(db('kid'), 'comunidades/mysquad/posts/p1'), { respostasAbertas: true, titulo: 'x' }));
});

test('vínculo: adulto lê o código para confirmar; outro menor e quem não entrou não leem', async () => {
  await criarConta('kid', MENOR);
  await criarConta('kid2', MENOR);
  await criarConta('mae');
  await assertSucceeds(setDoc(doc(db('kid'), 'vinculos/ABCD2345'), {
    menor: 'kid', apelido: 'Tecnico kid', criadoEm: serverTimestamp(), usadoPor: null, usadoEm: null,
  }));
  await assertSucceeds(getDoc(doc(db('mae'), 'vinculos/ABCD2345')));
  await assertFails(getDoc(doc(db('kid2'), 'vinculos/ABCD2345')));
  await assertFails(getDoc(doc(db(null), 'vinculos/ABCD2345')));
});

// ---------------- Respostas ----------------

test('resposta: adulto responde; dados do post conferidos', async () => {
  await criarConta('ana');
  await criarConta('bia');
  await postar('ana', 'p1');
  await assertFails(responder('bia', 'r1', 'p1', 'bia'));
  await assertFails(responder('bia', 'r1', 'p1', 'ana', { texto: 'veja site.com' }));
  await assertSucceeds(responder('bia', 'r1', 'p1', 'ana'));
  await assertSucceeds(getDocs(query(collection(db(null), 'comunidades/mysquad/respostas'),
    where('postId', '==', 'p1'), where('status', '==', 'publicado'), orderBy('criadoEm'))));
});

test('resposta: intervalo de 15 s entre envios', async () => {
  await criarConta('ana');
  await criarConta('bia');
  await postar('ana', 'p1');
  await assertSucceeds(responder('bia', 'r1', 'p1', 'ana'));
  await assertFails(responder('bia', 'r2', 'p1', 'ana'));
});

test('resposta: post com respostas fechadas só o autor responde', async () => {
  await criarConta('ana');
  await criarConta('bia');
  await postar('ana', 'p1', { respostasAbertas: false });
  await env.withSecurityRulesDisabled(async (c) => {
    await updateDoc(doc(c.firestore(), 'contas/ana'), { ultimoEnvio: ANTIGO });
  });
  await assertFails(responder('bia', 'r1', 'p1', 'ana'));
  await assertSucceeds(responder('ana', 'r1', 'p1', 'ana'));
});

// ---------------- Moderação ----------------

test('moderação: remove com registro e aviso ao autor; sem aviso, recusa', async () => {
  await criarConta('ana');
  await postar('ana', 'p1');
  await assertFails(remover('bia', 'mysquad', 'posts', 'p1', 'ana'));
  await assertFails(remover('moderador1', 'mysquad', 'posts', 'p1', 'ana', 'reg0', false));
  await assertSucceeds(remover('moderador1', 'mysquad', 'posts', 'p1', 'ana'));
  await assertFails(getDoc(doc(db(null), 'comunidades/mysquad/posts/p1')));
  await assertSucceeds(getDoc(doc(db('ana'), 'contas/ana/avisos/reg1')));
  await assertSucceeds(updateDoc(doc(db('ana'), 'contas/ana/avisos/reg1'), { lido: true }));
  await assertFails(updateDoc(doc(db('ana'), 'contas/ana/avisos/reg1'), { motivo: 'outro' }));
});

test('moderação: aprova o que estava em análise', async () => {
  await criarConta('ana');
  await postar('ana', 'p1', { texto: 'tem patch?', status: 'em_analise' });
  await assertSucceeds(lote('moderador1', (b, d) => {
    b.set(doc(d, 'registro/reg1'), { tipo: 'aprovacao', autor: 'moderador1', em: serverTimestamp(), alvo: 'comunidades/mysquad/posts/p1', detalhe: null });
    b.update(doc(d, 'comunidades/mysquad/posts/p1'), {
      status: 'publicado',
      moderacao: { acao: 'aprovacao', motivo: 'Pergunta sobre atualização do jogo', regra: '', por: 'moderador1', em: serverTimestamp(), registro: 'reg1' },
    });
  }));
  await assertSucceeds(getDoc(doc(db(null), 'comunidades/mysquad/posts/p1')));
});

test('registro: ninguém altera nem apaga; só a moderação lê', async () => {
  await criarConta('ana');
  await assertFails(getDoc(doc(db('ana'), `registro/aceite-ana-${TERMOS}`)));
  await assertSucceeds(getDoc(doc(db('moderador1'), `registro/aceite-ana-${TERMOS}`)));
  await assertFails(updateDoc(doc(db('moderador1'), `registro/aceite-ana-${TERMOS}`), { detalhe: 'x' }));
  await assertFails(deleteDoc(doc(db('moderador1'), `registro/aceite-ana-${TERMOS}`)));
  await assertFails(setDoc(doc(db('ana'), 'registro/qualquer'), { tipo: 'remocao', autor: 'ana', em: serverTimestamp(), alvo: 'x', detalhe: null }));
});

test('recurso: autor recorre uma vez, dentro do prazo; moderação decide', async () => {
  await criarConta('ana');
  await postar('ana', 'p1');
  await remover('moderador1', 'mysquad', 'posts', 'p1', 'ana');
  const recurso = {
    autor: 'ana', avisoId: 'reg1', jogo: 'mysquad', alvo: 'post', alvoId: 'p1', postId: 'p1',
    texto: 'Não era base real, era a base fictícia do jogo.', criadoEm: serverTimestamp(), status: 'aberto', decisao: null,
  };
  await assertFails(setDoc(doc(db('bia'), 'recursos/bia_reg1'), { ...recurso, autor: 'bia' }));
  await assertSucceeds(setDoc(doc(db('ana'), 'recursos/ana_reg1'), recurso));
  await assertFails(setDoc(doc(db('ana'), 'recursos/ana_reg1'), recurso));
  await assertSucceeds(lote('moderador1', (b, d) => {
    b.set(doc(d, 'registro/reg2'), { tipo: 'restauracao', autor: 'moderador1', em: serverTimestamp(), alvo: 'comunidades/mysquad/posts/p1', detalhe: null });
    b.set(doc(d, 'contas/ana/avisos/reg2'), { tipo: 'restauracao', jogo: 'mysquad', alvo: 'post', alvoId: 'p1', postId: 'p1', trecho: '', motivo: 'Recurso aceito', regra: '', revisao: 'humana', em: serverTimestamp(), prazoRecurso: null, lido: false });
    b.update(doc(d, 'comunidades/mysquad/posts/p1'), { status: 'publicado', moderacao: { acao: 'restauracao', motivo: 'Recurso aceito', regra: '', por: 'moderador1', em: serverTimestamp(), registro: 'reg2' } });
    b.set(doc(d, 'registro/reg3'), { tipo: 'recurso', autor: 'moderador1', em: serverTimestamp(), alvo: 'recursos/ana_reg1', detalhe: 'deferido' });
    b.set(doc(d, 'contas/ana/avisos/reg3'), { tipo: 'recurso', jogo: 'mysquad', alvo: 'post', alvoId: 'p1', postId: 'p1', trecho: '', motivo: 'Recurso aceito: post restaurado', regra: '', revisao: 'humana', em: serverTimestamp(), prazoRecurso: null, lido: false });
    b.update(doc(d, 'recursos/ana_reg1'), { status: 'deferido', decisao: { por: 'moderador1', em: serverTimestamp(), texto: 'Era a base fictícia.', registro: 'reg3' } });
  }));
  await assertSucceeds(getDoc(doc(db(null), 'comunidades/mysquad/posts/p1')));
});

test('banimento: com registro e aviso; conta banida não posta; desbanir', async () => {
  await criarConta('ana');
  const banir = (comAviso) => lote('moderador1', (b, d) => {
    b.set(doc(d, 'registro/ban1'), { tipo: 'banimento', autor: 'moderador1', em: serverTimestamp(), alvo: 'contas/ana', detalhe: null });
    if (comAviso) {
      b.set(doc(d, 'contas/ana/avisos/ban1'), { tipo: 'banimento', jogo: '', alvo: 'conta', alvoId: 'ana', postId: '', trecho: '', motivo: 'Ofensas repetidas', regra: 'Regra 1', revisao: 'humana', em: serverTimestamp(), prazoRecurso: prazo(), lido: false });
    }
    b.update(doc(d, 'contas/ana'), { estado: 'banida', banimento: { motivo: 'Ofensas repetidas', ate: null, por: 'moderador1', em: serverTimestamp(), registro: 'ban1' } });
  });
  await assertFails(banir(false));
  await assertSucceeds(banir(true));
  await assertFails(postar('ana', 'p1'));
  await assertSucceeds(lote('moderador1', (b, d) => {
    b.set(doc(d, 'registro/desban-ban1'), { tipo: 'desbanimento', autor: 'moderador1', em: serverTimestamp(), alvo: 'contas/ana', detalhe: null });
    b.set(doc(d, 'contas/ana/avisos/desban-ban1'), { tipo: 'desbanimento', jogo: '', alvo: 'conta', alvoId: 'ana', postId: '', trecho: '', motivo: 'Fim da suspensão', regra: '', revisao: 'humana', em: serverTimestamp(), prazoRecurso: null, lido: false });
    b.update(doc(d, 'contas/ana'), { estado: 'ativa', banimento: null });
  }));
  await assertSucceeds(postar('ana', 'p1'));
});

// ---------------- Denúncias e exclusão ----------------

test('denúncia: só logado, alvo existente, só a moderação e o denunciante leem', async () => {
  await criarConta('ana');
  await criarConta('bia');
  await postar('ana', 'p1');
  const den = { jogo: 'mysquad', alvo: 'post', alvoId: 'p1', motivo: 'direitos', detalhe: 'link de base', denunciante: 'bia', criadoEm: serverTimestamp(), status: 'aberta', resolucao: null };
  await assertFails(setDoc(doc(db(null), 'denuncias/d1'), den));
  await assertFails(setDoc(doc(db('bia'), 'denuncias/d1'), { ...den, alvoId: 'naoexiste' }));
  await assertSucceeds(setDoc(doc(db('bia'), 'denuncias/d1'), den));
  await assertFails(getDoc(doc(db('ana'), 'denuncias/d1')));
  await assertSucceeds(getDoc(doc(db('bia'), 'denuncias/d1')));
  await assertSucceeds(getDocs(query(collection(db('moderador1'), 'denuncias'), where('status', '==', 'aberta'), orderBy('criadoEm', 'desc'))));
});

test('exclusão: o dono pede, perde o envio e a moderação conclui', async () => {
  await criarConta('ana');
  await assertFails(updateDoc(doc(db('ana'), 'contas/ana'), { estado: 'exclusao_pedida' }));
  await assertSucceeds(lote('ana', (b, d) => {
    b.set(doc(d, 'registro/exclusao-ana'), { tipo: 'exclusao_pedida', autor: 'ana', em: serverTimestamp(), alvo: 'contas/ana', detalhe: null });
    b.update(doc(d, 'contas/ana'), { estado: 'exclusao_pedida' });
  }));
  await assertFails(postar('ana', 'p1'));
  await assertFails(deleteDoc(doc(db('ana'), 'contas/ana')));
  await assertSucceeds(deleteDoc(doc(db('moderador1'), 'contas/ana')));
});

// ---------------- Storage ----------------

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);

test('storage: imagem sobe antes do post; aparece só quando publicado', async () => {
  await criarConta('ana');
  await criarConta('kid', MENOR);
  const meta = { contentType: 'image/png' };
  await assertFails(uploadBytes(ref(st(null), 'comunidade/mysquad/posts/p1/ana/0.png'), PNG, meta));
  await assertFails(uploadBytes(ref(st('bia'), 'comunidade/mysquad/posts/p1/ana/0.png'), PNG, meta));
  await assertFails(uploadBytes(ref(st('kid'), 'comunidade/mysquad/posts/p1/kid/0.png'), PNG, meta));
  await assertFails(uploadBytes(ref(st('ana'), 'comunidade/mysquad/posts/p1/ana/0.png'), PNG, { contentType: 'text/html' }));
  await assertFails(uploadBytes(ref(st('ana'), 'comunidade/mysquad/posts/p1/ana/0.png'), new Uint8Array(2 * 1024 * 1024 + 1), meta));
  await assertFails(uploadBytes(ref(st('ana'), 'comunidade/mysquad/posts/p1/ana/4.png'), PNG, meta));
  await assertSucceeds(uploadBytes(ref(st('ana'), 'comunidade/mysquad/posts/p1/ana/0.png'), PNG, meta));
  await postar('ana', 'p1', { imagens: ['comunidade/mysquad/posts/p1/ana/0.png'] });
  await assertSucceeds(getBytes(ref(st(null), 'comunidade/mysquad/posts/p1/ana/0.png')));
  // Depois do post criado, não sobe mais nada nele.
  await assertFails(uploadBytes(ref(st('ana'), 'comunidade/mysquad/posts/p1/ana/1.png'), PNG, meta));
  await remover('moderador1', 'mysquad', 'posts', 'p1', 'ana');
  await assertFails(getBytes(ref(st(null), 'comunidade/mysquad/posts/p1/ana/0.png')));
  await assertFails(getBytes(ref(st('bia'), 'comunidade/mysquad/posts/p1/ana/0.png')));
  await assertSucceeds(getBytes(ref(st('ana'), 'comunidade/mysquad/posts/p1/ana/0.png')));
  await assertSucceeds(getBytes(ref(st('moderador1'), 'comunidade/mysquad/posts/p1/ana/0.png')));
});

test('storage: imagem de resposta; o responsável do autor do post vê a removida', async () => {
  await criarConta('ana');
  await criarConta('bia');
  await postar('ana', 'p1');
  const meta = { contentType: 'image/webp' };
  await assertSucceeds(uploadBytes(ref(st('bia'), 'comunidade/mysquad/respostas/r1/bia/0.webp'), PNG, meta));
  await assertSucceeds(responder('bia', 'r1', 'p1', 'ana', { imagens: ['comunidade/mysquad/respostas/r1/bia/0.webp'] }));
  await assertSucceeds(getBytes(ref(st(null), 'comunidade/mysquad/respostas/r1/bia/0.webp')));
  await remover('moderador1', 'mysquad', 'respostas', 'r1', 'bia');
  await assertFails(getBytes(ref(st(null), 'comunidade/mysquad/respostas/r1/bia/0.webp')));
  await assertSucceeds(getBytes(ref(st('bia'), 'comunidade/mysquad/respostas/r1/bia/0.webp')));
});

test('moderação desfaz o vínculo (conta do responsável excluída)', async () => {
  await criarConta('kid', MENOR);
  await criarConta('mae');
  await vincular('kid', 'mae');
  const desfazer = (uid) => lote(uid, (b, d) => {
    b.set(doc(d, 'registro/desvinculo-ABCD2345'), { tipo: 'desvinculo', autor: uid, em: serverTimestamp(), alvo: 'contas/kid', detalhe: null });
    b.update(doc(d, 'contas/kid'), {
      responsavel: null, responsavelEmail: null, vinculadoEm: null, vinculoCodigo: null,
      permissoes: { postar: false, responder: false, respostasNosPosts: false },
    });
  });
  await assertSucceeds(desfazer('moderador1'));
  // A moderação não liga um menor a ninguém nem dá permissões.
  await assertFails(updateDoc(doc(db('moderador1'), 'contas/kid'), { permissoes: { postar: true, responder: true, respostasNosPosts: true } }));
});

test('aprovação prévia: a moderação liga, tudo novo vai para análise; ninguém mais mexe', async () => {
  await criarConta('ana');
  await assertFails(setDoc(doc(db('ana'), 'config/comunidade'), { aprovacaoPrevia: true }));
  await assertFails(setDoc(doc(db('moderador1'), 'config/moderacao'), { uids: ['moderador1', 'ana'] }));
  await assertFails(setDoc(doc(db('moderador1'), 'config/comunidade'), { aprovacaoPrevia: true, outro: 1 }));
  await assertSucceeds(setDoc(doc(db('moderador1'), 'config/comunidade'), { aprovacaoPrevia: true }));
  await assertFails(postar('ana', 'p1'));
  await assertSucceeds(postar('ana', 'p1', { status: 'em_analise' }));
  await assertSucceeds(setDoc(doc(db('moderador1'), 'config/comunidade'), { aprovacaoPrevia: false }));
  await env.withSecurityRulesDisabled(async (c) => {
    await updateDoc(doc(c.firestore(), 'contas/ana'), { ultimoEnvio: ANTIGO });
  });
  await assertSucceeds(postar('ana', 'p2'));
});
