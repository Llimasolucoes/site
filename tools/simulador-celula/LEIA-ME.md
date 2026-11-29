# Simulador 3D da célula robotizada de solda MIG/MAG

Código-fonte do simulador publicado em `/simuladores/celula-solda/` (página do projeto em
`/projetos/celula-robotizada-solda-mig-mag/`). Esta pasta não é publicada no site (`tools` está em `exclude` no `_config.yml`).

## Como foi feito
1. `conversao/toglb.py` — lê o STEP do CATIA (OpenCascade, `pip install cadquery-ocp`) e gera a malha `celula.glb`.
2. `conversao/export_bin.py` — separa os conjuntos (gabaritos, robô por eixo, operadores…), tira parafusos e
   arruelas, simplifica, calcula as linhas de contorno e grava o arquivo compacto `celula.bin` (gzip).
   `pip install trimesh fast-simplification numpy`.
3. `shared/` — a página: `kin.js` (ciclo, cinemática do robô, operadores, cortinas), `stage.js` (cena 3D,
   enclausuramento, cortinas de luz), `console.js` (painéis), `live.js` (interação, passeio automático).
4. `build-celula.mjs` — gera o HTML. Usa o esbuild e o three.js da skill *teardown* (`~/.claude/skills/teardown/node_modules`).

## Gerar de novo
```
python3 conversao/toglb.py "CELULA MONTAGEM GERAL .stp" celula.glb 3.0
python3 conversao/export_bin.py celula.glb shared/celula.bin.gz
node build-celula.mjs ../../simuladores/celula-solda/index.html celula-solda-site/main.js   # versão do site
cp shared/celula.bin.gz ../../simuladores/celula-solda/celula.bin
node build-celula.mjs dist/simulador-celula-solda-mig-mag.html                              # arquivo único (abre offline)
```
O arquivo STEP do cliente não fica no repositório.
