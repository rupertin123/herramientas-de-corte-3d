#!/usr/bin/env python3
"""Empaqueta el visor en un único HTML offline: index.html"""
import subprocess, pathlib, os
R = pathlib.Path(__file__).resolve().parent
os.makedirs(R/'dist', exist_ok=True)
env = dict(os.environ)
subprocess.run(['bash','-lc', f'cd {R} && npx esbuild src/main.js --bundle --format=iife --minify --target=es2020 --outfile=dist/app.js --log-level=warning'], check=True)
app = (R/'dist/app.js').read_text().replace('</script>', '<\\/script>')
html = (R/'src/plantilla.html').read_text().replace('__DEFS__', '').replace('<script>__APP__</script>', '<script>' + app + '</script>')
out = R/'index.html'
out.write_text(html)
print(out, round(out.stat().st_size/1024), 'KB')
