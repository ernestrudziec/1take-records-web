// This script and releases.json also ship together in the website repo's scripts/studio/.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const web = process.argv.includes('--web');
const check = process.argv.includes('--check');
const htmlPath = web ? 'src/app/landing.html' : 'Landing/index.html';
const downloads = web ? 'public/downloads' : 'Landing';
const read = file => readFileSync(file, 'utf8');
const releases = JSON.parse(read(new URL('releases.json', import.meta.url)));
const validVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)(\.[1-9]\d*)?$/;
function requireValid(condition, message) {
  if (!condition) throw new Error('Changelog · ' + message);
}

requireValid(Array.isArray(releases) && releases.length, 'Add a release to releases.json.');
for (const [i, {version, date, changes}] of releases.entries()) {
  requireValid(typeof version === 'string' && validVersion.test(version), 'Use a version like 1.1 or 1.1.2.');
  requireValid(/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().startsWith(date), 'Invalid release date for ' + version);
  if (i) {
    const previous = releases[i - 1];
    requireValid(previous.version.localeCompare(version, 'en', {numeric: true}) > 0 && previous.date >= date,
      'List unique releases newest first. Check ' + version);
  }
  requireValid(Array.isArray(changes) && changes.length, 'Missing changes for ' + version);
  for (const change of changes) {
    for (const locale of ['pl', 'en']) {
      const text = change?.[locale];
      requireValid(typeof text === 'string' && text.trim() && !/^(todo|tbd|\.\.\.|…)$/i.test(text.trim()),
        'Missing ' + locale + ' release note for ' + version);
    }
  }
}

const current = releases[0].version;
const channel = releases[0].channel ?? 'Alpha';
for (const entry of releases) requireValid(['Alpha','Beta'].includes(entry.channel ?? 'Alpha'), 'Invalid release channel.');
if (!web) {
  const bundle = read('Resources/Info.plist').match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)<\/string>/)?.[1];
  const expected = bundle?.replace(/^(\d+\.\d+)\.0$/, '$1');
  requireValid(expected === current, 'Add PL and EN notes for ' + expected + ' at the top of Landing/releases.json.');
}

const archive = '1take-Studio-' + channel + '-' + current + '.zip';
for (const file of readdirSync(downloads)) {
  const version = /^1take-Studio-(?:Alpha|Beta)-([\d.]+)\.zip$/.exec(file)?.[1];
  if (version) requireValid(releases.some(entry => entry.version === version), 'No release notes for ' + file);
}
if (web || process.argv.includes('--downloads')) {
  const path = join(downloads, archive);
  const sha = createHash('sha256').update(readFileSync(path)).digest('hex');
  const sum = read(path + '.sha256').trim().split(/\s+\*?/);
  requireValid(sum.length === 2 && sum[0] === sha && sum[1] === archive, 'Invalid checksum for ' + archive);
}

function escapeHTML(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function releaseHTML({version, date, changes}, i) {
  const formatDate = locale => new Intl.DateTimeFormat(locale, {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(date));
  const badge = i === 0 ? '<span class="latest" data-pl="Najnowsza">Latest</span>' : '';
  return `        <details data-version="${version}"${i === 0 ? ' open' : ''}>
          <summary>
            <span class="version-name">${releases[i].channel ?? 'Alpha'} ${version}${badge}</span>
            <time datetime="${date}" data-pl="${formatDate('pl-PL')}">${formatDate('en-US')}</time>
          </summary>
          <ul>
${changes.map(({pl, en}) => `            <li data-pl="${escapeHTML(pl)}">${escapeHTML(en)}</li>`).join('\n')}
          </ul>
        </details>`;
}

const html = read(htmlPath);
for (const [, version] of html.matchAll(/href="(?:\/downloads\/)?1take-Studio-(?:Alpha|Beta)-([\d.]+)\.zip/g)) {
  requireValid(releases.some(entry => entry.version === version), 'Download link has no release notes for ' + version);
}
const start = '<!-- changelog:start -->';
const end = '<!-- changelog:end -->';
const parts = html.split(start);
const tail = parts[1]?.split(end);
requireValid(parts.length === 2 && tail?.length === 2, 'Missing or duplicate changelog markers in ' + htmlPath);
// Only change the live release labels, never the older entries.
function updateLabels(text) {
  return text.replace(/(Alpha |Beta |1take-Studio-(?:Alpha|Beta)-|Wersja |Version )\d+\.\d+(?:\.\d+)?/g, (_, prefix) => {
    const label = prefix.startsWith('1take-') ? '1take-Studio-' + channel + '-' :
                  /^(Alpha|Beta) /.test(prefix) ? channel + ' ' : prefix;
    return label + current;
  });
}
const output = updateLabels(parts[0]) + start + '\n' + releases.map(releaseHTML).join('\n') +
  '\n      ' + end + updateLabels(tail[1]);
const href = (web ? '/downloads/' : '') + archive;
requireValid(output.includes('href="' + href + '"') && output.includes('href="' + href + '.sha256"'),
  'Check the installer and SHA-256 links in ' + htmlPath);
if (output !== html) {
  requireValid(!check, 'Stale ' + htmlPath + '. Run the changelog generator before committing.');
  writeFileSync(htmlPath, output);
}
console.log(archive);
