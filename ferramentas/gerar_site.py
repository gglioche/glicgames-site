"""Gera o site da Glic Games (glicgames.com.br) na pasta docs/, publicada pelo GitHub Pages.

O site é da Glic Games e reúne todos os jogos. Cada jogo tem uma página e, quando já
existem, os seus Termos de Uso e Política de Privacidade. Os textos legais vêm prontos de
cada jogo (fontes/legal/<jogo>/*.md), exportados pelo próprio repositório do jogo:
  Battle World: python3 tools/legal/exportar_para_site.py <este repositório>/fontes/legal/battle-world
  MySquad: python3 ferramentas/legal/exportar_para_site.py <este repositório>/fontes/legal/mysquad

Versão de navegador (16/12/2026): o build web de cada jogo fica em web/<jogo>/ (gerado no repositório do jogo
com --base-href /<jogo>/jogar/) e é copiado para docs/<jogo>/jogar/.

Uso: python3 ferramentas/gerar_site.py
"""

import html
import os
import re
import shutil

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTES = os.path.join(RAIZ, 'fontes')
SAIDA = os.path.join(RAIZ, 'docs')
DOMINIO = 'glicgames.com.br'

EMPRESA = {
    'marca': 'Glic Games',
    'razao': '70.567.846 LIVIA ANTONIO DA SILVA GLIOCHE',
    'cnpj': '70.567.846/0001-93',
    'email': 'contato@glicgames.com.br',
}

