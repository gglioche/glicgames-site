// Painel da moderação: /comunidade/moderacao/ (só para os uids em config/moderacao, editado no console).
import {
  collection, query, where, orderBy, limit, getDocs, deleteDoc,
} from 'firebase/firestore/lite';
import { ref, deleteObject } from 'firebase/storage';
import {
  db, storage, doc, getDoc, writeBatch, serverTimestamp, Timestamp, h, limpar, aviso, botao, executar, data,
  imagens, entrar, sair, aoMudarLogin, lerConta, ehMenor, mensagemErro, registrar,
} from './base.js';
import { JOGOS, LIMITES } from './config.js';
import { MOTIVOS_DENUNCIA, REGRAS } from './filtros.js';

const MOTIVO = Object.fromEntries(MOTIVOS_DENUNCIA);
const REGRA = Object.fromEntries(REGRAS);
const ABAS = [['fila', 'Em análise'], ['denuncias', 'Denúncias'], ['recursos', 'Recursos'], ['exclusoes', 'Exclusões'], ['conta', 'Conta']];

export function iniciarModeracao(raiz) {
  const st = { user: null };
  const barra = h('div', { class: 'cm-barra' });
  const conteudo = h('div', { class: 'cm-conteudo' });
  limpar(raiz, barra, conteudo);
  const eu = () => st.user.uid;
  const novoId = () => doc(collection(db, 'registro')).id;
  const prazo = () => Timestamp.fromMillis(Date.now() + LIMITES.prazoRecursoDias * 86400e3);
  const caminho = (it) => `comunidades/${it.jogo}/${it.colecao}/${it.id}`;
  // Toda gravação da moderação passa pelo registro de acesso antes.
  const lote = () => {
    const b = writeBatch(db);
    const commit = b.commit.bind(b);
    b.commit = async () => { await registrar('moderacao'); return commit(); };
    return b;
  };

  aoMudarLogin(async (u) => {
    st.user = u;
    if (!u) {
      const msg = h('div');
      const b = botao('Entrar com Google', () => executar(b, msg, entrar));
      limpar(barra);
      return limpar(conteudo, h('div', { class: 'panel' }, h('p', {}, 'Área da moderação. Entre com a conta Google cadastrada como moderadora.'), b, msg));
    }
    let lista = [];
    try { lista = (await getDoc(doc(db, 'config', 'moderacao'))).data()?.uids || []; } catch (e) { console.error(e); }
    if (!lista.includes(u.uid)) {
      limpar(barra, h('button', { type: 'button', class: 'cm-link', onclick: () => sair() }, 'Sair'));
      return limpar(conteudo, h('div', { class: 'panel' },
        h('p', {}, 'Esta conta não está na lista da moderação.'),
        h('p', { class: 'cm-muted' }, 'Para incluir: Firebase → Firestore → config/moderacao → campo uids (lista), com o identificador abaixo.'),
        h('p', { class: 'cm-codigo' }, u.uid)));
    }
    limpar(barra, h('nav', { class: 'cm-menu' },
      ABAS.map(([id, t]) => h('a', { href: `#${id}`, class: 'cm-nav' }, t)),
      h('button', { type: 'button', class: 'cm-link', onclick: () => sair() }, 'Sair')));
    rota();
  });
  window.addEventListener('hashchange', () => st.user && rota());

  function rota() {
    const [aba, arg] = location.hash.replace(/^#/, '').split('/');
    const telas = { fila: telaFila, denuncias: telaDenuncias, recursos: telaRecursos, exclusoes: telaExclusoes, conta: () => telaConta(arg) };
    (telas[aba] || telaFila)();
  }

  function carregando(titulo) {
    limpar(conteudo, h('h2', {}, titulo), h('p', { class: 'cm-muted' }, 'Carregando...'));
  }

  // ---------- Decisões (cada uma grava registro + aviso ao autor no mesmo lote) ----------

  function trecho(it) {
    return (it.dados.titulo || it.dados.texto || '').slice(0, 200);
  }

  function avisoAutor(b, autor, id, tipo, it, motivo, regra) {
    b.set(doc(db, 'contas', autor, 'avisos', id), {
      tipo, jogo: it?.jogo || '', alvo: it ? (it.colecao === 'posts' ? 'post' : 'resposta') : 'conta',
      alvoId: it ? it.id : autor, postId: it ? (it.colecao === 'posts' ? it.id : it.dados.postId) : '',
      trecho: it ? trecho(it) : '', motivo, regra: regra ? REGRA[regra] || regra : '', revisao: 'humana',
      em: serverTimestamp(), prazoRecurso: ['remocao', 'banimento'].includes(tipo) ? prazo() : null, lido: false,
    });
  }

  function decidir(b, it, novoStatus, motivo, regra) {
    const acao = novoStatus === 'removido' ? 'remocao' : (it.dados.status === 'em_analise' ? 'aprovacao' : 'restauracao');
    const id = novoId();
    b.set(doc(db, 'registro', id), { tipo: acao, autor: eu(), em: serverTimestamp(), alvo: caminho(it), detalhe: motivo });
    if (acao !== 'aprovacao') avisoAutor(b, it.dados.autor, id, acao, it, motivo, regra);
    b.update(doc(db, caminho(it)), {
      status: novoStatus,
      moderacao: { acao, motivo, regra: regra ? REGRA[regra] || regra : '', por: eu(), em: serverTimestamp(), registro: id },
    });
  }

  function banir(b, uid, motivo, regra, dias) {
    const id = novoId();
    b.set(doc(db, 'registro', id), { tipo: 'banimento', autor: eu(), em: serverTimestamp(), alvo: `contas/${uid}`, detalhe: motivo });
    avisoAutor(b, uid, id, 'banimento', null, motivo, regra);
    b.update(doc(db, 'contas', uid), {
      estado: 'banida',
      banimento: { motivo, ate: dias ? Timestamp.fromMillis(Date.now() + dias * 86400e3) : null, por: eu(), em: serverTimestamp(), registro: id },
    });
  }

  function desbanir(b, uid, conta, motivo) {
    const id = `desban-${conta.banimento.registro}`;
    b.set(doc(db, 'registro', id), { tipo: 'desbanimento', autor: eu(), em: serverTimestamp(), alvo: `contas/${uid}`, detalhe: motivo });
    avisoAutor(b, uid, id, 'desbanimento', null, motivo, '');
    b.update(doc(db, 'contas', uid), { estado: 'ativa', banimento: null });
  }

  // Formulário de remoção, com suspensão opcional da conta.
  function formRemover(it, aoTerminar, extra) {
    const motivo = h('input', { maxlength: '500', placeholder: 'Motivo (o autor vê este texto)' });
    const regra = h('select', {}, REGRAS.map(([v, t]) => h('option', { value: v }, t)));
    const suspender = h('input', { type: 'checkbox' });
    const dias = h('select', {}, h('option', { value: '7' }, '7 dias'), h('option', { value: '30' }, '30 dias'), h('option', { value: '0' }, 'Indeterminado'));
    const msg = h('div');
    const ok = botao('Remover', () => {
      const m = motivo.value.trim();
      if (m.length < 3) return aviso(msg, 'Escreva o motivo.');
      executar(ok, msg, async () => {
        const b = lote();
        decidir(b, it, 'removido', m, regra.value);
        if (suspender.checked) {
          const c = await lerConta(it.dados.autor);
          if (c && c.estado !== 'banida') banir(b, it.dados.autor, m, regra.value, Number(dias.value));
        }
        if (extra) extra(b, m);
        await b.commit();
        aoTerminar();
      });
    }, 'button cm-perigo');
    return h('div', { class: 'cm-form cm-decisao' }, motivo, regra,
      h('label', { class: 'cm-check' }, suspender, ' Também suspender a conta: '), dias, msg, ok);
  }

  async function lerItem(jogo, colecao, id) {
    const s = await getDoc(doc(db, 'comunidades', jogo, colecao, id));
    return s.exists() ? { jogo, colecao, id, dados: s.data() } : null;
  }

  function mostrarItem(it) {
    const d = it.dados;
    const link = `/${it.jogo}/comunidade/#post/${it.colecao === 'posts' ? it.id : d.postId}`;
    return h('div', { class: 'cm-item' },
      h('p', { class: 'cm-meta' }, `${JOGOS[it.jogo]} · ${it.colecao === 'posts' ? 'post' : 'resposta'} · ${data(d.criadoEm)} · status: ${d.status}`),
      h('p', { class: 'cm-meta' }, 'Autor: ', h('a', { href: `#conta/${d.autor}` }, d.autorApelido), ` (${d.autor})`,
        d.responsavel ? ' · menor com responsável' : ''),
      d.titulo ? h('strong', {}, d.titulo) : null,
      h('div', { class: 'cm-texto' }, d.texto),
      imagens(d.imagens),
      h('p', {}, h('a', { href: link, target: '_blank' }, 'Abrir na comunidade')),
      d.moderacao ? h('p', { class: 'cm-muted' }, `Última decisão: ${d.moderacao.acao} em ${data(d.moderacao.em)} · ${d.moderacao.motivo}`) : null);
  }

  // ---------- Fila: o que ficou em análise pelas palavras retidas ----------

  async function telaFila() {
    carregando('Em análise');
    const itens = [];
    try {
      for (const jogo of Object.keys(JOGOS)) {
        for (const colecao of ['posts', 'respostas']) {
          const s = await getDocs(query(collection(db, 'comunidades', jogo, colecao), where('status', '==', 'em_analise'), orderBy('criadoEm', 'desc'), limit(50)));
          s.docs.forEach((x) => itens.push({ jogo, colecao, id: x.id, dados: x.data() }));
        }
      }
    } catch (e) {
      return limpar(conteudo, h('h2', {}, 'Em análise'), h('p', { class: 'cm-msg cm-erro' }, mensagemErro(e)));
    }
    itens.sort((a, b) => a.dados.criadoEm.toMillis() - b.dados.criadoEm.toMillis());
    let previa = false;
    try { previa = (await getDoc(doc(db, 'config', 'comunidade'))).data()?.aprovacaoPrevia === true; } catch { previa = false; }
    const msgP = h('div');
    const alternar = botao(previa ? 'Desligar a aprovação prévia' : 'Ligar a aprovação prévia de tudo', () => executar(alternar, msgP, async () => {
      const b = lote();
      b.set(doc(db, 'config', 'comunidade'), { aprovacaoPrevia: !previa });
      b.set(doc(db, 'registro', novoId()), { tipo: 'configuracao', autor: eu(), em: serverTimestamp(), alvo: 'config/comunidade', detalhe: `aprovacaoPrevia: ${!previa}` });
      await b.commit();
      telaFila();
    }), 'button cm-secundario');
    limpar(conteudo, h('h2', {}, `Em análise (${itens.length})`),
      h('p', { class: 'cm-muted' }, 'Textos com palavras de download, contato fora da comunidade, base real e parecidos. Aprove o que estiver dentro das Regras.'),
      h('div', { class: 'panel' }, h('p', {}, previa
        ? 'Aprovação prévia LIGADA: todo post e toda resposta novos esperam a moderação.'
        : 'Aprovação prévia desligada: só o que cita palavras retidas espera a moderação. Ligue em caso de ataque de spam.'), alternar, msgP),
      itens.length ? itens.map((it) => {
        const msg = h('div');
        const aprovar = botao('Aprovar', () => executar(aprovar, msg, async () => {
          const b = lote();
          decidir(b, it, 'publicado', 'Dentro das Regras', '');
          await b.commit();
          telaFila();
        }));
        return h('div', { class: 'panel' }, mostrarItem(it), h('div', { class: 'buttons' }, aprovar), msg, formRemover(it, telaFila));
      }) : h('p', { class: 'cm-muted' }, 'Nada em análise.'));
  }

  // ---------- Denúncias ----------

  async function telaDenuncias() {
    carregando('Denúncias');
    let s;
    try {
      s = await getDocs(query(collection(db, 'denuncias'), where('status', '==', 'aberta'), orderBy('criadoEm', 'desc'), limit(50)));
    } catch (e) {
      return limpar(conteudo, h('h2', {}, 'Denúncias'), h('p', { class: 'cm-msg cm-erro' }, mensagemErro(e)));
    }
    const blocos = [];
    for (const x of s.docs) {
      const den = x.data();
      const it = await lerItem(den.jogo, den.alvo === 'post' ? 'posts' : 'respostas', den.alvoId).catch(() => null);
      const msg = h('div');
      const resolver = (b, status, nota) => b.update(x.ref, { status, resolucao: { por: eu(), em: serverTimestamp(), nota: nota.slice(0, 500) } });
      const nota = h('input', { maxlength: '500', placeholder: 'Nota interna (por que manter)' });
      const manter = botao('Manter o conteúdo', () => executar(manter, msg, async () => {
        const b = lote();
        resolver(b, 'improcedente', nota.value.trim() || 'Dentro das Regras');
        b.set(doc(db, 'registro', novoId()), { tipo: 'denuncia', autor: eu(), em: serverTimestamp(), alvo: `denuncias/${x.id}`, detalhe: `improcedente: ${nota.value.trim()}` });
        await b.commit();
        telaDenuncias();
      }), 'button cm-secundario');
      const jaRemovido = it && it.dados.status === 'removido';
      const fechar = botao('Marcar como resolvida', () => executar(fechar, msg, async () => {
        const b = lote();
        resolver(b, 'procedente', 'Conteúdo já removido');
        await b.commit();
        telaDenuncias();
      }), 'button cm-secundario');
      blocos.push(h('div', { class: `panel ${den.motivo === 'crianca' ? 'cm-urgente' : ''}` },
        h('p', {}, h('strong', {}, MOTIVO[den.motivo] || den.motivo), h('span', { class: 'cm-meta' }, ` · ${data(den.criadoEm)} · denunciante ${den.denunciante}`)),
        den.detalhe ? h('p', {}, `Detalhes: ${den.detalhe}`) : null,
        den.motivo === 'crianca' ? h('div', { class: 'cm-msg cm-erro' },
          h('p', {}, 'Possível risco a criança ou adolescente. Se confirmar: remova (o conteúdo fica guardado, não apague), suspenda a conta e comunique às autoridades (Lei 15.211/2025, art. 27): Polícia Federal ou a Central Nacional de Denúncias da SaferNet, conveniada ao Ministério Público Federal. Perigo imediato: 190.'),
          h('p', {}, 'Guarde os identificadores do autor (uid na tela) e o caminho do conteúdo para entregar às autoridades.')) : null,
        it ? mostrarItem(it) : h('p', { class: 'cm-muted' }, 'O conteúdo não existe mais.'),
        it && !jaRemovido ? formRemover(it, telaDenuncias, (b, m) => resolver(b, 'procedente', m)) : null,
        h('div', { class: 'buttons' }, it && !jaRemovido ? [nota, manter] : fechar), msg));
    }
    limpar(conteudo, h('h2', {}, `Denúncias abertas (${s.size})`),
      h('p', { class: 'cm-muted' }, 'Pela lei, ao ser notificada a plataforma deve tirar logo o conteúdo que viola direitos de crianças e adolescentes e agir sobre conteúdo claramente ilícito. Na dúvida razoável, mantenha e registre o porquê. Avisos de titulares de direitos que chegarem por e-mail entram pela aba Conta ou pelo link do conteúdo.'),
      blocos.length ? blocos : h('p', { class: 'cm-muted' }, 'Nenhuma denúncia aberta.'));
  }

  // ---------- Recursos ----------

  async function telaRecursos() {
    carregando('Recursos');
    let s;
    try {
      s = await getDocs(query(collection(db, 'recursos'), where('status', '==', 'aberto'), orderBy('criadoEm', 'desc'), limit(50)));
    } catch (e) {
      return limpar(conteudo, h('h2', {}, 'Recursos'), h('p', { class: 'cm-msg cm-erro' }, mensagemErro(e)));
    }
    const blocos = [];
    for (const x of s.docs) {
      const r = x.data();
      const av = (await getDoc(doc(db, 'contas', r.autor, 'avisos', r.avisoId)).catch(() => null))?.data();
      const it = r.alvo === 'conta' ? null : await lerItem(r.jogo, r.alvo === 'post' ? 'posts' : 'respostas', r.alvoId).catch(() => null);
      const texto = h('textarea', { rows: '3', maxlength: '2000', placeholder: 'Resposta ao autor (ele vê este texto)' });
      const msg = h('div');
      const responder = (aceitar) => async () => {
        const t = texto.value.trim();
        if (t.length < 3) return aviso(msg, 'Escreva a resposta ao autor.');
        const b = lote();
        if (aceitar) {
          if (av?.tipo === 'banimento') {
            const c = await lerConta(r.autor);
            if (c?.estado === 'banida') desbanir(b, r.autor, c, `Recurso aceito: ${t}`);
          } else if (it && it.dados.status === 'removido') {
            decidir(b, it, 'publicado', `Recurso aceito: ${t}`, '');
          }
        }
        const id = novoId();
        b.set(doc(db, 'registro', id), { tipo: 'recurso', autor: eu(), em: serverTimestamp(), alvo: `recursos/${x.id}`, detalhe: `${aceitar ? 'deferido' : 'indeferido'}: ${t}` });
        avisoAutor(b, r.autor, id, 'recurso', it, `${aceitar ? 'Recurso aceito' : 'Recurso negado'}: ${t}`, '');
        b.update(x.ref, { status: aceitar ? 'deferido' : 'indeferido', decisao: { por: eu(), em: serverTimestamp(), texto: t, registro: id } });
        await b.commit();
        telaRecursos();
      };
      const sim = botao('Aceitar (desfaz a decisão)', () => executar(sim, msg, responder(true)));
      const nao = botao('Negar', () => executar(nao, msg, responder(false)), 'button cm-secundario');
      const venceEm = r.criadoEm ? data(Timestamp.fromMillis(r.criadoEm.toMillis() + 15 * 86400e3)) : '';
      blocos.push(h('div', { class: 'panel' },
        h('p', {}, h('strong', {}, av ? `Recurso contra: ${av.tipo}` : 'Recurso'), h('span', { class: 'cm-meta' }, ` · ${data(r.criadoEm)} · responder até ${venceEm} · autor ${r.autor}`)),
        av ? h('p', {}, `Decisão original: ${av.motivo}${av.regra ? ` (${av.regra})` : ''}`) : null,
        h('p', {}, `Argumento do autor: ${r.texto}`),
        it ? mostrarItem(it) : null,
        texto, h('div', { class: 'buttons' }, sim, nao), msg));
    }
    limpar(conteudo, h('h2', {}, `Recursos abertos (${s.size})`),
      h('p', { class: 'cm-muted' }, 'Prazo proposto para responder: 15 dias. De preferência, quem decide o recurso não é quem tomou a decisão original.'),
      blocos.length ? blocos : h('p', { class: 'cm-muted' }, 'Nenhum recurso aberto.'));
  }

  // ---------- Exclusões pedidas ----------

  async function telaExclusoes() {
    carregando('Exclusões');
    let s;
    try {
      s = await getDocs(query(collection(db, 'contas'), where('estado', '==', 'exclusao_pedida'), limit(50)));
    } catch (e) {
      return limpar(conteudo, h('h2', {}, 'Exclusões'), h('p', { class: 'cm-msg cm-erro' }, mensagemErro(e)));
    }
    limpar(conteudo, h('h2', {}, `Exclusões pedidas (${s.size})`),
      h('p', { class: 'cm-muted' }, 'Prazo informado ao usuário: até 30 dias. Conclua aqui e depois apague o login em Firebase → Authentication → Usuários (busque pelo uid). Conteúdo removido pela moderação fica guardado como prova.'),
      s.size ? s.docs.map((x) => {
        const c = x.data();
        const msg = h('div');
        const concluir = botao('Concluir a exclusão', () => {
          if (!confirm(`Apagar o perfil ${c.apelido} e o conteúdo dele (menos o removido pela moderação)?`)) return;
          executar(concluir, msg, async () => {
            const n = await excluirConta(x.id, c);
            limpar(msg, h('p', { class: 'cm-msg cm-info' }, `Feito: ${n} posts e respostas apagados. Agora apague o login no Firebase Authentication: `, h('strong', {}, x.id)));
            concluir.remove();
          });
        }, 'button cm-perigo');
        return h('div', { class: 'panel' }, h('p', {}, h('strong', {}, c.apelido), ` · ${x.id} · ${ehMenor(c) ? 'menor' : 'adulto'}`), concluir, msg);
      }) : h('p', { class: 'cm-muted' }, 'Nenhum pedido.'));
  }

  async function excluirConta(uid, c) {
    let apagados = 0;
    for (const jogo of Object.keys(JOGOS)) {
      for (const colecao of ['posts', 'respostas']) {
        const s = await getDocs(query(collection(db, 'comunidades', jogo, colecao), where('autor', '==', uid)));
        for (const x of s.docs) {
          if (x.data().status === 'removido') continue;
          await registrar('moderacao', `comunidades/${jogo}/${colecao}/${x.id}`);
          for (const p of x.data().imagens || []) await deleteObject(ref(storage, p)).catch(() => {});
          await deleteDoc(x.ref);
          apagados += 1;
        }
      }
    }
    // Responsável excluído: os menores ligados perdem o vínculo (e as permissões).
    for (const m of c.menores || []) {
      const cm = await lerConta(m).catch(() => null);
      if (!cm || cm.responsavel !== uid) continue;
      const b = lote();
      b.set(doc(db, 'registro', `desvinculo-${cm.vinculoCodigo}`), { tipo: 'desvinculo', autor: eu(), em: serverTimestamp(), alvo: `contas/${m}`, detalhe: 'Conta do responsável excluída' });
      b.update(doc(db, 'contas', m), {
        responsavel: null, responsavelEmail: null, vinculadoEm: null, vinculoCodigo: null,
        permissoes: { postar: false, responder: false, respostasNosPosts: false },
      });
      await b.commit();
    }
    const b = lote();
    b.set(doc(db, 'registro', novoId()), { tipo: 'exclusao_concluida', autor: eu(), em: serverTimestamp(), alvo: `contas/${uid}`, detalhe: `${apagados} itens apagados` });
    b.delete(doc(db, 'contas', uid));
    await b.commit();
    return apagados;
  }

  // ---------- Conta: suspender, encerrar suspensão ----------

  async function telaConta(uidInicial = '') {
    const campo = h('input', { value: uidInicial, placeholder: 'uid da conta', id: 'cm-uid' });
    const resultado = h('div');
    const msg = h('div');
    const buscar = botao('Abrir', () => executar(buscar, msg, () => mostrarConta(campo.value.trim(), resultado)));
    limpar(conteudo, h('h2', {}, 'Conta'), h('div', { class: 'panel cm-form' }, h('label', { for: 'cm-uid' }, 'Identificador (uid)'), campo, buscar, msg), resultado);
    if (uidInicial) mostrarConta(uidInicial, resultado).catch((e) => aviso(msg, mensagemErro(e)));
  }

  async function mostrarConta(uid, caixa) {
    if (!uid) return;
    const c = await lerConta(uid);
    if (!c) return limpar(caixa, h('p', {}, 'Conta não encontrada.'));
    const msg = h('div');
    const partes = [
      h('h3', {}, c.apelido),
      h('p', { class: 'cm-meta' }, `${uid} · ${ehMenor(c) ? 'menor de 18' : 'adulto'} · estado: ${c.estado} · criada em ${data(c.criadaEm)}`),
      c.responsavel ? h('p', {}, `Responsável: ${c.responsavelEmail} (${c.responsavel}) desde ${data(c.vinculadoEm)}`) : null,
      c.banimento ? h('p', {}, `Suspensão: ${c.banimento.motivo} · até ${c.banimento.ate ? data(c.banimento.ate) : 'indeterminado'}`) : null,
    ];
    if (c.estado === 'banida') {
      const motivo = h('input', { maxlength: '500', placeholder: 'Motivo para encerrar a suspensão' });
      const ok = botao('Encerrar a suspensão', () => executar(ok, msg, async () => {
        const b = lote();
        desbanir(b, uid, c, motivo.value.trim() || 'Suspensão encerrada pela moderação');
        await b.commit();
        await mostrarConta(uid, caixa);
      }));
      partes.push(h('div', { class: 'cm-form' }, motivo, ok));
    } else {
      const motivo = h('input', { maxlength: '500', placeholder: 'Motivo (a pessoa vê este texto)' });
      const regra = h('select', {}, REGRAS.map(([v, t]) => h('option', { value: v }, t)));
      const dias = h('select', {}, h('option', { value: '7' }, '7 dias'), h('option', { value: '30' }, '30 dias'), h('option', { value: '0' }, 'Indeterminado'));
      const ok = botao('Suspender a conta', () => {
        const m = motivo.value.trim();
        if (m.length < 3) return aviso(msg, 'Escreva o motivo.');
        executar(ok, msg, async () => {
          const b = lote();
          banir(b, uid, m, regra.value, Number(dias.value));
          await b.commit();
          await mostrarConta(uid, caixa);
        });
      }, 'button cm-perigo');
      partes.push(h('div', { class: 'cm-form' }, motivo, regra, dias, ok));
    }
    partes.push(msg);
    limpar(caixa, h('div', { class: 'panel' }, partes));
  }
}
