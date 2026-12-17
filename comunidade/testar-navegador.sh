#!/bin/sh
# Teste de ponta a ponta: gera o site apontando para os emuladores, testa no Chrome sem tela e gera o site normal de novo.
# Precisa de Java 25+, Chrome em /usr/bin/google-chrome, Pillow e do npm install.
cd "$(dirname "$0")"
python3 -c "from PIL import Image; Image.new('RGB', (2400, 1600), (40, 90, 200)).save('/tmp/comunidade-teste.jpg', quality=90)"
node construir.mjs || exit 1
COMUNIDADE_EMULADOR=1 python3 ../ferramentas/gerar_site.py || exit 1
npx firebase emulators:exec --only auth,firestore,storage --project demo-glic-games \
  "node testes/navegador.e2e.mjs /tmp/comunidade-teste.jpg"
r=$?
python3 ../ferramentas/gerar_site.py
exit $r