# Só o que já é verdade em cada jogo. "Em breve" até a loja publicar.
JOGOS = [
    {
        'id': 'battle-world',
        'nome': 'Battle World',
        'situacao': 'Em breve na Google Play',
        'plataformas': 'Android e navegador',
        'capa': 'battle-world-capa.png',
        'capa_alt': 'Battle World, estratégia de conquista mundial',
        'resumo': 'Estratégia de conquista de territórios num mapa-múndi, para até 6 jogadores: contra a IA, '
                  'com amigos no mesmo aparelho ou online.',
        'descricao': 'Estratégia de conquista de territórios num mapa-múndi. Monte seus exércitos, ataque nos dados '
                     'e conquiste continentes.',
        'destaques': [
            'Até 6 jogadores por partida.',
            'Contra a IA ou com amigos passando o celular, sem internet.',
            'Online: partida rápida ou completa, ou uma sala com código para jogar com os amigos.',
            'Grátis com anúncios. O VIP é uma assinatura mensal: online sem energia e sem anúncios.',
        ],
        # Navegador: o que já funciona lá (16/12/2026).
        'navegador': 'No navegador: contra a IA, com amigos no mesmo computador ou online (entrando com a conta '
                     'Google), sem instalar nada. No navegador a energia vem do bônus grátis do dia; o vídeo e o VIP '
                     'ficam no app Android.',
        # Página própria no site (não depende do servidor do jogo): exigência do Google Play para app com conta.
        'excluir_conta': 'excluir-conta',
        'exclusao': '''# Excluir a conta do Battle World

Battle World é um jogo da Glic Games. Você pode excluir a sua conta e os dados ligados a ela de duas formas.

## Pelo jogo

No menu do jogo, toque em **Conta** e depois em **Excluir conta**. A conta e os dados dela saem do servidor do jogo na hora.

## Sem o jogo instalado

Mande um e-mail para contato@glicgames.com.br com o assunto **Excluir conta do Battle World**, a partir do mesmo e-mail Google usado para entrar no jogo. Confirmamos o pedido e apagamos a conta em até 30 dias.

## O que é apagado

- A conta no servidor do jogo: energia, VIP e as compras guardadas nela.
- O cadastro do login do jogo (e-mail e identificador da conta Google no Firebase Authentication).

## O que fica guardado

- O código das compras feitas pelo Google Play, para impedir que a mesma compra seja usada em outra conta.
- Registros de punição de quem foi banido, para impedir contas novas.
- O que a lei obrigar a manter, pelo prazo da lei.

**A exclusão da conta não cancela uma assinatura do Google Play.** Para parar de pagar, cancele a assinatura no app da Play Store, em Pagamentos e assinaturas.
''',
    },
    {
        'id': 'mysquad',
        'nome': 'MySquad 2027',
        'subtitulo': 'Football Career',
        'situacao': 'Em breve na Google Play',
        'plataformas': 'Android, PC e navegador',
        'capa': 'mysquad-capa.png',
        'capa_alt': 'MySquad 2027, Football Career',
        'resumo': 'Manager de futebol: escale o time, defina a tática e leve o seu clube pela temporada.',
        'descricao': 'Manager de futebol com clubes e jogadores fictícios. Escale o time, defina a tática, acompanhe '
                     'as partidas e a tabela e negocie no mercado.',
        'destaques': [
            'Para Android, PC e navegador.',
            'Clubes e jogadores fictícios.',
            'Campeonatos online com os amigos, por código de convite.',
            'Grátis com anúncios. A assinatura mensal tira os anúncios.',
        ],
        'navegador': 'No navegador: a carreira completa e o campeonato online (entrando com a conta Google), sem '
                     'instalar nada. A carreira fica salva no próprio navegador; limpar os dados do site apaga a '
                     'carreira. A assinatura é feita no app Android e vale com a mesma conta.',
        # Página própria no site (não depende do servidor do jogo): exigência do Google Play para app com conta.
        'excluir_conta': 'excluir-conta',
        'exclusao': '''# Excluir a conta do MySquad 2027

MySquad 2027 é um jogo da Glic Games. Você pode excluir a sua conta e os dados ligados a ela de duas formas.

## Pelo jogo

Nas **Configurações** (no menu inicial ou na engrenagem do jogo), no cartão **Conta e assinatura**, toque em **Excluir conta**. A conta e os dados dela saem do servidor do jogo na hora.

## Sem o jogo instalado

Mande um e-mail para contato@glicgames.com.br com o assunto **Excluir conta do MySquad**, a partir do mesmo e-mail Google usado para entrar no jogo. Confirmamos o pedido e apagamos a conta em até 30 dias.

## O que é apagado

- A conta no servidor do jogo: assinatura e compras guardadas nela, uso do narrador e a lista dos seus campeonatos.
- O cadastro do login do jogo (e-mail e identificador da conta Google no Firebase Authentication).

## O que fica guardado

- O código das compras feitas pelo Google Play, para impedir que a mesma compra seja usada em outra conta.
- Nos campeonatos online de que você participou, o apelido e as jogadas continuam no registro do campeonato, para os outros técnicos seguirem jogando.
- O que a lei obrigar a manter, pelo prazo da lei.

A carreira jogada no aparelho fica no próprio aparelho e sai com a desinstalação do app.

**A exclusão da conta não cancela uma assinatura do Google Play.** Para parar de pagar, cancele a assinatura no app da Play Store, em Pagamentos e assinaturas.
''',
    },
]

DOCS = (('privacidade', 'Política de Privacidade'), ('termos', 'Termos de Uso'))

