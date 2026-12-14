#!/usr/bin/env node
// Logic 展示页种子：把 content-src/logic 下的 showcase / projects 变成可写入 Cosmos 的文档包。
// 默认只生成到 imports/logic/derived/seed-showcase（gitignore），不碰云端。
// 用法：
//   node tools/seed-logic-showcase.mjs                  # 生成文档包
//   node tools/seed-logic-showcase.mjs --preview        # 生成文档包 + 本地预览目录
//   node tools/seed-logic-showcase.mjs --push           # 生成文档包 + 上传媒体 + 写入 Cosmos
//
// 设计说明：
// - 项目正文继续走现有 import-content / build-documents，保留媒体收集、Markdown 渲染与检索投影。
// - 展示页是 kind:"page"，现有导入工具没有 intro/techStack/projects/noteTopics 字段，这里单独生成。
// - 不生成 showcase 的 route/search-doc：它只被 materialize 读取，没有独立页面。
import { execFile } from 'node:child_process';
import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { renderMarkdown } from './lib/markdown.mjs';
import {
  contentHash,
  countWords,
  ensureDir,
  markdownToText,
  readJson,
  readingMinutes,
  ulid,
  writeJson,
} from './lib/content-common.mjs';

const execFileAsync = promisify(execFile);
const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SOURCE_DIR = join(ROOT, 'content-src', 'logic');
const WORK_DIR = join(ROOT, 'imports', 'logic', 'derived', 'seed-showcase');
const PREVIEW_DIR = join(ROOT, 'site-build', 'preview-logic');
const SITE_INDEX = join(ROOT, 'data', 'site-index.json');
const AUTHOR = 'Cpower_2NG';

function flag(name) {
  return process.argv.includes(`--${name}`);
}

function nowIso() {
  return new Date().toISOString();
}

async function runTool(script, args) {
  const output = await execFileAsync(process.execPath, [join(ROOT, 'tools', script), ...args], {
    cwd: ROOT,
    maxBuffer: 20 * 1024 * 1024,
  });
  return `${output.stdout || ''}${output.stderr || ''}`;
}

/** 展示页 entry：kind=page，字段是设计文档里的展示页扩展。 */
export function buildShowcaseEntry({ entryId, showcase, projectIds, now = nowIso() }) {
  const intro = String(showcase.intro || '').trim();
  return {
    id: entryId,
    entryId,
    type: 'entry',
    schemaVersion: 1,
    entryType: 'article',
    kind: 'page',
    phase: 'logic',
    section: 'showcase',
    tags: [],
    seriesId: null,
    seriesOrder: null,
    slug: 'cpower-2ng',
    path: '/about',
    title: showcase.title || AUTHOR,
    subtitle: '',
    summary: '机器人、工具与一些自己想做的东西。',
    publishedAt: `${showcase.date || new Date().toISOString().slice(0, 10)}T00:00:00+08:00`,
    createdAt: now,
    updatedAt: now,
    status: 'published',
    visibility: 'public',
    author: AUTHOR,
    counts: { likes: 0, views: 0, comments: 0 },
    cover: null,
    coverSource: 'text',
    media: [],
    publication: null,
    contentHash: contentHash(intro),
    currentRevision: 1,
    origin: { provider: 'web', ref: 'logic-showcase', importedAt: now, sourceHash: '' },
    intro,
    techStack: showcase.techStack || [],
    projects: projectIds,
    noteTopics: showcase.noteTopics || [],
  };
}

export function buildShowcaseBody({ entryId, intro, now = nowIso() }) {
  const markdown = String(intro || '').trim();
  const html = renderMarkdown(markdown);
  const text = markdownToText(markdown);
  const words = countWords(text);
  return {
    id: 'body',
    type: 'entry-body',
    schemaVersion: 1,
    entryId,
    format: 'markdown',
    markdown,
    html,
    text,
    wordCount: words,
    readingMinutes: readingMinutes(words),
    revision: 1,
    contentHash: contentHash(markdown),
    updatedAt: now,
  };
}

/** 预览索引里的项目卡：字段与 tools/materialize-site.mjs 的 entryCard 保持一致。 */
export function buildProjectCard(entry, body) {
  const tags = (entry.tags || []).slice(0, 3)
    .map((tag) => `<span class="tag-chip">${tag}</span>`).join('');
  return {
    id: entry.id,
    entryId: entry.entryId || entry.id,
    path: entry.path,
    slug: entry.slug,
    title: entry.title,
    summary: entry.summary,
    publishedAt: entry.publishedAt,
    date: String(entry.publishedAt || '').slice(0, 10),
    phase: entry.phase,
    section: entry.section,
    kind: entry.kind,
    tags: entry.tags || [],
    tagsHtml: tags,
    coverUrl: '',
    wordCount: body?.wordCount || 0,
    minutes: body?.readingMinutes || 1,
    layout: 'longform',
    type: 'article',
    seriesId: '',
    seriesOrder: null,
    hasPublication: false,
    searchText: String(body?.text || '').slice(0, 800),
    projectStatus: entry.projectStatus || '',
    repository: entry.repository || '',
    demoUrl: entry.demoUrl || '',
    startedAt: entry.startedAt || '',
    endedAt: entry.endedAt || '',
  };
}

