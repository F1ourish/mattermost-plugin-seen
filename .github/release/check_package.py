"""Validate the 1.1.5 candidate archive; this does not authorize publication."""

import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import posixpath
import re
import tarfile
from urllib.parse import unquote, urlsplit


VERSION = '1.1.5'
PLUGIN_ID = 'ru.internal.mattermost.seen'
# Backend hashes pin the Go 1.26.10/x/net 0.62.0 rebuild for 1.1.4.
# Web bundle hash is pinned to the viewer details and attachment fixes for 1.1.5.
RUNTIME_SHA256 = {
    'server/dist/plugin-linux-amd64': 'f4d2b2383f6f35609a53f44f7f233e1bb0457fa0537e418a8dd7f69d83d2ed2e',
    'server/dist/plugin-linux-arm64': '7c89082cc600701d552736f111b9ff53efaea081e15ef3a4ea97c9cba3b16dbe',
    'webapp/dist/main.js': '99794bb56d7f3bbb318a8e1219d6ef9a34bfe9b06f0f91fd0bacf95f9c13381e',
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate_package(path):
    manifest = json.loads(Path('plugin.json').read_text())
    package = json.loads(Path('webapp/package.json').read_text())
    lock = json.loads(Path('webapp/package-lock.json').read_text())
    if manifest['id'] != PLUGIN_ID or any(value != VERSION for value in [
        manifest['version'], package['version'], lock['version'], lock['packages']['']['version'],
    ]):
        raise RuntimeError('Repository ID/version mismatch.')
    expected_files = [
        Path(name) for name in [
            'plugin.json', 'README.md', 'README.ru.md', 'LICENSE', 'NOTICE',
            'SECURITY.md', 'CHANGELOG.md', 'AI_DISCLOSURE.md', 'CONTRIBUTING.md',
        ]
    ]
    expected_files += sorted(
        item for item in Path('docs').iterdir()
        if item.is_file() and item.suffix in {'.md', '.json', '.csv'}
    )
    expected_files += sorted(item for item in Path('third-party').rglob('*') if item.is_file())
    actual_runtime = {}
    link_count = 0
    with tarfile.open(path, 'r:gz') as archive:
        members = archive.getmembers()
        names = [member.name for member in members]
        if len(names) != len(set(names)):
            raise RuntimeError('Duplicate package members.')
        if sum(member.size for member in members) > 128 * 1024 * 1024:
            raise RuntimeError('Unexpected package size.')
        for member in members:
            parts = PurePosixPath(member.name)
            if (parts.is_absolute() or '..' in parts.parts or '\\' in member.name
                    or not parts.parts or parts.parts[0] != PLUGIN_ID
                    or any(part in {'.git', 'node_modules', '.env'} for part in parts.parts)
                    or not (member.isfile() or member.isdir())):
                raise RuntimeError('Unsafe package member: ' + member.name)
        regular = {member.name: member for member in members if member.isfile()}

        def read(relative):
            name = PLUGIN_ID + '/' + relative
            if name not in regular:
                raise RuntimeError('Missing packaged file: ' + relative)
            with archive.extractfile(regular[name]) as stream:
                return stream.read()

        if read('plugin.json') != Path('plugin.json').read_bytes():
            raise RuntimeError('Packaged manifest differs from source.')
        for item in expected_files:
            if read(item.as_posix()) != item.read_bytes():
                raise RuntimeError('Packaged document/license differs: ' + str(item))
        for relative, expected in RUNTIME_SHA256.items():
            actual = hashlib.sha256(read(relative)).hexdigest()
            if actual != expected:
                raise RuntimeError('Runtime differs from pinned 1.1.5 package: ' + relative)
            actual_runtime[relative] = actual
            if relative.startswith('server/') and regular[PLUGIN_ID + '/' + relative].mode & 0o777 != 0o755:
                raise RuntimeError('Plugin binary must have executable mode 0755.')
        for item in expected_files:
            if item.suffix != '.md' or item.parts[0] == 'third-party':
                continue
            content = read(item.as_posix()).decode('utf-8')
            if item.name in {'README.md', 'README.ru.md'} and item.parent == Path('.'):
                if '\u2013' in content or '\u2014' in content:
                    raise RuntimeError('README must use ordinary hyphens.')
            for destination in re.findall(r'\[[^\]\n]*\]\(([^)\s]+)\)', content):
                url = urlsplit(destination.strip('<>'))
                if url.scheme or url.netloc or not url.path:
                    continue
                resolved = posixpath.normpath(posixpath.join(
                    PLUGIN_ID, item.parent.as_posix(), unquote(url.path),
                ))
                if resolved not in regular:
                    raise RuntimeError('Missing packaged Markdown target: ' + str(item) + ' -> ' + destination)
                link_count += 1
    return {
        'schema_version': 1,
        'result': 'PASS',
        'plugin_id': PLUGIN_ID,
        'version': VERSION,
        'source_commit': os.environ.get('GITHUB_SHA', ''),
        'workflow_run_id': os.environ.get('GITHUB_RUN_ID', ''),
        'archive': path.name,
        'archive_sha256': digest(path),
        'backend_source_unchanged_from': '1.1.4',
        'backend_change_scope': 'Same Linux binaries as the 1.1.4 package',
        'go_toolchain': 'go1.26.10',
        'frontend_change_scope': 'Collapse client coverage details in viewer panels, position receipts after files and avoid redundant locale updates',
        'runtime_files_sha256': actual_runtime,
        'relative_links_checked': link_count,
        'documents_and_licenses_checked': len(expected_files),
        'manual_ui_check': '1.1.5-rc.2 accepted',
        'live_mattermost_acceptance': 'Full gateway and authorization checks not confirmed',
        'ha_acceptance': 'Not confirmed',
    }


def main():
    path = Path('dist') / (PLUGIN_ID + '-' + VERSION + '.tar.gz')
    report = validate_package(path)
    output = Path('dist') / ('release-validation-' + VERSION + '.json')
    output.write_text(json.dumps(report, indent=2, sort_keys=True) + '\n')
    print(json.dumps(report, indent=2, sort_keys=True))
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a') as stream:
            stream.write('version=' + VERSION + '\n')
            stream.write('sha256=' + report['archive_sha256'] + '\n')


if __name__ == '__main__':
    main()
