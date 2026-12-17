# glicgames.com.br

Site da Glic Games: início, página de cada jogo, Termos de Uso, Políticas de Privacidade e suporte.
Publicado pelo GitHub Pages a partir da pasta `docs/` (domínio em `docs/CNAME`).

- Gerar: `python3 ferramentas/gerar_site.py` (precisa do Pillow) e enviar `docs/` junto com as fontes.
- Jogos e textos da página: lista `JOGOS` em `ferramentas/gerar_site.py`.
- Textos legais de cada jogo: `fontes/legal/<jogo>/{privacidade,termos}.md`, exportados pelo repositório do jogo
  (Battle World: `python3 tools/legal/exportar_para_site.py <este repositório>/fontes/legal/battle-world`).
  Mudou o texto no app: exportar de novo e publicar o site.
- Imagens: `fontes/imagens/` (logo e ícone da Glic Games, capas dos jogos).
- Comunidade de cada jogo, painel do responsável e moderação: `comunidade/README.md` (Firebase; textos em `fontes/comunidade/`).