STYLE = """
:root { color-scheme: dark; --bg: #0E151B; --panel: #16212A; --line: #26343F; --text: #E8ECEF; --muted: #A3B0B9;
  --cobalt: #3B5BFF; --cobalt-soft: #8FA4FF; --gold: #D9B23A; }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--bg); color: var(--text);
  font: 17px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
a { color: var(--cobalt-soft); }
a:hover { color: #FFFFFF; }
.wrap { max-width: 1040px; margin: 0 auto; padding: 0 24px; }
.top { border-bottom: 1px solid var(--line); }
.top .wrap { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 76px; flex-wrap: wrap; }
.top img { height: 40px; width: auto; display: block; }
.top nav { display: flex; gap: 22px; flex-wrap: wrap; }
.top nav a { color: var(--muted); text-decoration: none; font-weight: 600; font-size: 15px; }
.top nav a:hover { color: var(--text); }
.hero { padding: 72px 0 40px; }
.hero h1 { font-size: clamp(30px, 5vw, 48px); line-height: 1.12; margin: 0 0 14px; letter-spacing: -0.01em; max-width: 20ch; }
.hero p { color: var(--muted); font-size: 19px; max-width: 50ch; margin: 0; }
h2.section { font-size: 14px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); margin: 40px 0 16px; }
.games { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
.game { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; }
.game img.banner { width: 100%; height: auto; aspect-ratio: 1024 / 500; object-fit: cover; display: block; }
.game .body { padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.game h3 { margin: 0; font-size: 22px; }
.game p { margin: 0; color: var(--muted); }
.tags { display: flex; gap: 8px; flex-wrap: wrap; }
.tag { display: inline-block; font-size: 13px; font-weight: 700; padding: 3px 10px; border-radius: 999px;
  border: 1px solid var(--line); color: var(--muted); }
.tag.gold { border-color: var(--gold); color: var(--gold); }
.button { display: inline-block; align-self: flex-start; margin-top: auto; padding: 10px 18px; border-radius: 10px; background: var(--cobalt);
  color: #FFFFFF; text-decoration: none; font-weight: 700; }
.button:hover { background: #2D49DB; color: #FFFFFF; }
.buttons { display: flex; gap: 10px; flex-wrap: wrap; margin-top: auto; }
.buttons .button { margin-top: 0; }
.button.play { background: var(--gold); color: #10161B; }
.button.play:hover { background: #F0C94A; color: #10161B; }
.panel { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 22px 24px; }
.panel p { margin: 4px 0; }
.panel h3 { margin: 18px 0 6px; font-size: 18px; }
.panel h3:first-child { margin-top: 0; }
.doc { max-width: 760px; padding: 40px 0 24px; }
.doc h1 { font-size: 32px; line-height: 1.2; margin: 0 0 6px; }
.doc h2 { font-size: 20px; margin: 30px 0 6px; color: var(--gold); }
.doc li { margin: 4px 0; }
.links { display: flex; gap: 12px 22px; flex-wrap: wrap; margin: 12px 0 0; padding: 0; list-style: none; }
.cover img { width: 100%; height: auto; max-width: 1024px; border-radius: 16px; display: block; margin: 32px 0 8px; border: 1px solid var(--line); }
.features { padding-left: 20px; }
.features li { margin: 6px 0; }
footer { border-top: 1px solid var(--line); margin-top: 56px; padding: 22px 0 36px; color: var(--muted); font-size: 14px; }
footer p { margin: 4px 0; }
"""

E = html.escape
EMAIL = EMPRESA['email']
MAILTO = f'<a href="mailto:{EMAIL}">{E(EMAIL)}</a>'


def inline(text):
    text = E(text)
    text = text.replace(E(EMAIL), MAILTO)
    text = re.sub(r'(?<!")(https://[\w./-]+[\w/])', r'<a href="\1">\1</a>', text)
    return re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)


def markdown(md):
    out, items, para = [], [], []

    def flush():
        if para:
            out.append('<p>' + inline(' '.join(para)) + '</p>')
            para.clear()
        if items:
            out.append('<ul>' + ''.join(f'<li>{inline(i)}</li>' for i in items) + '</ul>')
            items.clear()

    for line in md.splitlines():
        s = line.strip()
        if not s:
            flush()
        elif s.startswith('## '):
            flush()
            out.append(f'<h2>{inline(s[3:])}</h2>')
        elif s.startswith('# '):
            flush()
            out.append(f'<h1>{inline(s[2:])}</h1>')
        elif s.startswith('- '):
            if para:
                flush()
            items.append(s[2:])
        else:
            if items:
                flush()
            para.append(s)
    flush()
    return '\n'.join(out)


