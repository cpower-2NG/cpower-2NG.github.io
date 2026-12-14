# BIFROST

双位面个人站：**Logic** 技术档案 / **Fantasy** 阅读回廊。

线上：<https://cpower-2ng.github.io>

![Logic 展示页](docs/assets/readme-logic.png)

## 里面有什么

- **Logic**：项目、技术文档、心得、算法
- **Fantasy**：日常、漫评、活动纪录、杂记、档案馆
- **阅读**：杂志式分区、动态流、系列页、KaTeX、图片预览、PDF 出版物
- **查找**：搜索面板（关键词 / 分类 / 标签 / 时间）+ Azure AI Search 分面
- **互动**：评论、点赞、阅读数；后端不可用时自动隐藏
- **管理**：Entra 登录的管理台；上传、条目 / 系列 / 标签 / 动态管理、发布
- **同步**：QQ 空间动态抓取、审查、发布

## 结构

```text
内容源 → Blob → Cosmos（权威） → 静态物化 → GitHub Pages
                                      └→ Azure AI Search（检索 / 分面）
                                      └→ Azure Functions（评论 / 点赞 / 管理）
```

阅读页只依赖静态产物；列表、搜索和分面走检索层；评论与点赞走互动接口。

## 技术栈

Node.js · Azure Functions · Cosmos DB · Azure AI Search · Blob Storage · Container Apps Jobs · Bicep · Playwright · GitHub Pages

## 本地开发

```powershell
./preview.cmd            # 默认 http://localhost:8000/
node --test tests/*.test.mjs
node tests/e2e/site-navigation.mjs
```

内容管线（导入 → Blob → Cosmos → 静态物化 → Pages）见 [docs/design/40-migration-ops.md](docs/design/40-migration-ops.md)。

## 设计文档

| 文档 | 内容 |
| --- | --- |
| [docs/design/00-overview.md](docs/design/00-overview.md) | 总览、术语表、模块地图与决策记录 |
| [docs/design/10-data-design.md](docs/design/10-data-design.md) | 内容模型、分类体系、数据库组织与检索投影 |
| [docs/design/20-backend.md](docs/design/20-backend.md) | 后端服务边界与契约 |
| [docs/design/30-frontend.md](docs/design/30-frontend.md) | 前端呈现契约与交互结构 |
| [docs/design/40-migration-ops.md](docs/design/40-migration-ops.md) | 迁移策略、云资源、本地开发与验证 |
| [docs/handover.md](docs/handover.md) | 未实现功能清单与接手入口 |
| [docs/AZURE_SETUP.md](docs/AZURE_SETUP.md) | Azure 资源创建、Entra 登录与 QQ 同步部署 |

## 目录

```text
core/          前端引擎、样式与交互脚本
content/       物化后的内容页
content-src/   内容源（Markdown 与导入数据）
data/          站点配置与内容索引
api/           Azure Functions 互动与管理接口
sync/          QQ 云端同步器
infra/         Bicep 基础设施模板
tools/         导入、物化、发布与校验脚本
tests/         单元与浏览器测试
```

## 项目状态

静态站点、Azure 互动接口、管理台、基础设施模板、QQ 云端同步与自动部署 workflow 均已落地。内容以 Cosmos 为权威，Git 只存源码与发布快照。
