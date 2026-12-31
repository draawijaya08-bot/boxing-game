set -e
node prepare-audio.mjs
node_modules/.bin/asc raster.ts --runtime stub --initialMemory 372 --optimize -o dist/paint.wasm
node test.mjs
node timing.mjs
node rigtest.mjs
node_modules/.bin/esbuild main.js --bundle --minify --outfile=dist/app.js
node_modules/.bin/esbuild worker.js --bundle --minify --outfile=dist/worker.js
