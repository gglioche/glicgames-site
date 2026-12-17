# Comunidade dos jogos (glicgames.com.br/<jogo>/comunidade/)

Posts, respostas e imagens por jogo, com Firebase (projeto `glic-games`): login Google (Authentication),
dados no Cloud Firestore e imagens no Cloud Storage. O site continua estático no GitHub Pages; quem protege
os dados são as regras do Firebase, testadas no emulador.

## Situação (16/12/2026)

No ar sem imagens (`IMAGENS = false` em `src/config.js`): o Storage exige o plano Blaze, que ainda não foi ativado.
Firestore: regras e índices publicados pelo Cloud Shell (conta contato@glicgames.com.br), `config/moderacao` com a
conta g.c.glioche@gmail.com do Gabriel. Para ligar as imagens: itens 1, 3, 4 (storage), 5 e 7 abaixo, depois
`IMAGENS = true`, `node construir.mjs` e `python3 ferramentas/gerar_site.py`.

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
- Links permitidos desde 17/12/2026 (viram links clicáveis com `rel="nofollow ugc noopener noreferrer"`, só http e https);
  palavras de download, contato fora da comunidade (inclusive wa.me e t.me) e base real mandam o texto para análise
  (padrões iguais em `src/filtros.js` e nas regras; o teste confere).
- Espera de 60 s entre posts e 15 s entre respostas.
- Menor de 18 só posta e responde com responsável ligado e com a permissão dele; o tempo esgotado bloqueia o envio.
- Remoção, aprovação, suspensão e decisão de recurso só pela moderação e sempre com registro; remoção e suspensão
  só passam se o aviso ao autor for gravado no mesmo lote (Lei 15.211/2025, art. 30).
- `registro/` não é alterado nem apagado pelo site. Denúncia só de quem está logado (art. 29, § 2º).
- Imagens: só JPG, PNG ou WebP até 2 MB, redesenhadas no navegador (sem EXIF), lidas pelo SDK (sem URL pública):
  a imagem de um post removido deixa de abrir na hora e continua guardada.

## Registro de acesso (Marco Civil, art. 15)

Antes de cada gravação (e ao entrar), a página chama `POST https://mysquad.glicgames.com.br/comunidade/registro`
com o token do Firebase. O servidor do MySquad (repositório manager-futebol, `servidor/lib/comunidade.dart`) grava
data e hora UTC, IP, porta (o Caddy repassa em `X-Porta-Origem`), conta, ação e alvo em
`/var/lib/mysquad/comunidade/registros-AAAA-MM.jsonl` (pasta 700, arquivos 600) e apaga cada mês quando passa de 6
meses. Sem o registro aceito, a página não grava. Ordem judicial pedindo dados: procurar o uid do post nesses arquivos;
o e-mail da conta está no Firebase Authentication. Entregar só o que a ordem pede.

Limite (avisar o advogado): quem gravar direto no Firestore, por fora da página, passa sem esse registro; as regras do
Firestore não conseguem exigir uma chamada a outro servidor. Fechar isso pede o App Check ou uma marca gravada pelo
servidor e conferida nas regras.

## Outras defesas

- Campo-isca invisível nos formulários contra robôs.
- Aprovação prévia de tudo (`config/comunidade.aprovacaoPrevia`), ligada e desligada pela moderação na aba Em análise.

## Publicar no Firebase (uma vez; depois, só quando as regras mudarem)

1. Firebase → plano Blaze (Storage exige) com alerta de orçamento.
2. Firestore: criar o banco `(default)` em `southamerica-east1`.
3. Storage: criar o bucket padrão (região sem custo: us-central1, us-east1 ou us-west1) e conferir o nome em `src/config.js`.
4. Regras e índices: `firebase deploy --only firestore,storage --project glic-games` (pelo Cloud Shell) ou colar no console.
5. CORS do bucket (o site lê as imagens com `getBlob`): `gcloud storage buckets update gs://<bucket> --cors-file=cors.json`.
6. Firestore → `config/moderacao` com o campo `uids` (lista) contendo o uid de quem modera (a página da moderação mostra o uid).
7. Chave de navegador do Google Cloud: liberar Cloud Firestore API e Cloud Storage for Firebase API, se estiver limitada por API.

Exclusão concluída pela moderação: depois do botão, apagar o login em Authentication → Usuários (uid).
