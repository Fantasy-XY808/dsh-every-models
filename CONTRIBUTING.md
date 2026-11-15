# 贡献指南

感谢补充模型或改进插件。提交前请先阅读 [CATALOG.md](docs/CATALOG.md)。

## 补充模型

1. 找到对应厂商文件：`data/models/<vendor>.json`。
2. 按现有格式新增条目，至少提供 `id`、`displayName`、`family`、`contextWindow`、`maxOutput`、`modalities`。
3. `releaseDate` 必须在 `2013-01-01` 到 `2026-11-14` 之间；不确定日期时宁可省略，不要编造。
4. 对话模型请提供 `reasoning`；旗舰模型可以包含 `max` / `ultra` 档。
5. 蒸馏模型使用真实名称并包含 `distill`；不要用脚本批量生成 AWQ/GPTQ/GGUF 包装条目。
6. 新建厂商文件后运行 `npm run index`，或在 PR 中说明由维护者重建。

### 数据质量

- 优先官方模型页、官方 API 文档、官方发布博客、Hugging Face 模型卡。
- 参数、上下文、输出上限和发布日期尽量使用公开值；历史条目允许近似，但要在 PR 描述中说明。
- 不要收录无法确认的型号、私有部署代号或纯营销名称。
- 描述使用中性中文，避免“仅展示”“不可用”“历史模型”“占位”等 UI 提示词。

## 代码

- Host 代码在 `index.js`，Web 代码在 `client.js`；
- 保持无构建步骤、无第三方运行时依赖；
- 不修改真实 provider 配置、凭据或消息 `source.*` 字段；
- 新包装/监听逻辑必须在插件卸载时恢复；
- 新增 UI 文案请同时补 `locale/zh.json` 与 `locale/en.json`。

## 校验

```bash
npm run validate
npm run index
node --check index.js
node --check client.js
```

`npm run validate` 必须通过。若新增模型后 `index.json` 数量不一致，先运行 `npm run index` 再提交。

## PR 检查清单

- [ ] 新增模型使用真实公开 ID，没有生成式包装条目
- [ ] 日期、上下文、输出上限是合理值
- [ ] 蒸馏模型包含 `distill`，量化/打包条目只有公开名称才收录
- [ ] 描述没有禁用提示词
- [ ] `npm run validate` 通过
- [ ] `node --check index.js` 与 `node --check client.js` 通过
- [ ] PR 描述包含来源链接和不确定项

## 发布说明

发布前请更新：

- `package.json` 的 `version`
- `CHANGELOG.md`
- 如目录数量明显变化，同步 README 中的统计
- GitHub 仓库地址、插件市场描述和图标
