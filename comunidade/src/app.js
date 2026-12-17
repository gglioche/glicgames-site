// Ponto de entrada da Comunidade: cada página do site diz qual tela abrir em data-pagina.
import { iniciarComunidade } from './comunidade.js';
import { iniciarResponsavel } from './responsavel.js';
import { iniciarModeracao } from './moderacao.js';

const raiz = document.getElementById('comunidade');
if (raiz) {
  const telas = { comunidade: iniciarComunidade, responsavel: iniciarResponsavel, moderacao: iniciarModeracao };
  (telas[raiz.dataset.pagina] || iniciarComunidade)(raiz);
}
