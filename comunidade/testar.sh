#!/bin/sh
# Roda os testes das regras no emulador. Precisa de Java 25 ou mais (JAVA_HOME) e do npm install.
cd "$(dirname "$0")"
exec npx firebase emulators:exec --only auth,firestore,storage --project demo-glic-games \
  "node --test --test-reporter=spec testes/*.test.mjs"
