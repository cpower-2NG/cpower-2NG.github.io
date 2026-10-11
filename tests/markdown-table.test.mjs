import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../tools/lib/markdown.mjs';

test('表格单元格内联代码中的转义竖线（\\|）不切分列', () => {
  const html = renderMarkdown(
    '| 现象 | 检查项 |\n|---|---|\n| 连接被拒 | 驱动是否已启动（`ss -lntp \\| grep 5000`） |',
  );
  assert.equal((html.match(/<td>/g) || []).length, 2);
  assert.ok(html.includes('<code>ss -lntp | grep 5000</code>'));
});

test('不含转义竖线的普通表格不受影响', () => {
  const html = renderMarkdown('| a | b |\n|---|---|\n| 1 | 2 |');
  assert.equal((html.match(/<td>/g) || []).length, 2);
});
