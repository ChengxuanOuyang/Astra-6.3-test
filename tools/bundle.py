"""Generate a portable offline page without a runtime dependency."""
from pathlib import Path
import base64
import re
import sys

root = Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text()
img = base64.b64encode((root / 'rei.png').read_bytes()).decode()
css = (root / 'style.css').read_text().replace('rei.png','data:image/png;base64,' + img)
html = re.sub(r'<link rel="stylesheet" href="style.css"\s*/?>',lambda _: '<style>'+css+'</style>',html)
for name in ['icons.js','app.js']:
    html = html.replace(f'<script src="{name}"></script>', '<script>'+(root/name).read_text()+'</script>')
for name in ['LICENSE','LICENSE-lucide']:
    html += '\n<!--\n'+(root/name).read_text()+'\n-->'
Path(sys.argv[1] if len(sys.argv)>1 else 'ASTRA.html').write_text(html)
