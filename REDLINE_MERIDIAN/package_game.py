from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent
release = root.parent / 'REDLINE_MERIDIAN.zip'
files = [
    'Play.html', 'Launch.cmd', 'README.md', 'Controls.md', 'Testing.md',
    'Limitations.md', 'package.json', 'package-lock.json', 'server.js',
    'build.js', '.gitignore', '.env.example', 'package_game.py',
]
with ZipFile(release, 'w', compression=ZIP_DEFLATED, compresslevel=9) as archive:
    for name in files:
        archive.write(root / name, f'REDLINE_MERIDIAN/{name}')
    for folder, extension in [('Assets', '*'), ('src', '*.js'), ('src', '*.css'), ('test', '*.js')]:
        for path in sorted((root / folder).glob(extension)):
            archive.write(path, path.relative_to(root.parent))
with ZipFile(release) as archive:
    assert archive.testzip() is None
    for name in archive.namelist():
        assert archive.read(name) == (root.parent / name).read_bytes()
    print(len(archive.namelist()), 'verified entries, bytes:', release.stat().st_size)
