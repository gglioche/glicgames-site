#!/bin/bash
# Publica comunidade/firestore.rules de um commit no projeto glic-games pela API do Firebase Rules.
# Rodar no Cloud Shell da conta contato@glicgames.com.br (17/12/2026; o console do Firebase pede verificação em duas
# etapas nas outras contas):
#   curl -fsSL https://raw.githubusercontent.com/gglioche/glicgames-site/<commit>/comunidade/publicar-regras.sh | bash -s <commit>
# Guarda uma cópia das regras que estavam publicadas em ~/regras-comunidade/<data>/ruleset-antes.json (para voltar).
set -euo pipefail
REV="${1:?informe o commit}"
P=glic-games
B=https://firebaserules.googleapis.com/v1
D=~/regras-comunidade/$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$D"
cd "$D"
curl -fsSL "https://raw.githubusercontent.com/gglioche/glicgames-site/$REV/comunidade/firestore.rules" -o firestore.rules
echo "regras do commit $REV: $(wc -l < firestore.rules) linhas, sha256 $(sha256sum firestore.rules | cut -c1-16)"
T=$(gcloud auth print-access-token)
api() { curl -sS --fail-with-body -H "Authorization: Bearer $T" -H "x-goog-user-project: $P" -H "Content-Type: application/json" "$@"; }
api "$B/projects/$P/releases" > releases.json
python3 -c "import json;[print('release:', r['name'], '->', r['rulesetName']) for r in json.load(open('releases.json')).get('releases', [])]"
api "$B/projects/$P/releases/cloud.firestore" > release-antes.json
ANTES=$(python3 -c "import json;print(json.load(open('release-antes.json'))['rulesetName'])")
api "$B/$ANTES" > ruleset-antes.json
echo "antes: $ANTES (cópia em $D/ruleset-antes.json)"
python3 -c "import json;print(json.dumps({'source':{'files':[{'name':'firestore.rules','content':open('firestore.rules').read()}]}}))" > novo.json
api -X POST -d @novo.json "$B/projects/$P/rulesets" > ruleset-novo.json
NOVO=$(python3 -c "import json;print(json.load(open('ruleset-novo.json'))['name'])")
api -X PATCH -d "{\"release\":{\"name\":\"projects/$P/releases/cloud.firestore\",\"rulesetName\":\"$NOVO\"}}" \
  "$B/projects/$P/releases/cloud.firestore" > release-depois.json
python3 -c "import json;r=json.load(open('release-depois.json'));print('PUBLICADO:', r['name'], '->', r['rulesetName'], r.get('updateTime', ''))"
