mind3d.js wird aus src/mind3d.src.js gebündelt (inkl. three.js):
  npm i three esbuild
  npx esbuild src/mind3d.src.js --bundle --minify --format=esm --target=es2020 --outfile=mind3d.js
