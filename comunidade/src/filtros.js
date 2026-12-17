// Filtros de texto da Comunidade. Os padrões são os mesmos do firestore.rules (o teste confere):
// o site avisa antes de enviar e as regras do Firebase recusam ou retêm do mesmo jeito.

export const PADRAO_LINK =
  'https?:|www[.]|[a-z0-9-]+[.](com|net|org|br|io|gg|me|xyz|ly|co|app|dev|info|site|online|link|to|cc|tk|ru|cn|be|us|tv|so|sh|nz|ws|biz|vip|top|club|store|shop|page|cloud|live|fun|space|website|click|download|zip|mov|gl|pw|ml|ga|cf)([^a-z0-9]|$)';

export const PADRAO_RETIDO =
  'bases? rea(l|is)|patch|download|baixar|baixe|mediafire|mega[.]nz|torrent|brasfoot|[.]apk|apk mod|mod apk|pirat|whats|zap zap|telegram|discord|instagram|tiktok|facebook|snapchat|meu n[uú]mero|pix([^a-z]|$)|[0-9]{2}[^0-9]{0,2}9[ .-]?[0-9]{4}[ .-]?[0-9]{4}';

export const PADRAO_APELIDO = '[A-Za-zÀ-ÖØ-öø-ÿ0-9_. -]{3,20}';
export const PADRAO_APELIDO_RESERVADO = 'glic|moderad|admin|suporte|oficial|staff|equipe';

const link = new RegExp(PADRAO_LINK, 'is');
const retido = new RegExp(PADRAO_RETIDO, 'is');
const apelido = new RegExp('^(' + PADRAO_APELIDO + ')$');
const reservado = new RegExp(PADRAO_APELIDO_RESERVADO, 'i');

export function temLink(texto) {
  return link.test(texto);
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
