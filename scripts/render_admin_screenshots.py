from pathlib import Path
from textwrap import wrap
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'evidence'
OUT = ROOT / 'assets' / 'screenshots'
OUT.mkdir(parents=True, exist_ok=True)

PANELS = [
    ('summary-01-scope.txt', 'Hyderabad Administration Scope', '01-scope.png'),
    ('summary-02-backup-restore.txt', 'Backup Restore Export Evidence', '02-backup-restore.png'),
    ('summary-03-stats-storage.txt', 'Stats and Storage Evidence', '03-stats-storage.png'),
    ('summary-04-profiler-performance.txt', 'Profiler and Performance Evidence', '04-profiler-performance.png'),
    ('summary-05-server-monitoring.txt', 'Server Monitoring Evidence', '05-server-monitoring.png'),
    ('summary-06-logs-os.txt', 'Logs and OS Monitoring Evidence', '06-logs-os.png'),
    ('summary-07-mongostat-mongotop.txt', 'mongostat and mongotop Evidence', '07-mongostat-mongotop.png'),
    ('summary-08-replica-health.txt', 'Replica Set Health Evidence', '08-replica-health.png'),
    ('summary-09-users-currentop-locks.txt', 'Users CurrentOp and Locks Evidence', '09-users-currentop-locks.png'),
]

FONT_DIR = Path('C:/Windows/Fonts')
def load_font(names, size):
    for name in names:
        p = FONT_DIR / name
        if p.exists():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()

TITLE = load_font(['segoeuib.ttf', 'arialbd.ttf'], 34)
META = load_font(['segoeui.ttf', 'arial.ttf'], 18)
BODY = load_font(['consola.ttf', 'cour.ttf'], 20)

for source, title, image_name in PANELS:
    text = (EVIDENCE / source).read_text(encoding='utf-8', errors='replace')
    lines = []
    for line in text.splitlines():
        if not line.strip():
            lines.append('')
        else:
            lines.extend(wrap(line, width=108, replace_whitespace=False, drop_whitespace=False) or [''])
    width = 1500
    header_h = 108
    line_h = 31
    height = header_h + 76 + max(1, len(lines)) * line_h
    img = Image.new('RGB', (width, height), '#f6f8fb')
    draw = ImageDraw.Draw(img)
    draw.rectangle((0, 0, width, header_h), fill='#173b63')
    draw.text((34, 24), title, fill='white', font=TITLE)
    draw.text((36, 72), f'source: consolidated adminstrtoin/evidence/{source}', fill='#cfe7ff', font=META)
    draw.rounded_rectangle((28, header_h + 24, width - 28, height - 26), radius=12, fill='#0f172a', outline='#d8e2ef', width=2)
    y = header_h + 50
    for line in lines:
        color = '#e5edf8'
        if line.startswith('-'):
            color = '#dbeafe'
        if any(x in line for x in ['Command', 'Commands', 'db.', 'rs.', 'mongodump', 'mongorestore', 'mongoexport', 'mongostat', 'mongotop']):
            color = '#9ee8c9'
        if any(x in line for x in ['0 failed', 'health 1', 'lagSeconds: 0', 'successfully']):
            color = '#facc15'
        if 'SSLHandshakeFailed' in line or 'Slow query' in line:
            color = '#fb7185'
        draw.text((54, y), line, fill=color, font=BODY)
        y += line_h
    img.save(OUT / image_name, quality=95)
print(f'Rendered {len(PANELS)} screenshots to {OUT}')
