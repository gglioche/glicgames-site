// Painel do responsável: /comunidade/responsavel/ (Lei 15.211/2025, arts. 17, 18 e 24).
import { collection, query, where, orderBy, limit, getDocs, updateDoc } from 'firebase/firestore/lite';
import {
  db, auth, doc, getDoc, writeBatch, serverTimestamp, h, limpar, aviso, botao, executar, data,
  entrar, sair, aoMudarLogin, lerConta, aceitarTermos, formularioCadastro, ehMenor, contaAtiva, hojeBR, idadeMeses,
  registrar,
} from './base.js';
import { JOGOS, TERMOS } from './config.js';

const LIMITES_DIA = [0, 15, 30, 45, 60, 90, 120, 180];
const STATUS = { publicado: 'publicado', em_analise: 'em análise', removido: 'removido pela moderação', apagado: 'apagado' };

export function iniciarResponsavel(raiz) {
  const st = { user: null, conta: null };
  const barra = h('div', { class: 'cm-barra' });
  const conteudo = h('div', { class: 'cm-conteudo' });
  limpar(raiz, barra, conteudo);

  aoMudarLogin(async (u) => {
    st.user = u;
    try { st.conta = u ? await lerConta(u.uid) : null; } catch (e) { console.error(e); st.conta = null; }
    desenhar();
  });

  async function recarregar() {
    st.conta = await lerConta(st.user.uid);
    desenhar();
  }

  function desenhar() {
    if (!st.user) {
      const msg = h('div');
      const b = botao('Entrar com Google', () => executar(b, msg, entrar));
      limpar(barra);
      return limpar(conteudo, h('div', { class: 'panel' },
        h('p', {}, 'Entre com a sua conta Google (a do adulto responsável). Depois, digite o código que o menor gerou em Conta, na comunidade do jogo.'), b, msg));
    }
    limpar(barra, h('nav', { class: 'cm-menu' }, h('span', { class: 'cm-muted' }, auth.currentUser?.email || ''),
      h('button', { type: 'button', class: 'cm-link', onclick: () => sair() }, 'Sair')));
    const c = st.conta;
    if (!c) {
      return limpar(conteudo, formularioCadastro(st.user.uid, recarregar, { soAdulto: true }));
    }
    if (ehMenor(c)) {
      return limpar(conteudo, h('p', { class: 'cm-msg cm-erro' }, 'Esta conta é de menor de 18 anos. O painel do responsável é só para adultos.'));
    }
    if (c.aceite?.versao !== TERMOS) {
      const msg = h('div');
      const b = botao('Li e aceito', () => executar(b, msg, async () => { await aceitarTermos(st.user.uid); await recarregar(); }));
      return limpar(conteudo, h('div', { class: 'panel' }, h('p', {}, 'Os Termos e as Regras da Comunidade mudaram. Leia e aceite para continuar: ',
        h('a', { href: '/comunidade/termos', target: '_blank' }, 'Termos'), ' e ', h('a', { href: '/comunidade/regras', target: '_blank' }, 'Regras'), '.'), b, msg));
    }
    if (!contaAtiva(c)) {
      return limpar(conteudo, h('p', { class: 'cm-msg cm-erro' }, 'Esta conta está suspensa ou com exclusão pedida.'));
    }
    const menores = h('div');
    limpar(conteudo, formularioVinculo(), h('h2', {}, 'Menores ligados à sua conta'), menores);
    desenharMenores(menores);
  }

  // ---------- Vincular ----------

  function formularioVinculo() {
    const codigo = h('input', { id: 'cm-codigo', maxlength: '8', autocomplete: 'off', class: 'cm-maiusculas' });
    const msg = h('div');
    const procurar = h('button', { type: 'submit', class: 'button' }, 'Continuar');
    const passo2 = h('div');
    const form = h('form', { class: 'panel cm-form', novalidate: true },
      h('h2', {}, 'Ligar a conta de um menor'),
      h('label', { for: 'cm-codigo' }, 'Código de 8 letras e números gerado pelo menor'), codigo, msg, procurar, passo2);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const cod = codigo.value.trim().toUpperCase();
      if (!/^[A-HJ-NP-Z2-9]{8}$/.test(cod)) return aviso(msg, 'Confira o código: 8 caracteres, sem as letras I e O.');
      executar(procurar, msg, async () => {
        const s = await getDoc(doc(db, 'vinculos', cod)).catch(() => null);
        if (!s || !s.exists()) return aviso(msg, 'Código não encontrado.');
        const v = s.data();
        if (v.usadoPor) return aviso(msg, 'Este código já foi usado. Peça um código novo.');
        if (v.criadoEm.toMillis() + 24 * 3600e3 < Date.now()) return aviso(msg, 'Este código venceu. Peça um código novo.');
        limpar(passo2, confirmarVinculo(cod, v));
      });
    });
    return form;
  }

  function permissoesCampos(p = {}, limite = 0, prefixo = 'n') {
    const postar = h('input', { type: 'checkbox', id: `${prefixo}-postar`, checked: !!p.postar });
    const responder = h('input', { type: 'checkbox', id: `${prefixo}-responder`, checked: !!p.responder });
    const abertas = h('input', { type: 'checkbox', id: `${prefixo}-abertas`, checked: !!p.respostasNosPosts });
    const lim = h('select', { id: `${prefixo}-limite` }, LIMITES_DIA.map((m) => h('option', { value: String(m), selected: m === limite ? true : false }, m ? `${m} minutos por dia` : 'Sem limite de tempo')));
    lim.value = String(limite);
    return {
      el: h('fieldset', { class: 'cm-permissoes' }, h('legend', {}, 'O que fica liberado'),
        h('label', { class: 'cm-check' }, postar, ' Criar posts'),
        h('label', { class: 'cm-check' }, responder, ' Responder posts'),
        h('label', { class: 'cm-check' }, abertas, ' Outras pessoas podem responder aos posts dele'),
        h('label', { for: `${prefixo}-limite` }, 'Tempo na comunidade (com a conta logada)'), lim),
      valor: () => ({
        permissoes: { postar: postar.checked, responder: responder.checked, respostasNosPosts: abertas.checked },
        limiteMinutos: Number(lim.value),
      }),
    };
  }

  function confirmarVinculo(cod, v) {
    const campos = permissoesCampos({}, 60, 'novo');
    const declaro = h('input', { type: 'checkbox', id: 'cm-declaro' });
    const msg = h('div');
    const ligar = h('button', { type: 'button', class: 'button' }, 'Ligar as contas');
    ligar.addEventListener('click', () => {
      if (!declaro.checked) return aviso(msg, 'Confirme que você é pai, mãe ou responsável legal.');
      executar(ligar, msg, async () => {
        const eu = st.user.uid;
        const { permissoes, limiteMinutos } = campos.valor();
        await registrar('vinculo', `contas/${v.menor}`);
        const b = writeBatch(db);
        b.update(doc(db, 'vinculos', cod), { usadoPor: eu, usadoEm: serverTimestamp() });
        b.update(doc(db, 'contas', v.menor), {
          responsavel: eu, responsavelEmail: st.user.email, vinculadoEm: serverTimestamp(), vinculoCodigo: cod,
          permissoes, limiteMinutos,
        });
        b.set(doc(db, 'registro', `vinculo-${cod}`), {
          tipo: 'vinculo', autor: eu, em: serverTimestamp(), alvo: `contas/${v.menor}`,
          detalhe: `Responsável ${st.user.email} declarou ser pai, mãe ou responsável legal`,
        });
        b.update(doc(db, 'contas', eu), { menores: [...new Set([...(st.conta.menores || []), v.menor])].slice(0, 10) });
        await b.commit();
        await recarregar();
      });
    });
    return h('div', { class: 'cm-passo' },
      h('p', {}, 'Conta encontrada: ', h('strong', {}, v.apelido)),
      campos.el,
      h('label', { class: 'cm-check' }, declaro, ' Declaro que sou pai, mãe ou responsável legal por esta pessoa e que li os ',
        h('a', { href: '/comunidade/termos', target: '_blank' }, 'Termos'), ' e o ',
        h('a', { href: '/comunidade/responsaveis', target: '_blank' }, 'guia para responsáveis'), '.'),
      msg, ligar);
  }

  // ---------- Menores ligados ----------

  async function desenharMenores(caixa) {
    const uids = st.conta.menores || [];
    if (!uids.length) return limpar(caixa, h('p', { class: 'cm-muted' }, 'Nenhum menor ligado ainda.'));
    limpar(caixa, h('p', { class: 'cm-muted' }, 'Carregando...'));
    const atividade = await carregarAtividade().catch((e) => { console.error(e); return null; });
    const cartoes = [];
    for (const u of uids) {
      const c = await lerConta(u).catch(() => null);
      if (!c || c.responsavel !== st.user.uid) {
        cartoes.push(h('div', { class: 'panel' }, h('p', {}, 'Uma conta que estava ligada não está mais (o vínculo foi desfeito ou a conta foi excluída).'),
          botao('Tirar da lista', async () => {
            await updateDoc(doc(db, 'contas', st.user.uid), { menores: uids.filter((x) => x !== u) });
            await recarregar();
          }, 'button cm-secundario')));
        continue;
      }
      cartoes.push(await cartaoMenor(c, atividade));
    }
    limpar(caixa, cartoes);
  }

  // Posts e respostas dos menores ligados e respostas que outras pessoas deixaram nos posts deles.
  async function carregarAtividade() {
    const eu = st.user.uid;
    const r = { posts: [], respostas: [], recebidas: [] };
    for (const jogo of Object.keys(JOGOS)) {
      const [p, rs, rc] = await Promise.all([
        getDocs(query(collection(db, 'comunidades', jogo, 'posts'), where('responsavel', '==', eu), orderBy('criadoEm', 'desc'), limit(50))),
        getDocs(query(collection(db, 'comunidades', jogo, 'respostas'), where('responsavel', '==', eu), orderBy('criadoEm', 'desc'), limit(50))),
        getDocs(query(collection(db, 'comunidades', jogo, 'respostas'), where('responsavelDoPost', '==', eu), orderBy('criadoEm', 'desc'), limit(50))),
      ]);
      p.docs.forEach((d) => r.posts.push({ jogo, id: d.id, ...d.data() }));
      rs.docs.forEach((d) => r.respostas.push({ jogo, id: d.id, ...d.data() }));
      rc.docs.forEach((d) => r.recebidas.push({ jogo, id: d.id, ...d.data() }));
    }
    return r;
  }

  function linhaConteudo(x, titulo) {
    return h('li', {},
      h('a', { href: `/${x.jogo}/comunidade/#post/${x.postId || x.id}`, target: '_blank' }, titulo),
      h('span', { class: 'cm-meta' }, ` · ${JOGOS[x.jogo]} · ${data(x.criadoEm)} · ${STATUS[x.status] || x.status}`));
  }

  async function cartaoMenor(c, atividade) {
    const u = c.id;
    const campos = permissoesCampos(c.permissoes, c.limiteMinutos, `m-${u}`);
    const msg = h('div');
    const salvar = botao('Salvar', () => executar(salvar, msg, async () => {
      await registrar('permissoes', `contas/${u}`);
      await updateDoc(doc(db, 'contas', u), campos.valor());
      aviso(msg, 'Salvo.', 'info');
    }));
    const usoHoje = c.uso?.dia === hojeBR() ? c.uso.minutos : 0;
    const anos = Math.floor(idadeMeses(c.nascimento) / 12);
    const posts = atividade ? atividade.posts.filter((x) => x.autor === u) : [];
    const respostas = atividade ? atividade.respostas.filter((x) => x.autor === u) : [];
    const recebidas = atividade ? atividade.recebidas.filter((x) => x.autorDoPost === u) : [];
    let avisos = [];
    try {
      const s = await getDocs(query(collection(db, 'contas', u, 'avisos'), orderBy('em', 'desc'), limit(20)));
      avisos = s.docs.map((d) => d.data());
    } catch (e) { console.error(e); }

    const desfazer = botao('Desfazer o vínculo', () => {
      if (!confirm(`Desfazer o vínculo com ${c.apelido}? A conta perde a permissão de postar e responder.`)) return;
      executar(desfazer, msg, async () => {
        await registrar('desvinculo', `contas/${u}`);
        const b = writeBatch(db);
        b.set(doc(db, 'registro', `desvinculo-${c.vinculoCodigo}`), { tipo: 'desvinculo', autor: st.user.uid, em: serverTimestamp(), alvo: `contas/${u}`, detalhe: 'Pelo responsável' });
        b.update(doc(db, 'contas', u), {
          responsavel: null, responsavelEmail: null, vinculadoEm: null, vinculoCodigo: null,
          permissoes: { postar: false, responder: false, respostasNosPosts: false },
        });
        b.update(doc(db, 'contas', st.user.uid), { menores: (st.conta.menores || []).filter((x) => x !== u) });
        await b.commit();
        await recarregar();
      });
    }, 'button cm-secundario');
    const excluir = botao('Pedir a exclusão da conta', () => {
      if (!confirm(`Pedir a exclusão da conta de ${c.apelido} na comunidade? A conta fica bloqueada na hora; posts e respostas são apagados em até 30 dias.`)) return;
      executar(excluir, msg, async () => {
        await registrar('exclusao', `contas/${u}`);
        const b = writeBatch(db);
        b.set(doc(db, 'registro', `exclusao-${u}`), { tipo: 'exclusao_pedida', autor: st.user.uid, em: serverTimestamp(), alvo: `contas/${u}`, detalhe: 'Pedido pelo responsável' });
        b.update(doc(db, 'contas', u), { estado: 'exclusao_pedida' });
        await b.commit();
        await recarregar();
      });
    }, 'button cm-perigo');

    const fechaveis = posts.filter((x) => x.respostasAbertas && x.status === 'publicado');
    return h('div', { class: 'panel cm-menor' },
      h('h3', {}, c.apelido),
      h('p', { class: 'cm-meta' }, `${anos} anos · ligada desde ${data(c.vinculadoEm)}${c.estado === 'exclusao_pedida' ? ' · exclusão pedida' : ''}`),
      h('p', {}, `Tempo hoje com a conta logada: ${usoHoje} min${c.limiteMinutos ? ` de ${c.limiteMinutos}` : ''}.`),
      campos.el, salvar, msg,
      h('h4', {}, `Posts (${posts.length})`),
      posts.length ? h('ul', {}, posts.map((x) => linhaConteudo(x, x.titulo))) : h('p', { class: 'cm-muted' }, 'Nenhum.'),
      fechaveis.length ? botao('Fechar as respostas de todos os posts dele', async (ev) => {
        await executar(ev.target, msg, async () => {
          await registrar('permissoes', `contas/${u}`);
          for (const x of fechaveis) await updateDoc(doc(db, 'comunidades', x.jogo, 'posts', x.id), { respostasAbertas: false });
          aviso(msg, 'Respostas fechadas.', 'info');
        });
      }, 'button cm-secundario') : null,
      h('h4', {}, `Respostas que ele escreveu (${respostas.length})`),
      respostas.length ? h('ul', {}, respostas.map((x) => linhaConteudo(x, x.texto.slice(0, 80)))) : h('p', { class: 'cm-muted' }, 'Nenhuma.'),
      h('h4', {}, `Quem respondeu aos posts dele (${recebidas.length})`),
      recebidas.length ? h('ul', {}, recebidas.map((x) => linhaConteudo(x, `${x.autorApelido}: ${x.texto.slice(0, 80)}`))) : h('p', { class: 'cm-muted' }, 'Ninguém.'),
      h('h4', {}, 'Avisos da moderação'),
      avisos.length ? h('ul', {}, avisos.map((a) => h('li', {}, `${data(a.em)}: ${a.tipo} · ${a.motivo}`))) : h('p', { class: 'cm-muted' }, 'Nenhum.'),
      h('div', { class: 'buttons' }, desfazer, c.estado === 'ativa' ? excluir : null),
      h('p', { class: 'cm-muted' }, 'Para denunciar algo, use o botão Denunciar no post ou escreva para contato@glicgames.com.br.'));
  }

}
