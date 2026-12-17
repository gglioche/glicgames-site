// Página da comunidade de um jogo: /<jogo>/comunidade/
import {
  collection, query, where, orderBy, limit, startAfter, getDocs, updateDoc, setDoc,
} from 'firebase/firestore/lite';
import {
  db, doc, getDoc, writeBatch, serverTimestamp, Timestamp, h, limpar, aviso, botao, executar, data, imagens,
  entrar, sair, aoMudarLogin, lerConta, aceitarTermos, formularioCadastro, ehMenor, contaAtiva, pode,
  tempoEsgotado, esperaEnvio, hojeBR, mensagemErro, registrar, isca,
} from './base.js';
import { JOGOS, LIMITES, TERMOS } from './config.js';
import { partesDoTexto, vaiParaAnalise, erroApelido, MOTIVOS_DENUNCIA } from './filtros.js';
import { campoImagens, enviarImagens } from './imagens.js';

// Texto com os endereços clicáveis (abrem em outra aba, sem passar quem indicou e sem dar crédito de busca).
function comLinks(texto) {
  return partesDoTexto(texto).map((p) => (p.link
    ? h('a', { href: p.link, target: '_blank', rel: 'nofollow ugc noopener noreferrer' }, p.texto)
    : p.texto));
}

const ROTULO_STATUS = { em_analise: 'Em análise', removido: 'Removido pela moderação', apagado: 'Apagado' };
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function codigoVinculo() {
  const n = crypto.getRandomValues(new Uint8Array(8));
  return [...n].map((x) => ALFABETO[x % 32]).join('');
}