async function patchPackage(pkgDir, project, slug) {
  const packagePath = join(pkgDir, 'package.json');
  const pkg = JSON.parse(await readFile(packagePath, 'utf8'));
  Object.assign(pkg, {
    slug,
    path: `/content/${slug}.html`,
    title: project.title,
    summary: project.summary,
    date: project.date,
    tags: project.tags || [],
    status: 'published',
    kind: 'project',
    phase: 'logic',
    section: 'showcase',
    author: AUTHOR,
    subtitle: '',
    updatedAt: nowIso(),
  });
  await writeJson(packagePath, pkg);
  return pkg;
}

async function patchEntryDocument(pkgDir, project) {
  const entryPath = join(pkgDir, 'documents', 'entry.json');
  const entry = JSON.parse(await readFile(entryPath, 'utf8'));
  Object.assign(entry, {
    author: AUTHOR,
    projectStatus: project.status || '',
    repository: project.repository || '',
    demoUrl: project.demoUrl || '',
    startedAt: project.startedAt || '',
    endedAt: project.endedAt || '',
  });
  await writeJson(entryPath, entry);
  return entry;
}

async function stageProjects(projects) {
  const staged = [];
  for (const [slug, project] of Object.entries(projects)) {
    const pkgDir = join(WORK_DIR, slug);
    await ensureDir(WORK_DIR);
    await runTool('import-content.mjs', [
      join(SOURCE_DIR, 'projects', `${slug}.md`),
      '--out', pkgDir,
      '--phase', 'logic',
      '--section', 'showcase',
      '--kind', 'project',
      '--type', 'article',
      '--title', project.title,
      '--summary', project.summary,
      '--date', project.date,
      '--tags', (project.tags || []).join(','),
      '--status', 'published',
      '--author', AUTHOR,
      '--force',
    ]);
    await patchPackage(pkgDir, project, slug);
    await runTool('build-documents.mjs', [pkgDir]);
    const entry = await patchEntryDocument(pkgDir, project);
    staged.push({ slug, entry });
  }
  await writeJson(join(WORK_DIR, 'manifest.json'), {
    generatedAt: nowIso(),
    projects: Object.fromEntries(staged.map(({ slug, entry }) => [slug, {
      entryId: entry.id,
      path: entry.path,
      title: entry.title,
    }])),
  });
  return staged;
}

async function stageShowcase(showcase, projectIds) {
  const pkgDir = join(WORK_DIR, 'showcase');
  const documentsDir = join(pkgDir, 'documents');
  const existing = await readJson(join(pkgDir, 'package.json'));
  const entryId = existing?.entryId || ulid();
  const now = nowIso();
  const entry = buildShowcaseEntry({ entryId, showcase, projectIds, now });
  const body = buildShowcaseBody({ entryId, intro: showcase.intro, now });
  await ensureDir(documentsDir);
  await writeJson(join(documentsDir, 'entry.json'), entry);
  await writeJson(join(documentsDir, 'body.json'), body);
  // 展示页没有独立页面，不写 route / search-doc / assets。
  for (const stale of ['routes.json', 'search-doc.json', 'assets.json', 'asset-files.json', 'taxonomy.json']) {
    await rm(join(documentsDir, stale), { force: true });
  }
  await writeJson(join(pkgDir, 'package.json'), {
    schemaVersion: 1,
    entryId,
    kind: 'page',
    phase: 'logic',
    section: 'showcase',
    slug: entry.slug,
    path: entry.path,
    title: entry.title,
    summary: entry.summary,
    date: String(entry.publishedAt).slice(0, 10),
    status: entry.status,
    updatedAt: now,
  });
  return entry;
}

