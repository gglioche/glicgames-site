// Filtros de texto da Comunidade. Os padrões são os mesmos do firestore.rules (o teste confere):
// o site avisa antes de enviar e as regras do Firebase recusam ou retêm do mesmo jeito. Links são permitidos desde
// 17/12/2026; os de contato fora da comunidade (wa.me, t.me, discord etc.) e de download vão para análise.

export const PADRAO_RETIDO =
  'bases? rea(l|is)|patch|download|baixar|baixe|mediafire|mega[.]nz|torrent|brasfoot|[.]apk|apk mod|mod apk|pirat|whats|wa[.]me/|zap zap|telegram|t[.]me/|discord|instagram|tiktok|facebook|snapchat|meu n[uú]mero|pix([^a-z]|$)|[0-9]{2}[^0-9]{0,2}9[ .-]?[0-9]{4}[ .-]?[0-9]{4}';

export const PADRAO_APELIDO = '[A-Za-zÀ-ÖØ-öø-ÿ0-9_. -]{3,20}';
export const PADRAO_APELIDO_RESERVADO = 'glic|moderad|admin|suporte|oficial|staff|equipe';

const retido = new RegExp(PADRAO_RETIDO, 'is');
const apelido = new RegExp('^(' + PADRAO_APELIDO + ')$');
const reservado = new RegExp(PADRAO_APELIDO_RESERVADO, 'i');

// Links (17/12/2026, pedido do Gabriel: "é para permitir publicar links"): o texto vira pedaços, e os endereços
// http(s) e www. viram links clicáveis. Só http e https; o fim de frase (ponto, vírgula, parêntese) fica de fora.
const enderecos = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;

export function partesDoTexto(texto) {
  const partes = [];
  let ultimo = 0;
  for (const m of String(texto).matchAll(enderecos)) {
    let bruto = m[0];
    // Tira a pontuação do fim; o ')' só sai se não fecha um '(' do próprio endereço.
    while (/[.,;:!?)\]}'"]$/.test(bruto)) {
      if (bruto.endsWith(')') && bruto.split('(').length > bruto.split(')').length - 1) break;
      bruto = bruto.slice(0, -1);
    }
    const href = /^www\./i.test(bruto) ? `https://${bruto}` : bruto;
    let url = null;
    try { url = new URL(href); } catch { url = null; }
    if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:') || !url.hostname.includes('.')) continue;
    if (m.index > ultimo) partes.push({ texto: texto.slice(ultimo, m.index) });
    partes.push({ link: url.href, texto: bruto });
    ultimo = m.index + bruto.length;
  }
  if (ultimo < texto.length) partes.push({ texto: texto.slice(ultimo) });
  return partes;
}

export function vaiParaAnalise(texto) {
  return retido.test(texto);
}

// Devolve a mensagem de erro do apelido, ou '' se estiver certo.
export function erroApelido(valor) {
  if (valor !== valor.trim()) return 'Tire os espaços do começo e do fim.';
  if (!apelido.test(valor)) return 'De 3 a 20 caracteres: letras, números, espaço, ponto, hífen ou sublinhado.';
  if (reservado.test(valor)) return 'Esse apelido não pode ser usado (parece de alguém da equipe).';
  return '';
}

export const MOTIVOS_DENUNCIA = [
  ['direitos', 'Viola direitos de alguém (direitos autorais, marca, imagem, base com dados reais)'],
  ['link', 'Indica onde baixar arquivos ou conteúdo proibido'],
  ['ofensa', 'Ofensa, ameaça, assédio ou discriminação'],
  ['sexual', 'Conteúdo sexual, violento ou impróprio'],
  ['crianca', 'Risco a criança ou adolescente (aliciamento, exploração, contato suspeito)'],
  ['dados', 'Expõe dados pessoais'],
  ['golpe', 'Golpe, fraude ou propaganda'],
  ['outro', 'Outro motivo'],
];

// Regras da Comunidade citadas nas decisões de moderação (texto em fontes/comunidade/regras.md).
export const REGRAS = [
  ['1', 'Regra 1: respeito'],
  ['2', 'Regra 2: nada de conteúdo sexual, violento ou impróprio'],
  ['3', 'Regra 3: dados pessoais'],
  ['4', 'Regra 4: direitos de terceiros e base com dados reais'],
  ['5', 'Regra 5: links, arquivos e contato fora da comunidade'],
  ['6', 'Regra 6: golpe, propaganda e spam'],
  ['7', 'Regra 7: proteção de crianças e adolescentes'],
  ['8', 'Regra 8: conduta da conta (contas falsas, burlar punição)'],
  ['lei', 'Ordem judicial ou exigência legal'],
];