def page(title, body, depth=0, description=''):
    up = '../' * depth
    desc = f'\n<meta name="description" content="{E(description)}">' if description else ''
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>{desc}
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>{STYLE}</style>
</head>
<body>
<header class="top"><div class="wrap">
<a href="/" aria-label="Glic Games, início"><img src="/glic-games.png" alt="Glic Games" width="150" height="40"></a>
<nav aria-label="Principal"><a href="/#jogos">Jogos</a><a href="/suporte/">Suporte</a></nav>
</div></header>
<main class="wrap">
{body}
</main>
<footer><div class="wrap">
<p>{E(EMPRESA['marca'])} · {E(EMPRESA['razao'])} · CNPJ {E(EMPRESA['cnpj'])}</p>
<p>Contato: {MAILTO}</p>
</div></footer>
</body>
</html>
"""


def write(rel, content):
    path = os.path.join(SAIDA, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)


def legal_docs(jogo):
    pasta = os.path.join(FONTES, 'legal', jogo['id'])
    return [(doc, titulo) for doc, titulo in DOCS if os.path.isfile(os.path.join(pasta, f'{doc}.md'))]


def doc_links(jogo, base):
    itens = [f'<li><a href="{base}{doc}">{titulo}</a></li>' for doc, titulo in legal_docs(jogo)]
    destino = jogo['excluir_conta']
    if not destino.startswith('https://'):
        destino = base + destino
    itens.append(f'<li><a href="{destino}">Excluir a conta</a></li>')
    return '<ul class="links">' + ''.join(itens) + '</ul>'


def botao_jogar(jogo):
    if not jogo.get('jogar'):
        return ''
    return f'<a class="button play" href="/{jogo["id"]}/jogar/">Jogar no navegador</a>'


def nome_completo(jogo):
    return jogo['nome'] + (f': {jogo["subtitulo"]}' if jogo.get('subtitulo') else '')


if os.path.isdir(SAIDA):
    shutil.rmtree(SAIDA)
os.makedirs(SAIDA)

img = os.path.join(FONTES, 'imagens')
logo = Image.open(os.path.join(img, 'glic-games-negativo.png')).convert('RGBA')
logo.resize((600, round(600 * logo.height / logo.width)), Image.LANCZOS).save(os.path.join(SAIDA, 'glic-games.png'))
icone = Image.open(os.path.join(img, 'glic-games-icone.png')).convert('RGBA')
icone.resize((64, 64), Image.LANCZOS).save(os.path.join(SAIDA, 'favicon.png'))
icone.resize((180, 180), Image.LANCZOS).save(os.path.join(SAIDA, 'apple-touch-icon.png'))
for jogo in JOGOS:
    os.makedirs(os.path.join(SAIDA, jogo['id']))
    web = os.path.join(RAIZ, 'web', jogo['id'])
    jogo['jogar'] = os.path.isfile(os.path.join(web, 'index.html'))
    if jogo['jogar']:
        shutil.copytree(web, os.path.join(SAIDA, jogo['id'], 'jogar'))
    Image.open(os.path.join(img, jogo['capa'])).convert('RGB').save(os.path.join(SAIDA, jogo['id'], 'capa.jpg'), quality=86)

# Início.
cards = []
for jogo in JOGOS:
    cards.append(f"""<article class="game">
<a href="/{jogo['id']}/"><img class="banner" src="/{jogo['id']}/capa.jpg" alt="{E(jogo['capa_alt'])}" width="1024" height="500"></a>
<div class="body">
<div class="tags"><span class="tag gold">{E(jogo['situacao'])}</span><span class="tag">{E(jogo['plataformas'])}</span></div>
<h3>{E(jogo['nome'])}</h3>
<p>{E(jogo['resumo'])}</p>
<div class="buttons">{botao_jogar(jogo)}<a class="button" href="/{jogo['id']}/">Conhecer o {E(jogo['nome'])}</a></div>
</div>
</article>""")
inicio = f"""<section class="hero">
<h1>Jogos de estratégia e de futebol.</h1>
<p>A Glic Games faz jogos para celular e computador: {' e '.join(E(j['nome']) for j in JOGOS)}.</p>
</section>

<h2 class="section" id="jogos">Jogos</h2>
<div class="games">
{chr(10).join(cards)}
</div>