async function stage() {
  const showcase = JSON.parse(await readFile(join(SOURCE_DIR, 'showcase.json'), 'utf8'));
  const projects = JSON.parse(await readFile(join(SOURCE_DIR, 'projects.json'), 'utf8'));
  const wanted = (showcase.projects || []).filter((slug) => projects[slug]);
  const missing = (showcase.projects || []).filter((slug) => !projects[slug]);
  if (missing.length) {
    throw new Error(`showcase.projects 里有未定义的项目：${missing.join(', ')}`);
  }
  const staged = await stageProjects(Object.fromEntries(wanted.map((slug) => [slug, projects[slug]])));
  const projectIds = staged.map(({ entry }) => entry.id);
  const showcaseEntry = await stageShowcase(showcase, projectIds);
  console.log(`已生成 ${staged.length} 个项目 + 1 个展示页 → ${WORK_DIR}`);
  return { showcase, projects, staged, showcaseEntry };
}

async function copyShell() {
  await rm(PREVIEW_DIR, { recursive: true, force: true });
  await ensureDir(PREVIEW_DIR);
  for (const file of ['index.html', '404.html', 'preview-server.mjs', 'robots.txt', 'feed.xml', 'sitemap.xml']) {
    try {
      await cp(join(ROOT, file), join(PREVIEW_DIR, file));
    } catch {
      // 产物可能还没生成；预览只要求核心壳层存在。
    }
  }
  for (const dir of ['core', 'assets', 'content', 'moment', 'series']) {
    try {
      await cp(join(ROOT, dir), join(PREVIEW_DIR, dir), { recursive: true, force: true });
    } catch {
      // 同上：content / moment / series 在首次物化前可能不存在。
    }
  }
  await ensureDir(join(PREVIEW_DIR, 'data'));
  await cp(join(ROOT, 'data', 'site.json'), join(PREVIEW_DIR, 'data', 'site.json'));
}

function renderPreviewDocument({ title, html }) {
  return `<!DOCTYPE html>
<html lang="zh-CN" data-phase="logic">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title} · BIFROST</title>
<link rel="stylesheet" href="/core/style.css">
</head>
<body>
<!--bifrost:fragment:start-->
<article class="article-surface">${html}</article>
<!--bifrost:fragment:end-->
</body>
</html>
`;
}

async function preview({ staged, showcase, showcaseEntry }) {
  const base = JSON.parse(await readFile(SITE_INDEX, 'utf8'));
  await copyShell();

  const projectCards = [];
  await ensureDir(join(PREVIEW_DIR, 'content'));
  await ensureDir(join(PREVIEW_DIR, 'content', 'media'));
  for (const { slug, entry } of staged) {
    const pkgDir = join(WORK_DIR, slug);
    const body = JSON.parse(await readFile(join(pkgDir, 'documents', 'body.json'), 'utf8'));
    projectCards.push(buildProjectCard(entry, body));

    // 项目页：把正文里的 media/ 指到预览目录的 /content/media/。
    const markdown = String(body.markdown || '').replaceAll('](media/', '](/content/media/');
    const html = renderMarkdown(markdown);
    await writeFile(join(PREVIEW_DIR, 'content', `${slug}.html`), renderPreviewDocument({
      title: entry.title,
      html,
    }), 'utf8');

    const mediaDir = join(pkgDir, 'media');
    let mediaFiles = [];
    try {
      mediaFiles = await readdir(mediaDir);
    } catch {
      mediaFiles = [];
    }
    for (const file of mediaFiles) {
      await cp(join(mediaDir, file), join(PREVIEW_DIR, 'content', 'media', file), { force: true });
    }
  }

  const projectIds = new Set(projectCards.map((card) => card.entryId));
  const entries = (base.entries || []).filter((entry) => !projectIds.has(entry.entryId));
  base.entries = [...projectCards, ...entries];
  base.showcase = {
    entryId: showcaseEntry.id,
    intro: showcase.intro,
    techStack: showcase.techStack || [],
    projectIds: projectCards.map((card) => card.entryId),
    noteTopics: showcase.noteTopics || [],
  };
  base.generated = nowIso();
  await writeJson(join(PREVIEW_DIR, 'data', 'site-index.json'), base);
  console.log(`本地预览已生成 → ${PREVIEW_DIR}`);
  console.log(`启动：node "${join(PREVIEW_DIR, 'preview-server.mjs')}" 8010 --no-open`);
}

async function push() {
  await runTool('blob-push.mjs', [WORK_DIR]);
  await runTool('cosmos-push.mjs', [WORK_DIR]);
  console.log('已上传媒体并写入 Cosmos。下一步：node tools/materialize-site.mjs --out site-build');
}

async function main() {
  const { showcase, staged, showcaseEntry } = await stage();
  if (flag('preview')) {
    await preview({ staged, showcase, showcaseEntry });
  }
  if (flag('push')) {
    await push();
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    console.error(`[seed-logic-showcase] ${error.message}`);
    process.exitCode = 1;
  });
}
