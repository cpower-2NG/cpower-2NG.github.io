import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildProjectCard,
  buildShowcaseBody,
  buildShowcaseEntry,
} from '../tools/seed-logic-showcase.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const sourceDir = join(root, 'content-src', 'logic');

const showcase = JSON.parse(await readFile(join(sourceDir, 'showcase.json'), 'utf8'));
const projects = JSON.parse(await readFile(join(sourceDir, 'projects.json'), 'utf8'));

const FORBIDDEN = [
  '许榕鑫',
  '深圳技术大学',
  '17750291579',
  'GPA',
  '专业排名',
  '国家二等奖',
  '全国第 20',
  'ResumeCraft',
  '2028 届',
];

test('展示页只带极简字段，不写工作记录与名片图', () => {
  const entry = buildShowcaseEntry({
    entryId: '01TEST',
    showcase,
    projectIds: ['01A', '01B', '01C', '01D'],
    now: '2026-12-14T00:00:00.000Z',
  });
  assert.equal(entry.kind, 'page');
  assert.equal(entry.phase, 'logic');
  assert.equal(entry.section, 'showcase');
  assert.equal(entry.status, 'published');
  assert.equal(entry.author, 'Cpower_2NG');
  assert.deepEqual(entry.projects, ['01A', '01B', '01C', '01D']);
  assert.equal(entry.noteTopics.length, 3);
  assert.equal(entry.techStack.length, 5);
  assert.equal(entry.workLog, undefined);
  assert.equal(entry.cardImage, undefined);
  assert.ok(entry.intro.includes('Cpower_2NG'));
});

test('展示页正文能渲染成 HTML', () => {
  const body = buildShowcaseBody({
    entryId: '01TEST',
    intro: showcase.intro,
    now: '2026-12-14T00:00:00.000Z',
  });
  assert.equal(body.id, 'body');
  assert.equal(body.entryId, '01TEST');
  assert.ok(body.html.includes('<p>'));
  assert.ok(body.wordCount > 0);
  assert.ok(body.readingMinutes >= 1);
});

test('项目卡带状态 / 仓库 / 演示字段', () => {
  const card = buildProjectCard({
    id: '01A',
    entryId: '01A',
    path: '/content/ur5-robotics.html',
    slug: 'ur5-robotics',
    title: 'UR5 视觉抓取与堆叠',
    summary: 'summary',
    publishedAt: '2026-12-14T00:00:00+08:00',
    phase: 'logic',
    section: 'showcase',
    kind: 'project',
    tags: ['ROS 2'],
    projectStatus: '进行中',
    repository: 'https://github.com/cpower-2NG/UR5-robotics',
    demoUrl: '',
    startedAt: '2026-05',
    endedAt: '',
  }, { wordCount: 1200, readingMinutes: 3, text: '正文' });
  assert.equal(card.projectStatus, '进行中');
  assert.equal(card.repository, 'https://github.com/cpower-2NG/UR5-robotics');
  assert.equal(card.date, '2026-12-14');
  assert.equal(card.minutes, 3);
  assert.equal(card.tags.length, 1);
});

test('四个项目都有正文与元数据', async () => {
  const files = await readdir(join(sourceDir, 'projects'));
  for (const slug of showcase.projects) {
    assert.ok(files.includes(`${slug}.md`), `缺少 ${slug}.md`);
    assert.ok(projects[slug], `projects.json 缺少 ${slug}`);
    assert.ok(projects[slug].title);
    assert.ok(projects[slug].summary);
    assert.ok(projects[slug].status);
  }
});

test('新内容不出现姓名 / 学校 / 电话 / 奖项 / GPA', async () => {
  const files = [
    join(sourceDir, 'showcase.json'),
    join(sourceDir, 'projects.json'),
    join(sourceDir, 'notes', 'README.md'),
    ...showcase.projects.map((slug) => join(sourceDir, 'projects', `${slug}.md`)),
  ];
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    for (const forbidden of FORBIDDEN) {
      assert.ok(!text.includes(forbidden), `${file} 不应出现「${forbidden}」`);
    }
  }
});
