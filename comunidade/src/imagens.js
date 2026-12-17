// Imagens: o navegador redesenha a foto antes de enviar. Isso tira os dados escondidos do arquivo
// (EXIF: localização, aparelho, data) e reduz o tamanho. Só imagem; nada de outros arquivos.
import { ref, uploadBytes } from 'firebase/storage';
import { storage, EMULADOR } from './base.js';
import { LIMITES, IMAGENS } from './config.js';

// Nos testes com o emulador, ?imagens liga as imagens mesmo com IMAGENS desligado.
export const imagensLigadas = IMAGENS || (EMULADOR && new URLSearchParams(location.search).has('imagens'));

const LADO_MAX = 1600;

function paraBlob(canvas, tipo, qualidade) {
  return new Promise((ok) => canvas.toBlob(ok, tipo, qualidade));
}

export async function prepararImagem(arquivo) {
  if (!arquivo.type.startsWith('image/')) throw new Error('Só é possível anexar imagens (JPG, PNG ou WebP).');
  if (arquivo.size > 20 * 1024 * 1024) throw new Error('Imagem muito grande (máximo de 20 MB antes da redução).');
  let bmp;
  try {
    bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Este navegador não abriu a imagem. Use JPG, PNG ou WebP.');
  }
  let lado = LADO_MAX;
  for (let tentativa = 0; tentativa < 4; tentativa += 1) {
    const escala = Math.min(1, lado / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * escala));
    const alt = Math.max(1, Math.round(bmp.height * escala));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = alt;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, alt);
    ctx.drawImage(bmp, 0, 0, w, alt);
    let blob = await paraBlob(canvas, 'image/webp', 0.82);
    let ext = 'webp';
    if (!blob || blob.type !== 'image/webp') {
      blob = await paraBlob(canvas, 'image/jpeg', 0.85);
      ext = 'jpg';
    }
    if (blob && blob.size <= LIMITES.imagemBytes) {
      bmp.close();
      return { blob, ext, tipo: blob.type, previa: URL.createObjectURL(blob) };
    }
    lado = Math.round(lado * 0.7);
  }
  bmp.close();
  throw new Error('Não deu para reduzir a imagem abaixo de 2 MB.');
}

// Envia as imagens para comunidade/<jogo>/<posts|respostas>/<id>/<uid>/<n>.<ext> e devolve os caminhos.
export async function enviarImagens(jogo, colecao, id, uid, preparadas) {
  const caminhos = [];
  for (const [i, p] of preparadas.entries()) {
    const caminho = `comunidade/${jogo}/${colecao}/${id}/${uid}/${i}.${p.ext}`;
    await uploadBytes(ref(storage, caminho), p.blob, { contentType: p.tipo });
    caminhos.push(caminho);
  }
  return caminhos;
}

// Campo de anexos com prévia e botão para tirar cada imagem.
export function campoImagens(max, h) {
  const lista = [];
  if (!imagensLigadas) return { el: null, lista, limpar() {} };
  const previas = h('div', { class: 'cm-previas' });
  const erro = h('p', { class: 'cm-msg cm-erro', hidden: true, role: 'alert' });
  const entrada = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: max > 1, class: 'cm-arquivo' });
  const rotulo = h('label', { class: 'button cm-secundario' }, entrada, `Anexar imagem (até ${max})`);
  function desenhar() {
    previas.replaceChildren(...lista.map((p, i) => h('figure', {},
      h('img', { src: p.previa, alt: `Imagem ${i + 1}` }),
      h('button', { type: 'button', class: 'cm-link', onclick: () => { URL.revokeObjectURL(p.previa); lista.splice(i, 1); desenhar(); } }, 'Tirar'))));
    rotulo.hidden = lista.length >= max;
  }
  entrada.addEventListener('change', async () => {
    erro.hidden = true;
    for (const arquivo of [...entrada.files]) {
      if (lista.length >= max) break;
      try {
        lista.push(await prepararImagem(arquivo));
      } catch (e) {
        erro.textContent = e.message;
        erro.hidden = false;
      }
    }
    entrada.value = '';
    desenhar();
  });
  return {
    el: h('div', { class: 'cm-anexos' }, rotulo, previas, erro),
    lista,
    limpar() { lista.forEach((p) => URL.revokeObjectURL(p.previa)); lista.length = 0; desenhar(); },
  };
}