<h2 class="section" id="contato">Contato e suporte</h2>
<div class="panel">
<p>Dúvidas, problemas nos jogos e pedidos sobre seus dados: {MAILTO}</p>
<p><a href="/suporte/">Documentos e exclusão de conta de cada jogo</a></p>
</div>
"""
write('index.html', page('Glic Games', inicio,
                         description='Glic Games: jogos de estratégia e de futebol. ' + ', '.join(j['nome'] for j in JOGOS) + '.'))

# Suporte.
blocos = []
for jogo in JOGOS:
    docs = legal_docs(jogo)
    aviso = '' if docs else '<p>Termos de Uso e Política de Privacidade publicados aqui antes do lançamento.</p>'
    blocos.append(f'<h3>{E(jogo["nome"])}</h3>{aviso}{doc_links(jogo, f"/{jogo["id"]}/")}')
suporte = f"""<section class="doc">
<h1>Suporte</h1>
<p>Escreva para {MAILTO}. Atendemos dúvidas, problemas nos jogos e pedidos sobre seus dados pessoais (LGPD).</p>
<p>Assinaturas feitas pela Google Play são canceladas na própria Play Store, em Pagamentos e assinaturas. Excluir a conta do jogo não cancela a assinatura.</p>
</section>
<div class="panel">
{''.join(blocos)}
</div>
"""
write('suporte/index.html', page('Suporte · Glic Games', suporte, depth=1))

# Página de cada jogo e os seus documentos.
for jogo in JOGOS:
    docs = legal_docs(jogo)
    destaques = ''.join(f'<li>{E(d)}</li>' for d in jogo['destaques'])
    aviso = '' if docs else '<p>Termos de Uso e Política de Privacidade publicados aqui antes do lançamento.</p>'
    navegador = (f'<p>{E(jogo["navegador"])}</p><div class="buttons">{botao_jogar(jogo)}</div>'
                 if jogo.get('jogar') else '')
    corpo = f"""<section class="cover">
<img src="capa.jpg" alt="{E(jogo['capa_alt'])}" width="1024" height="500">
</section>
<section class="doc">
<h1>{E(nome_completo(jogo))}</h1>
<div class="tags"><span class="tag gold">{E(jogo['situacao'])}</span><span class="tag">{E(jogo['plataformas'])}</span></div>
<p>{E(jogo['descricao'])}</p>
<ul class="features">{destaques}</ul>
{navegador}
<h2>Documentos e conta</h2>
{aviso}{doc_links(jogo, '')}
<h2>Suporte</h2>
<p>Escreva para {MAILTO}.</p>
</section>
"""
    write(f'{jogo["id"]}/index.html', page(f'{jogo["nome"]} · Glic Games', corpo, depth=1, description=jogo['resumo']))
    for doc, titulo in docs:
        md = open(os.path.join(FONTES, 'legal', jogo['id'], f'{doc}.md'), encoding='utf-8').read()
        if '{' in md:
            raise SystemExit(f'{jogo["id"]}/{doc}: marcador sem preencher')
        corpo = ('<section class="doc">\n' + markdown(md) +
                 f'\n<ul class="links"><li><a href="./">{E(jogo["nome"])}</a></li>' +
                 ''.join(f'<li><a href="{d}">{t}</a></li>' for d, t in docs) + '</ul>\n</section>')
        write(f'{jogo["id"]}/{doc}.html', page(f'{titulo} do {jogo["nome"]} · Glic Games', corpo, depth=1))

# Exclusão de conta, para os jogos que têm a página aqui.
for jogo in JOGOS:
    if jogo.get('exclusao'):
        corpo = ('<section class="doc">\n' + markdown(jogo['exclusao']) +
                 f'\n<ul class="links"><li><a href="./">{E(jogo["nome"])}</a></li>' +
                 ''.join(f'<li><a href="{d}">{t}</a></li>' for d, t in legal_docs(jogo)) + '</ul>\n</section>')
        write(f'{jogo["id"]}/excluir-conta.html',
              page(f'Excluir a conta do {jogo["nome"]} · Glic Games', corpo, depth=1))

# app-ads.txt na raiz do site informado na ficha da loja (AdMob, conta pub-3127793118659038).
write('app-ads.txt', 'google.com, pub-3127793118659038, DIRECT\n')

write('404.html', page('Página não encontrada · Glic Games',
                       '<section class="doc"><h1>Página não encontrada</h1><p><a href="/">Voltar ao início</a></p></section>'))
write('robots.txt', 'User-agent: *\nAllow: /\n')
write('CNAME', DOMINIO + '\n')
write('.nojekyll', '')
print('Site gerado em', SAIDA)