export function iniciarComunidade(raiz) {
  const jogo = raiz.dataset.jogo;
  const nomeJogo = JOGOS[jogo];
  const st = { user: null, conta: null, pronto: false, naoLidos: 0, aprovacaoPrevia: false };
  const barra = h('div', { class: 'cm-barra' });
  const faixa = h('div', { class: 'cm-faixa' });
  const conteudo = h('div', { class: 'cm-conteudo', 'aria-live': 'polite' });
  limpar(raiz, barra, faixa, conteudo);

  const uid = () => st.user?.uid;
  const colPosts = () => collection(db, 'comunidades', jogo, 'posts');
  const colRespostas = () => collection(db, 'comunidades', jogo, 'respostas');

  async function recarregarConta() {
    st.conta = st.user ? await lerConta(st.user.uid) : null;
    if (st.user) {
      try {
        st.aprovacaoPrevia = (await getDoc(doc(db, 'config', 'comunidade'))).data()?.aprovacaoPrevia === true;
      } catch { st.aprovacaoPrevia = false; }
    }
    if (st.conta) {
      try {
        const s = await getDocs(query(collection(db, 'contas', st.user.uid, 'avisos'), where('lido', '==', false), limit(20)));
        st.naoLidos = s.size;
      } catch { st.naoLidos = 0; }
    }
  }

  aoMudarLogin(async (u) => {
    st.user = u;
    try {
      await recarregarConta();
    } catch (e) {
      console.error(e);
      st.conta = null;
    }
    st.pronto = true;
    desenhar();
  });
  window.addEventListener('hashchange', () => rota());

  // Tempo de uso do menor logado (o responsável vê e pode limitar). Conta só com a página visível.
  setInterval(async () => {
    const c = st.conta;
    if (!c || !ehMenor(c) || document.visibilityState !== 'visible' || tempoEsgotado(c)) return;
    const hoje = hojeBR();
    const uso = { dia: hoje, minutos: (c.uso?.dia === hoje ? c.uso.minutos : 0) + 1 };
    try {
      await updateDoc(doc(db, 'contas', uid()), { uso });
      c.uso = uso;
      if (tempoEsgotado(c)) desenhar();
    } catch (e) { console.error(e); }
  }, 60000);

  function desenhar() {
    desenharBarra();
    desenharFaixa();
    rota();
  }

  function desenharBarra() {
    if (!st.pronto) return limpar(barra, h('span', { class: 'cm-muted' }, 'Carregando...'));
    if (!st.user) {
      const msg = h('div');
      const b = botao('Entrar com Google', () => executar(b, msg, entrar));
      return limpar(barra, h('span', { class: 'cm-muted' }, 'Para ler não precisa de conta. Para postar, entre com a conta Google.'), b, msg);
    }
    const itens = [h('a', { href: '#', class: 'cm-nav' }, 'Posts')];
    if (st.conta) {
      itens.push(h('a', { href: '#meus', class: 'cm-nav' }, 'Meus posts'));
      itens.push(h('a', { href: '#avisos', class: 'cm-nav' }, st.naoLidos ? `Avisos (${st.naoLidos})` : 'Avisos'));
      itens.push(h('a', { href: '#conta', class: 'cm-nav' }, st.conta.apelido));
    }
    itens.push(h('button', { type: 'button', class: 'cm-link', onclick: () => sair() }, 'Sair'));
    limpar(barra, h('nav', { class: 'cm-menu', 'aria-label': 'Comunidade' }, itens));
  }

  function desenharFaixa() {
    limpar(faixa);
    const c = st.conta;
    if (!st.user) return;
    if (!c) {
      faixa.append(formularioCadastro(uid(), async () => { await recarregarConta(); desenhar(); }));
      return;
    }
    if (c.estado === 'exclusao_pedida') {
      faixa.append(h('p', { class: 'cm-msg cm-info' }, 'Você pediu a exclusão da conta da comunidade. A conta está bloqueada e será apagada em até 30 dias.'));
      return;
    }
    if (c.estado === 'banida' && !contaAtiva(c)) {
      const ate = c.banimento?.ate ? `até ${data(c.banimento.ate)}` : 'por tempo indeterminado';
      faixa.append(h('p', { class: 'cm-msg cm-erro' }, `Conta suspensa ${ate}. Motivo: ${c.banimento?.motivo || ''}. Em Avisos você vê a decisão e pode recorrer.`));
      return;
    }
    if (c.aceite?.versao !== TERMOS) {
      const msg = h('div');
      const b = botao('Li e aceito', () => executar(b, msg, async () => { await aceitarTermos(uid()); await recarregarConta(); desenhar(); }));
      faixa.append(h('div', { class: 'panel' },
        h('p', {}, 'Os Termos de Uso e as Regras da Comunidade mudaram. Para continuar postando, leia e aceite a nova versão: ',
          h('a', { href: '/comunidade/termos', target: '_blank' }, 'Termos'), ' e ',
          h('a', { href: '/comunidade/regras', target: '_blank' }, 'Regras'), '.'), b, msg));
      return;
    }
    if (ehMenor(c)) {
      if (tempoEsgotado(c)) {
        faixa.append(h('p', { class: 'cm-msg cm-info' }, 'O tempo de hoje na comunidade acabou (limite definido pelo seu responsável). Volte amanhã.'));
      } else if (!c.responsavel) {
        faixa.append(h('p', { class: 'cm-msg cm-info' }, 'Você pode ler a comunidade. Para postar e responder, um pai, mãe ou responsável precisa autorizar: gere o código em ',
          h('a', { href: '#conta' }, 'Conta'), '.'));
      } else if (!c.permissoes?.postar && !c.permissoes?.responder) {
        faixa.append(h('p', { class: 'cm-msg cm-info' }, 'Seu responsável ainda não liberou postar nem responder.'));
      }
    }
  }

  function rota() {
    if (!st.pronto) return limpar(conteudo);
    const c = st.conta;
    if (c && ehMenor(c) && tempoEsgotado(c)) return limpar(conteudo);
    const hash = location.hash.replace(/^#/, '');
    if (hash.startsWith('post/')) return telaPost(hash.slice(5));
    if (hash === 'novo') return telaNovo();
    if (hash === 'meus' && c) return telaLista(true);
    if (hash === 'avisos' && c) return telaAvisos();
    if (hash === 'conta' && c) return telaConta();
    return telaLista(false);
  }

  // ---------- Lista ----------

  function cartao(id, p) {
    const trecho = p.texto.length > 220 ? `${p.texto.slice(0, 220)}...` : p.texto;
    return h('a', { class: 'cm-cartao', href: `#post/${id}` },
      h('strong', { class: 'cm-titulo' }, p.titulo),
      h('span', { class: 'cm-meta' }, `${p.autorApelido} · ${data(p.criadoEm)}`,
        p.imagens?.length ? ` · ${p.imagens.length} ${p.imagens.length > 1 ? 'imagens' : 'imagem'}` : '',
        p.status !== 'publicado' ? h('span', { class: 'tag' }, ROTULO_STATUS[p.status] || p.status) : null),
      h('span', { class: 'cm-trecho' }, trecho));
  }

  function telaLista(meus) {
    const lista = h('div', { class: 'cm-lista' });
    const msg = h('div');
    let cursor = null;
    const mais = botao('Carregar mais', () => executar(mais, msg, carregar), 'button cm-secundario');
    mais.hidden = true;
    const topo = [];
    if (st.conta && pode(st.conta, 'postar')) topo.push(h('a', { class: 'button', href: '#novo' }, 'Novo post'));
    limpar(conteudo, h('div', { class: 'cm-topo' }, h('h2', {}, meus ? 'Meus posts' : `Posts da comunidade do ${nomeJogo}`), ...topo), lista, msg, mais);

    async function carregar() {
      const filtros = meus
        ? [where('autor', '==', uid()), orderBy('criadoEm', 'desc')]
        : [where('status', '==', 'publicado'), orderBy('criadoEm', 'desc')];
      const s = await getDocs(query(colPosts(), ...filtros, ...(cursor ? [startAfter(cursor)] : []), limit(LIMITES.porPagina)));
      for (const d of s.docs) lista.append(cartao(d.id, d.data()));
      cursor = s.docs.at(-1) || cursor;
      mais.hidden = s.size < LIMITES.porPagina;
      if (!lista.children.length) {
        lista.append(h('p', { class: 'cm-muted' }, meus ? 'Você ainda não postou.' : 'Nenhum post ainda. Que tal começar?'));
      }
    }
    carregar().catch((e) => { console.error(e); aviso(msg, mensagemErro(e)); });
  }

  // ---------- Novo post ----------

  function contadorTexto(campo, max) {
    const cont = h('span', { class: 'cm-contador' }, `0/${max}`);
    campo.addEventListener('input', () => { cont.textContent = `${campo.value.length}/${max}`; });
    return cont;
  }

  function verificador(campos, caixa) {
    const atualizar = () => {
      const t = campos.map((c) => c.value).join('\n');
      if (vaiParaAnalise(t)) aviso(caixa, 'Este texto vai para análise da moderação antes de aparecer (cita download, contato fora da comunidade, base com dados reais ou parecido).', 'info');
      else aviso(caixa, '');
    };
    campos.forEach((c) => c.addEventListener('input', atualizar));
    return atualizar;
  }

  function telaNovo() {
    const c = st.conta;
    if (!st.user) {
      return limpar(conteudo, h('p', {}, 'Entre com a conta Google para postar.'));
    }
    if (!c || !pode(c, 'postar')) {
      return limpar(conteudo, h('p', {}, 'Sua conta ainda não pode postar. Veja o aviso no topo da página.'), h('a', { href: '#' }, 'Voltar'));
    }
    const titulo = h('input', { id: 'cm-titulo', maxlength: String(LIMITES.tituloMax), required: true });
    const texto = h('textarea', { id: 'cm-texto', rows: '8', maxlength: String(LIMITES.textoMax), required: true });
    const filtro = h('div');
    verificador([titulo, texto], filtro);
    const menor = ehMenor(c);
    const podeAbrir = !menor || c.permissoes?.respostasNosPosts;
    const respostas = h('input', { type: 'checkbox', id: 'cm-respostas', checked: podeAbrir, disabled: !podeAbrir });
    const anexos = campoImagens(LIMITES.imagensPost, h);
    const campoIsca = isca();
    const msg = h('div');
    const enviar = h('button', { type: 'submit', class: 'button' }, 'Publicar');
    const form = h('form', { class: 'panel cm-form', novalidate: true },
      h('h2', {}, 'Novo post'),
      h('p', { class: 'cm-muted' }, 'Antes de postar, leia as ', h('a', { href: '/comunidade/regras', target: '_blank' }, 'Regras'),
        '. Pode colocar links. Não indique onde baixar arquivos nem poste dados pessoais ou conteúdo de terceiros sem autorização (como bases com nomes ou imagens reais).'),
      h('label', { for: 'cm-titulo' }, 'Título'), titulo, contadorTexto(titulo, LIMITES.tituloMax),
      h('label', { for: 'cm-texto' }, 'Texto'), texto, contadorTexto(texto, LIMITES.textoMax),
      filtro, anexos.el,
      h('label', { class: 'cm-check' }, respostas, podeAbrir ? ' Permitir respostas' : ' Respostas fechadas (definido pelo seu responsável)'),
      st.aprovacaoPrevia ? h('p', { class: 'cm-msg cm-info' }, 'Neste momento a moderação aprova os posts antes de aparecerem.') : null,
      campoIsca, msg, h('div', { class: 'buttons' }, enviar, h('a', { href: '#', class: 'button cm-secundario' }, 'Cancelar')));
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (campoIsca.value) return;
      const t = titulo.value.trim();
      const x = texto.value.trim();
      if (t.length < 3) return aviso(msg, 'O título precisa de pelo menos 3 caracteres.');
      if (!x) return aviso(msg, 'Escreva o texto do post.');
      const espera = esperaEnvio(c, LIMITES.intervaloPost);
      if (espera) return aviso(msg, `Aguarde ${espera} segundos para postar de novo.`);
      executar(enviar, msg, async () => {
        const ref = doc(colPosts());
        await registrar('post', `${jogo}/posts/${ref.id}`);
        const caminhos = await enviarImagens(jogo, 'posts', ref.id, uid(), anexos.lista);
        const b = writeBatch(db);
        b.set(ref, {
          autor: uid(), autorApelido: c.apelido, titulo: t, texto: x, imagens: caminhos, criadoEm: serverTimestamp(),
          status: vaiParaAnalise(`${t}\n${x}`) || st.aprovacaoPrevia ? 'em_analise' : 'publicado', responsavel: c.responsavel || null,
          respostasAbertas: respostas.checked && !!podeAbrir, moderacao: null, apagadoEm: null,
        });
        b.update(doc(db, 'contas', uid()), { ultimoEnvio: serverTimestamp() });
        await b.commit();
        anexos.limpar();
        await recarregarConta();
        location.hash = `#post/${ref.id}`;
      });
    });
    limpar(conteudo, form);
    titulo.focus();
  }

  // ---------- Post e respostas ----------

  async function telaPost(id) {
    limpar(conteudo, h('p', { class: 'cm-muted' }, 'Carregando...'));
    let p;
    try {
      const s = await getDoc(doc(colPosts(), id));
      if (!s.exists()) throw new Error('nao-existe');
      p = s.data();
    } catch {
      return limpar(conteudo, h('p', {}, 'Post não encontrado ou removido.'), h('a', { href: '#' }, 'Voltar para os posts'));
    }
    const msg = h('div');
    const acoes = [];
    const meu = p.autor === uid();
    if (st.conta && !meu && p.status === 'publicado') acoes.push(botao('Denunciar', () => denunciar('post', id), 'cm-link'));
    if (meu && ['publicado', 'em_analise'].includes(p.status)) {
      const b = botao('Apagar', () => {
        if (!confirm('Apagar este post? Ele sai da comunidade.')) return;
        executar(b, msg, async () => {
          await registrar('apagar', `${jogo}/posts/${id}`);
          await updateDoc(doc(colPosts(), id), { status: 'apagado', apagadoEm: serverTimestamp() });
          location.hash = '#meus';
        });
      }, 'cm-link');
      acoes.push(b);
      if (p.respostasAbertas) {
        const f = botao('Fechar respostas', () => executar(f, msg, async () => {
          await registrar('perfil', `${jogo}/posts/${id}`);
          await updateDoc(doc(colPosts(), id), { respostasAbertas: false });
          telaPost(id);
        }), 'cm-link');
        acoes.push(f);
      }
    }
    const respostas = h('div', { class: 'cm-respostas' });
    limpar(conteudo,
      h('p', {}, h('a', { href: '#' }, '← Posts')),
      h('article', { class: 'panel cm-post' },
        h('h2', {}, p.titulo),
        h('p', { class: 'cm-meta' }, `${p.autorApelido} · ${data(p.criadoEm)}`,
          p.status !== 'publicado' ? h('span', { class: 'tag' }, ROTULO_STATUS[p.status] || p.status) : null),
        p.status === 'removido' && p.moderacao ? h('p', { class: 'cm-msg cm-erro' }, `Removido pela moderação. Motivo: ${p.moderacao.motivo}`) : null,
        p.status === 'em_analise' ? h('p', { class: 'cm-msg cm-info' }, 'Só você vê este post até a moderação aprovar.') : null,
        h('div', { class: 'cm-texto' }, comLinks(p.texto)),
        imagens(p.imagens),
        h('div', { class: 'cm-acoes' }, acoes), msg),
      h('h3', {}, 'Respostas'), respostas);
    carregarRespostas(id, p, respostas);
  }

  async function carregarRespostas(postId, p, caixa) {
    const lista = h('div', { class: 'cm-lista' });
    limpar(caixa, lista);
    try {
      const pedidos = [getDocs(query(colRespostas(), where('postId', '==', postId), where('status', '==', 'publicado'), orderBy('criadoEm'), limit(200)))];
      if (uid()) pedidos.push(getDocs(query(colRespostas(), where('postId', '==', postId), where('autor', '==', uid()))));
      const resultados = await Promise.all(pedidos);
      const porId = new Map();
      for (const s of resultados) for (const d of s.docs) porId.set(d.id, d.data());
      const todas = [...porId.entries()].filter(([, r]) => r.status !== 'apagado')
        .sort((a, b) => (a[1].criadoEm?.toMillis() || 0) - (b[1].criadoEm?.toMillis() || 0));
      if (!todas.length) lista.append(h('p', { class: 'cm-muted' }, 'Nenhuma resposta ainda.'));
      for (const [id, r] of todas) lista.append(resposta(id, r, postId, p, caixa));
    } catch (e) {
      console.error(e);
      lista.append(h('p', { class: 'cm-msg cm-erro' }, mensagemErro(e)));
    }
    caixa.append(formularioResposta(postId, p, caixa));
  }

  function resposta(id, r, postId, p, caixa) {
    const msg = h('div');
    const acoes = [];
    if (st.conta && r.autor !== uid() && r.status === 'publicado') acoes.push(botao('Denunciar', () => denunciar('resposta', id), 'cm-link'));
    if (r.autor === uid() && ['publicado', 'em_analise'].includes(r.status)) {
      const b = botao('Apagar', () => {
        if (!confirm('Apagar esta resposta?')) return;
        executar(b, msg, async () => {
          await registrar('apagar', `${jogo}/respostas/${id}`);
          await updateDoc(doc(colRespostas(), id), { status: 'apagado', apagadoEm: serverTimestamp() });
          carregarRespostas(postId, p, caixa);
        });
      }, 'cm-link');
      acoes.push(b);
    }
    return h('div', { class: 'cm-resposta' },
      h('p', { class: 'cm-meta' }, `${r.autorApelido} · ${data(r.criadoEm)}`,
        r.status !== 'publicado' ? h('span', { class: 'tag' }, ROTULO_STATUS[r.status] || r.status) : null),
      h('div', { class: 'cm-texto' }, comLinks(r.texto)), imagens(r.imagens), h('div', { class: 'cm-acoes' }, acoes), msg);
  }

  function formularioResposta(postId, p, caixa) {
    const c = st.conta;
    if (!st.user) return h('p', { class: 'cm-muted' }, 'Entre com a conta Google para responder.');
    if (!c) return h('p', { class: 'cm-muted' }, 'Crie seu perfil no topo da página para responder.');
    if (p.status !== 'publicado') return null;
    if (!p.respostasAbertas && p.autor !== uid()) return h('p', { class: 'cm-muted' }, 'As respostas deste post estão fechadas.');
    if (!pode(c, 'responder')) return h('p', { class: 'cm-muted' }, 'Sua conta ainda não pode responder. Veja o aviso no topo da página.');
    const texto = h('textarea', { id: 'cm-resposta', rows: '4', maxlength: String(LIMITES.respostaMax) });
    const filtro = h('div');
    verificador([texto], filtro);
    const anexos = campoImagens(LIMITES.imagensResposta, h);
    const campoIsca = isca();
    const msg = h('div');
    const enviar = h('button', { type: 'submit', class: 'button' }, 'Responder');
    const form = h('form', { class: 'panel cm-form', novalidate: true },
      h('label', { for: 'cm-resposta' }, 'Sua resposta'), texto, contadorTexto(texto, LIMITES.respostaMax), filtro, anexos.el, campoIsca, msg, enviar);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (campoIsca.value) return;
      const x = texto.value.trim();
      if (!x) return aviso(msg, 'Escreva a resposta.');
      const espera = esperaEnvio(st.conta, LIMITES.intervaloResposta);
      if (espera) return aviso(msg, `Aguarde ${espera} segundos para enviar de novo.`);
      executar(enviar, msg, async () => {
        const ref = doc(colRespostas());
        await registrar('resposta', `${jogo}/respostas/${ref.id}`);
        const caminhos = await enviarImagens(jogo, 'respostas', ref.id, uid(), anexos.lista);
        const b = writeBatch(db);
        b.set(ref, {
          postId, autor: uid(), autorApelido: st.conta.apelido, texto: x, imagens: caminhos, criadoEm: serverTimestamp(),
          status: vaiParaAnalise(x) || st.aprovacaoPrevia ? 'em_analise' : 'publicado', autorDoPost: p.autor,
          responsavel: st.conta.responsavel || null, responsavelDoPost: p.responsavel || null, moderacao: null, apagadoEm: null,
        });
        b.update(doc(db, 'contas', uid()), { ultimoEnvio: serverTimestamp() });
        await b.commit();
        anexos.limpar();
        await recarregarConta();
        carregarRespostas(postId, p, caixa);
      });
    });
    return form;
  }

  // ---------- Denúncia ----------

  function denunciar(alvo, alvoId) {
    const motivos = MOTIVOS_DENUNCIA.map(([v, t], i) => h('label', { class: 'cm-check' },
      h('input', { type: 'radio', name: 'cm-motivo', value: v, checked: i === 0 }), ` ${t}`));
    const detalhe = h('textarea', { rows: '3', maxlength: '1000', id: 'cm-detalhe' });
    const msg = h('div');
    const enviar = h('button', { type: 'submit', class: 'button' }, 'Enviar denúncia');
    const fechar = h('button', { type: 'button', class: 'button cm-secundario' }, 'Cancelar');
    const dialogo = h('dialog', { class: 'cm-dialogo' });
    const form = h('form', { class: 'cm-form', novalidate: true },
      h('h3', {}, alvo === 'post' ? 'Denunciar post' : 'Denunciar resposta'),
      h('fieldset', {}, h('legend', {}, 'Motivo'), motivos),
      h('label', { for: 'cm-detalhe' }, 'Detalhes (opcional)'), detalhe,
      h('p', { class: 'cm-muted' }, 'A moderação analisa e decide. Quem foi denunciado não fica sabendo quem denunciou. Em perigo imediato, ligue 190. Violação contra criança ou adolescente também pode ser denunciada no Disque 100.'),
      msg, h('div', { class: 'buttons' }, enviar, fechar));
    dialogo.append(form);
    fechar.addEventListener('click', () => { dialogo.close(); dialogo.remove(); });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const motivo = form.querySelector('input[name="cm-motivo"]:checked')?.value;
      executar(enviar, msg, async () => {
        const ref = doc(collection(db, 'denuncias'));
        await registrar('denuncia', `denuncias/${ref.id}`);
        await setDoc(ref, {
          jogo, alvo, alvoId, motivo, detalhe: detalhe.value.trim(), denunciante: uid(), criadoEm: serverTimestamp(),
          status: 'aberta', resolucao: null,
        });
        limpar(form, h('h3', {}, 'Denúncia enviada'), h('p', {}, 'Obrigado. A moderação vai analisar.'),
          botao('Fechar', () => { dialogo.close(); dialogo.remove(); }));
      });
    });
    document.body.append(dialogo);
    dialogo.showModal();
  }

  // ---------- Avisos e recursos ----------

  async function telaAvisos() {
    limpar(conteudo, h('p', { class: 'cm-muted' }, 'Carregando...'));
    const lista = h('div', { class: 'cm-lista' });
    try {
      const [s, rec] = await Promise.all([
        getDocs(query(collection(db, 'contas', uid(), 'avisos'), orderBy('em', 'desc'), limit(50))),
        getDocs(query(collection(db, 'recursos'), where('autor', '==', uid()))),
      ]);
      const recursos = new Map(rec.docs.map((d) => [d.data().avisoId, d.data()]));
      if (!s.size) lista.append(h('p', { class: 'cm-muted' }, 'Nenhum aviso.'));
      for (const d of s.docs) {
        lista.append(cartaoAviso(d.id, d.data(), recursos.get(d.id)));
        if (!d.data().lido) updateDoc(d.ref, { lido: true }).catch(() => {});
      }
      st.naoLidos = 0;
      desenharBarra();
    } catch (e) {
      console.error(e);
      lista.append(h('p', { class: 'cm-msg cm-erro' }, mensagemErro(e)));
    }
    limpar(conteudo, h('h2', {}, 'Avisos da moderação'),
      h('p', { class: 'cm-muted' }, 'Toda decisão sobre o seu conteúdo ou a sua conta aparece aqui, com o motivo. As decisões são revisadas por uma pessoa. Você pode recorrer de remoções e suspensões no prazo indicado; respondemos em até 15 dias.'),
      lista);
  }

  const TITULO_AVISO = {
    remocao: 'Conteúdo removido', restauracao: 'Conteúdo restaurado', banimento: 'Conta suspensa',
    desbanimento: 'Suspensão encerrada', recurso: 'Resposta ao seu recurso',
  };

  function cartaoAviso(id, a, recurso) {
    const partes = [
      h('strong', {}, TITULO_AVISO[a.tipo] || a.tipo), h('span', { class: 'cm-meta' }, data(a.em)),
      a.trecho ? h('p', {}, `Conteúdo: "${a.trecho}"`) : null,
      h('p', {}, `Motivo: ${a.motivo}`),
      a.regra ? h('p', {}, `Regra: ${a.regra}`) : null,
      h('p', { class: 'cm-muted' }, 'Análise feita por uma pessoa da moderação.'),
    ];
    if (a.alvo !== 'conta' && a.postId && a.jogo === jogo && a.tipo !== 'remocao') partes.push(h('a', { href: `#post/${a.postId}` }, 'Ver o post'));
    if (recurso) {
      const situacao = { aberto: 'em análise', deferido: 'aceito', indeferido: 'negado' }[recurso.status];
      partes.push(h('p', { class: 'cm-msg cm-info' }, `Recurso enviado em ${data(recurso.criadoEm)}: ${situacao}.`,
        recurso.decisao ? ` ${recurso.decisao.texto}` : ''));
    } else if (['remocao', 'banimento'].includes(a.tipo) && a.prazoRecurso && a.prazoRecurso.toMillis() > Date.now()) {
      partes.push(formularioRecurso(id, a));
    }
    return h('div', { class: 'panel cm-aviso' }, partes);
  }

  function formularioRecurso(avisoId, a) {
    const texto = h('textarea', { rows: '4', maxlength: '2000', id: `cm-rec-${avisoId}` });
    const msg = h('div');
    const enviar = h('button', { type: 'submit', class: 'button' }, 'Enviar recurso');
    const form = h('form', { class: 'cm-form', novalidate: true },
      h('label', { for: `cm-rec-${avisoId}` }, `Recorrer até ${data(a.prazoRecurso)}: explique por que a decisão deve mudar`), texto, msg, enviar);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const t = texto.value.trim();
      if (t.length < 10) return aviso(msg, 'Explique em pelo menos 10 caracteres.');
      executar(enviar, msg, async () => {
        await registrar('recurso', `recursos/${uid()}_${avisoId}`);
        await setDoc(doc(db, 'recursos', `${uid()}_${avisoId}`), {
          autor: uid(), avisoId, jogo: a.jogo, alvo: a.alvo, alvoId: a.alvoId, postId: a.postId, texto: t,
          criadoEm: serverTimestamp(), status: 'aberto', decisao: null,
        });
        telaAvisos();
      });
    });
    return form;
  }

  // ---------- Conta ----------

  function telaConta() {
    const c = st.conta;
    const partes = [h('h2', {}, 'Sua conta na comunidade')];
    // Apelido.
    const apelido = h('input', { id: 'cm-novo-apelido', value: c.apelido, maxlength: '20' });
    const msgA = h('div');
    const salvarA = h('button', { type: 'submit', class: 'button' }, 'Salvar apelido');
    const formA = h('form', { class: 'panel cm-form', novalidate: true },
      h('label', { for: 'cm-novo-apelido' }, 'Apelido (posts antigos continuam com o apelido da época)'), apelido, msgA, salvarA);
    formA.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const a = apelido.value.trim();
      const erro = erroApelido(a);
      if (erro) return aviso(msgA, erro);
      executar(salvarA, msgA, async () => {
        await registrar('perfil', `contas/${uid()}`);
        await updateDoc(doc(db, 'contas', uid()), { apelido: a });
        await recarregarConta();
        desenhar();
      });
    });
    partes.push(formA);
    // Menor: vínculo com o responsável.
    if (ehMenor(c)) partes.push(painelVinculo(c));
    // Exclusão.
    const msgE = h('div');
    const excluir = botao('Excluir minha conta da comunidade', () => {
      if (!confirm('Excluir a conta da comunidade? Você não poderá mais postar com ela, e seus posts e respostas serão apagados em até 30 dias.')) return;
      executar(excluir, msgE, async () => {
        await registrar('exclusao', `contas/${uid()}`);
        const b = writeBatch(db);
        b.set(doc(db, 'registro', `exclusao-${uid()}`), { tipo: 'exclusao_pedida', autor: uid(), em: serverTimestamp(), alvo: `contas/${uid()}`, detalhe: 'Pedido pelo titular' });
        b.update(doc(db, 'contas', uid()), { estado: 'exclusao_pedida' });
        await b.commit();
        await recarregarConta();
        desenhar();
      });
    }, 'button cm-perigo');
    if (c.estado === 'ativa') {
      partes.push(h('div', { class: 'panel' }, h('h3', {}, 'Excluir a conta'),
        h('p', {}, 'Apaga o perfil, os posts e as respostas em até 30 dias. Conteúdo removido pela moderação e os registros de aceite e de moderação ficam guardados pelo prazo da lei. Isto não apaga a conta dos jogos: para isso, veja a página de exclusão de cada jogo.'),
        excluir, msgE));
    }
    limpar(conteudo, partes);
  }

  function painelVinculo(c) {
    const caixa = h('div', { class: 'panel' }, h('h3', {}, 'Responsável'));
    const msg = h('div');
    if (c.responsavel) {
      const p = c.permissoes || {};
      caixa.append(
        h('p', {}, 'Sua conta está ligada a um responsável. Ele pode ver o que você posta, quem respondeu e o tempo de uso.'),
        h('ul', {},
          h('li', {}, `Postar: ${p.postar ? 'liberado' : 'bloqueado'}`),
          h('li', {}, `Responder: ${p.responder ? 'liberado' : 'bloqueado'}`),
          h('li', {}, `Respostas nos seus posts: ${p.respostasNosPosts ? 'liberadas' : 'fechadas'}`),
          h('li', {}, `Limite por dia: ${c.limiteMinutos ? `${c.limiteMinutos} minutos` : 'sem limite'}`)));
      const desfazer = botao('Desfazer o vínculo', () => {
        if (!confirm('Desfazer o vínculo? Você perde a permissão de postar e responder até um responsável autorizar de novo.')) return;
        executar(desfazer, msg, async () => {
          await registrar('desvinculo', `contas/${uid()}`);
          const b = writeBatch(db);
          b.set(doc(db, 'registro', `desvinculo-${c.vinculoCodigo}`), { tipo: 'desvinculo', autor: uid(), em: serverTimestamp(), alvo: `contas/${uid()}`, detalhe: 'Pelo menor' });
          b.update(doc(db, 'contas', uid()), {
            responsavel: null, responsavelEmail: null, vinculadoEm: null, vinculoCodigo: null,
            permissoes: { postar: false, responder: false, respostasNosPosts: false },
          });
          await b.commit();
          await recarregarConta();
          desenhar();
        });
      }, 'button cm-secundario');
      caixa.append(desfazer, msg);
      return caixa;
    }
    const resultado = h('div');
    const gerar = botao('Gerar código para o responsável', () => executar(gerar, msg, async () => {
      const codigo = codigoVinculo();
      await registrar('codigo', `vinculos/${codigo}`);
      await setDoc(doc(db, 'vinculos', codigo), { menor: uid(), apelido: c.apelido, criadoEm: serverTimestamp(), usadoPor: null, usadoEm: null });
      limpar(resultado,
        h('p', { class: 'cm-codigo' }, codigo),
        h('p', {}, 'Peça ao seu pai, mãe ou responsável para abrir ', h('a', { href: '/comunidade/responsavel/', target: '_blank' }, 'glicgames.com.br/comunidade/responsavel'),
          ', entrar com a conta Google dele e digitar este código. Vale por 24 horas. Não passe o código para mais ninguém.'));
    }));
    caixa.append(
      h('p', {}, 'Como você tem menos de 18 anos, um pai, mãe ou responsável precisa ligar a conta dele à sua para você postar e responder. Ele escolhe o que fica liberado e pode limitar o tempo por dia.'),
      gerar, resultado, msg);
    return caixa;
  }
}
