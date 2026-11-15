# 模型目录格式与维护

目录由 `data/models/<vendor>.json` 和 `data/index.json` 组成。前者按厂商拆分，后者是启动时读取的轻量索引。

## 目录结构

```text
data/
  index.json                 厂商索引（slug、显示名、文件、数量）
  models/
    openai.json
    anthropic.json
    google.json
    deepseek.json
    ...
```

`index.json` 由 `npm run index` 生成，不要手工维护：

```json
{
  "providers": [
    { "slug": "openai", "name": "OpenAI", "file": "models/openai.json", "count": 158 }
  ]
}
```

## 单文件格式

```json
{
  "name": "OpenAI",
  "models": [
    {
      "id": "gpt-6-astra",
      "displayName": "GPT-6 Astra",
      "family": "GPT-6",
      "releaseDate": "2026-09-03",
      "contextWindow": 1000000,
      "maxOutput": 128000,
      "modalities": ["text", "image"],
      "parameters": "未公开",
      "description": "OpenAI 旗舰模型。",
      "reasoning": {
        "efforts": [
          { "id": "low", "name": "Low" },
          { "id": "medium", "name": "Medium" },
          { "id": "high", "name": "High" },
          { "id": "max", "name": "Max" },
          { "id": "ultra", "name": "Ultra" }
        ],
        "defaultEffort": "max"
      }
    }
  ]
}
```

## 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | provider 内唯一的公开模型 ID；同一文件内不可重复 |
| `displayName` | 是 | 模型选择器与设置页显示的名称 |
| `family` | 是 | 家族/系列，用于分组统计和话术选择 |
| `releaseDate` | 建议 | `YYYY-MM-DD`，必须位于 `2013-01-01` 至 `2026-11-14` |
| `contextWindow` | 是 | 正整数，单位 token；嵌入模型可用最大输入 token |
| `maxOutput` | 是 | 正整数，单位 token；嵌入/重排可用向量维度等约定值 |
| `modalities` | 是 | `["text"]` 或 `["text","image"]` |
| `parameters` | 否 | 人类可读参数量，如 `671B / 37B active` |
| `description` | 否 | 中性的中文说明；不要写营销免责声明 |
| `reasoning` | 否 | 推理档位；对话模型应提供，旗舰可加 `max` / `ultra` |
| `variantOf` | 否 | 内部来源标记，不展示；生成式包装条目现已禁用 |

## 分组规则

插件不在数据文件里写分组，而是在 Host 侧按以下规则生成：

1. **厂商分组**：每个 `data/models/<vendor>.json` 对应一个厂商分组，分组名取文件里的 `name`。
2. **分页**：单个厂商超过 80 条时按 `displayName` 排序后切页，路由 id 形如 `dsh-every-models-v-openai-2`，显示名形如 `OpenAI · 2`。
3. **蒸馏模型**：`id`、`displayName`、`family` 中含 `distill` 的条目从厂商组中移出，统一进入最后的 `蒸馏模型` 分组，按名称 A–Z 排序。
4. **DeepSeek**：DeepSeek 保持独立厂商分组；`cordis.patch.yml` 将 `dsh-every-models-v-deepseek` 映射到 DeepSeek 账号数据源。
5. **排序**：厂商组追加在所有真实 provider 之后；组内按 `displayName` 升序，其次按 `id`。

## 收录原则

- 只收公开可查的模型条目：官方发布、公开权重、公开 API、公开研究版本。
- 不批量生成 AWQ/GPTQ/GGUF 等包装条目；如确有公开命名，按真实 ID 单独收录。
- 蒸馏模型保留真实名称；量化/打包版本只在有公开名称时收录。
- 2026 条目来自公开资料；无法确认的型号不要编造。
- `contextWindow`、`maxOutput`、发布日期尽量取自公开资料；历史条目允许近似，但不要明显违背常识。
- 描述保持中性，不使用“仅展示”“不可用”“历史模型”“占位”等用于 UI 的提示词。

## 新增/修改模型

1. 在对应厂商文件中新增条目，保证 `id` 不重复。
2. 更新 `releaseDate`、上下文、输出上限、模态和推理档位。
3. 运行：

   ```bash
   npm run validate
   npm run index
   ```

4. 提交 PR 时说明模型名称、发布日期和来源链接。

## 新增厂商

1. 新建 `data/models/<slug>.json`，写入 `name` 和 `models`。
2. 运行 `npm run index` 让 `index.json` 收录该厂商。
3. 如果厂商有特殊的余额/数据源映射，在 `cordis.patch.yml` 的 `usage-state` 映射中补充对应 provider 分组 id。

## 校验

`npm run validate` 会检查：

- JSON 可解析；
- 每个文件内 `id` 唯一、全局厂商/ID 对唯一；
- 日期格式与范围；
- `contextWindow` / `maxOutput` 为正整数；
- `modalities` 合法；
- 字段和禁用文案；
- `index.json` 与文件数量一致。

校验失败会输出文件位置，修复后重新运行即可。
