# 心得 · 选题草稿

这里只放选题和素材位置，不放正文。正文写完后走 `tools/import-content.mjs --phase logic --section notes` 进内容管线。

## 1. 真机抓取验收：判据、假绿灯与 fail-closed

写 UR5 抓取里“怎么算成功”这件事：为什么自测数字不可信，验收门怎么定，为什么终态要用两个差异较大的巡检位独立测量，判分脚本为什么要做变异测试，以及哪些状态下系统应该拒绝运动。

素材：`imports/logic/raw/yolo_ros_original/docs/技术文档-真机视觉抓取实验.md`、`实验记录-从审计到第一次抓取.md`。

## 2. 把 VN 内容管线放在引擎之外

写《月的另一侧》为什么把 JSON 作为运行唯一权威：演出稿 → `draft2json` → `validate` → `json2view` 回读，Unity 只消费 JSON。可以展开讲内容与引擎解耦、写稿和试读的迭代成本，以及为什么不用 ScriptableObject 存剧情。

素材：`C:\Users\29673\Documents\ChatGPT\「月的另一侧」秘封同人企划\企划文档\06_程序框架设计.md`、`tools/pipeline/README.md`。

## 3. 双位面个人站：展示与阅读为什么要分开

写 BIFROST 的 Logic / Fantasy 分层：两类内容的服务对象不同，共享壳层但不共享信息流；静态物化保证可读，检索与互动走 API，位面切换只改变默认内容与视觉语义。

素材：`docs/design/00-overview.md`、`docs/design/30-frontend.md`、`docs/design/10-data-design.md`。
