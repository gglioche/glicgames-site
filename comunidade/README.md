# Comunidade dos jogos (glicgames.com.br/<jogo>/comunidade/)

Posts, respostas e imagens por jogo, com Firebase (projeto `glic-games`): login Google (Authentication),
dados no Cloud Firestore e imagens no Cloud Storage. O site continua estático no GitHub Pages; quem protege
os dados são as regras do Firebase, testadas no emulador.

## Páginas

- `/mysquad/comunidade/` e `/battle-world/comunidade/`: posts, respostas, denúncia, avisos, recurso e conta.
- `/comunidade/responsavel/`: painel do pai, mãe ou responsável (vínculo por código, permissões, limite diário, atividade).
- `/comunidade/moderacao/`: fila em análise, denúncias, recursos, exclusões e suspensão de contas.
- `/comunidade/{regras,termos,privacidade,denunciar,responsaveis}`: textos em `fontes/comunidade/*.md`
  (rascunhos; revisão jurídica pendente, anotada no topo de cada arquivo).

## Arquivos

- `firestore.rules`, `storage.rules`, `firestore.indexes.json`, `cors.json`, `firebase.json`.
- `src/`: JavaScript (Firebase Web SDK). `node construir.mjs` gera `../fontes/comunidade/app.js`, que o
  `ferramentas/gerar_site.py` copia para o site.
- `testes/regras.test.mjs`: regras no emulador (`./testar.sh`, precisa de Java 25 ou mais).
- `testes/navegador.e2e.mjs`: ponta a ponta no Chrome sem tela contra os emuladores (`./testar-navegador.sh`).

## Proteções (o que as regras garantem)

- Ler é público só para o que está publicado; data de nascimento, vínculo e uso só para o titular, o responsável e a moderação.
- Links bloqueados; palavras de download, contato fora da comunidade e base real mandam o texto para análise
  (padrões iguais em `src/filtros.js` e nas regras; o teste confere).
- Espera de 60 s entre posts e 15 s entre respostas.
- Menor de 18 só posta e responde com responsável ligado e com a permissão dele; o tempo esgotado bloqueia o envio.
- Remoção, aprovação, suspensão e decisão de recurso só pela moderação e sempre com registro; remoção e suspensão
  só passam se o aviso ao autor for gravado no mesmo lote (Lei 15.211/2025, art. 30).
- `registro/` não é alterado nem apagado pelo site. Denúncia só de quem está logado (art. 29, § 2º).
- Imagens: só JPG, PNG ou WebP até 2 MB, redesenhadas no navegador (sem EXIF), lidas pelo SDK (sem URL pública):
  a imagem de um post removido deixa de abrir na hora e continua guardada.

## Publicar no Firebase (uma vez; depois, só quando as regras mudarem)

1. Firebase → plano Blaze (Storage exige) com alerta de orçamento.
2. Firestore: criar o banco `(default)` em `southamerica-east1`.
3. Storage: criar o bucket padrão (região sem custo: us-central1, us-east1 ou us-west1) e conferir o nome em `src/config.js`.
4. Regras e índices: `firebase deploy --only firestore,storage --project glic-games` (pelo Cloud Shell) ou colar no console.
5. CORS do bucket (o site lê as imagens com `getBlob`): `gcloud storage buckets update gs://<bucket> --cors-file=cors.json`.
6. Firestore → `config/moderacao` com o campo `uids` (lista) contendo o uid de quem modera (a página da moderação mostra o uid).
7. Chave de navegador do Google Cloud: liberar Cloud Firestore API e Cloud Storage for Firebase API, se estiver limitada por API.

Exclusão concluída pela moderação: depois do botão, apagar o login em Authentication → Usuários (uid).
