/**
 * dsh-every-models — browser half.
 *
 * The catalog itself reaches the picker through the Host's LLM directory.
 * This half adds the full metadata card at the end of the Models settings
 * page. It reads the Host catalog endpoint and never touches assistant
 * messages, message sources, or other plugins' decorations.
 */
window.__ModuleLoader__.load({
  id: 'dsh-every-models',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-every-models'
    const ENDPOINT = '/api/dsh-every-models/catalog'
    const PREFERRED = ['deepseek', 'openai', 'anthropic', 'google', 'meta', 'mistral', 'alibaba', 'baidu', 'zhipu']

    const COPY = {
      zh: {
        'catalog.title': '全部模型',
        'catalog.intro': '当前安装中可选的模型，按厂商分组。',
        'catalog.count': '{count} 个模型 · {providers} 个厂商',
        'catalog.search': '搜索模型',
        'catalog.empty': '没有匹配的模型。',
        'catalog.loading': '正在载入模型…',
        'catalog.error': '模型目录加载失败，请稍后重试。',
        'catalog.context': '上下文 {value}',
        'catalog.output': '输出 {value}',
        'catalog.params': '参数 {value}',
        'catalog.reasoning': '推理 {value}',
        'catalog.modalities': '{value} 输入',
        'handoff.title': '假模型对话接力',
        'handoff.desc': '切换到真实模型后，给真实模型附上一段说明：此前哪些回复来自虚构模型。历史消息本身始终保留。',
        'handoff.error': '设置保存失败，请稍后重试。',
        'hidden.show': '显示隐藏信息',
        'hidden.hide': '隐藏隐藏信息',
        'guide.text': '参数指南：在消息里用 &①思考秒,②未缓存,③缓存读,④输出,⑤缓存%,⑥上下文%,⑦费用￥,⑧用时,⑨TTFT,⑩TPS,⑪标题,⑫回复,{⑬思考}& 包裹参数即可，留空自动',
        'library.open': '全部模型',
        'library.close': '收起',
        'library.search': '搜索模型名称、ID 或厂商',
        'library.loading': '正在载入…',
        'library.empty': '没有匹配的模型。',
        'library.more': '加载更多',
        'library.total': '{count} 个模型',
        'library.select': '选择 {name}',
        'library.loadError': '模型列表加载失败，请稍后重试。',
        'library.selectError': '切换模型失败，请稍后重试。',
        'library.noSession': '当前会话还没有准备好。',
      },
      en: {
        'catalog.title': 'All models',
        'catalog.intro': 'Models available in this installation, grouped by provider.',
        'catalog.count': '{count} models · {providers} providers',
        'catalog.search': 'Search models',
        'catalog.empty': 'No matching models.',
        'catalog.loading': 'Loading models…',
        'catalog.error': 'Could not load the catalog. Try again later.',
        'catalog.context': 'Context {value}',
        'catalog.output': 'Output {value}',
        'catalog.params': 'Parameters {value}',
        'catalog.reasoning': 'Reasoning {value}',
        'catalog.modalities': '{value} input',
        'handoff.title': 'Fictional-model handoff',
        'handoff.desc': 'When you switch to a real model, add a note naming the fictional models behind earlier replies. The history itself is always kept.',
        'handoff.error': 'Could not save the setting. Try again later.',
        'hidden.show': 'Show hidden text',
        'hidden.hide': 'Hide hidden text',
        'guide.text': 'Param guide: wrap &①thinking,②uncached,③cache read,④output,⑤cache%,⑥context%,⑦cost￥,⑧duration,⑨TTFT,⑩TPS,⑪title,⑫reply,{⑬thinking}& in a message — comma-separated, blank = auto',
        'library.open': 'All models',
        'library.close': 'Collapse',
        'library.search': 'Search model name, ID, or vendor',
        'library.loading': 'Loading…',
        'library.empty': 'No matching models.',
        'library.more': 'Load more',
        'library.total': '{count} models',
        'library.select': 'Select {name}',
        'library.loadError': 'Could not load models. Try again later.',
        'library.selectError': 'Could not switch models. Try again later.',
        'library.noSession': 'This session is not ready yet.',
      },
    }

    const CSS = `
.dsh-every-models-card{margin-top:18px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-module-platform);padding:16px;color:var(--dsw-alias-label-primary)}
.dsh-every-models-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.dsh-every-models-title{margin:0;font-size:14px;font-weight:500;line-height:22px}
.dsh-every-models-intro{margin:2px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-count{flex:none;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.dsh-every-models-search{display:block;margin:12px 0 4px}
.dsh-every-models-search input{box-sizing:border-box;width:100%;height:34px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-module-base);color:var(--dsw-alias-label-primary);padding:0 11px;font:inherit;font-size:13px;outline:none}
.dsh-every-models-search input:focus{border-color:var(--dsw-alias-border-l1)}
.dsh-every-models-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.dsh-every-models-groups{display:flex;flex-direction:column;gap:2px;margin-top:4px}
.dsh-every-models-group{border-top:1px solid var(--dsw-alias-border-l2);padding:6px 0}
.dsh-every-models-group:first-child{border-top:0}
.dsh-every-models-group-head{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;list-style:none;padding:4px 0;width:100%;border:0;background:transparent;color:inherit;font:inherit;text-align:left}
.dsh-every-models-group-head:hover .dsh-every-models-group-name{color:var(--dsw-alias-label-primary)}
.dsh-every-models-group-name{font-size:13px;font-weight:500}
.dsh-every-models-group-count{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-list{list-style:none;margin:4px 0 6px;padding:0;max-height:340px;overflow:auto}
.dsh-every-models-row{padding:8px 2px;border-top:1px solid var(--dsw-alias-border-l2)}
.dsh-every-models-row:first-child{border-top:0}
.dsh-every-models-row-main{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.dsh-every-models-name{font-size:13px;line-height:19px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-every-models-id{flex:none;font-family:var(--dsw-font-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;color:var(--dsw-alias-label-tertiary);max-width:52%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-every-models-desc{margin:2px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dsh-every-models-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px}
.dsh-every-models-chip{font-size:11px;line-height:18px;padding:0 7px;border-radius:5px;background:var(--dsw-alias-bg-module-base);color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.dsh-every-models-empty{margin:12px 0 2px;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-library{display:flex;flex-direction:column;gap:6px;padding:4px 0 2px}
.dsh-every-models-library-trigger{display:flex;align-items:center;justify-content:space-between;width:100%;box-sizing:border-box;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:22px;padding:7px 8px;border-radius:7px;cursor:pointer;text-align:left}
.dsh-every-models-library-trigger:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-every-models-library-trigger:disabled{opacity:.5;cursor:default}
.dsh-every-models-library-chevron{color:var(--dsw-alias-label-tertiary);font-size:11px}
.dsh-every-models-library-panel{border:1px solid var(--dsw-alias-border-l2);border-radius:9px;padding:8px;background:var(--dsw-alias-bg-module-base)}
.dsh-every-models-library-search{box-sizing:border-box;width:100%;height:32px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary);padding:0 9px;font:inherit;font-size:12px;outline:none}
.dsh-every-models-library-search:focus{border-color:var(--dsw-alias-border-l1)}
.dsh-every-models-library-list{list-style:none;margin:7px 0 0;padding:0;max-height:300px;overflow:auto}
.dsh-every-models-library-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;padding:6px 5px;border-radius:6px;cursor:pointer}
.dsh-every-models-library-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-every-models-library-row[data-selecting]{opacity:.55}
.dsh-every-models-library-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:18px}
.dsh-every-models-library-vendor{flex:none;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-every-models-library-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-library-more{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;padding:5px 4px;cursor:pointer;border-radius:5px}
.dsh-every-models-library-more:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-every-models-library-error{margin:6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:17px}
.dsh-every-models-setting{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-top:12px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l2)}
.dsh-every-models-setting-copy{min-width:0}
.dsh-every-models-setting-title{font-size:13px;font-weight:500;line-height:20px}
.dsh-every-models-setting-desc{margin:2px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-setting-error{margin:4px 0 0;font-size:11px;line-height:17px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-switch{position:relative;flex:none;display:inline-flex;align-items:center;width:36px;height:20px;margin-top:2px;cursor:pointer}
.dsh-every-models-switch input{position:absolute;width:1px;height:1px;opacity:0}
.dsh-every-models-switch-track{box-sizing:border-box;display:flex;align-items:center;width:36px;height:20px;padding:2px;border-radius:999px;background:var(--dsw-alias-border-l2);transition:background .15s}
.dsh-every-models-switch-thumb{width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-bg-module-platform);box-shadow:0 1px 2px rgba(0,0,0,.2);transform:translateX(0);transition:transform .15s}
.dsh-every-models-switch input:checked+.dsh-every-models-switch-track{background:var(--dsw-alias-button-primary-fill,#4d6bfe)}
.dsh-every-models-switch input:checked+.dsh-every-models-switch-track .dsh-every-models-switch-thumb{transform:translateX(16px)}
.dsh-every-models-switch input:focus-visible+.dsh-every-models-switch-track{outline:2px solid var(--dsw-alias-border-l1);outline-offset:2px}
.dsh-every-models-switch input:disabled+.dsh-every-models-switch-track{opacity:.55;cursor:default}
.dsh-every-models-hidden-node{display:none}
.dsh-every-models-hidden-node[data-dsh-hidden-open]{display:inline}
.dsh-every-models-hidden-action{padding:5px 10px;border:0;border-radius:999px;background:var(--dsw-alias-button-floating-fill);box-shadow:var(--dsw-elevation-panel);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);cursor:pointer}
.dsh-every-models-hidden-action:hover{background:var(--dsw-alias-button-floating-hover)}
.dsh-every-models-placeholder{display:block;white-space:normal}
.dsh-every-models-placeholder-primary{display:block}
.dsh-every-models-placeholder-guide{display:block;color:var(--dsw-alias-label-caption);overflow-wrap:anywhere}
[data-input-scroll]>:has(.dsh-every-models-placeholder[data-guide]){display:grid}
[data-input-scroll]>:has(.dsh-every-models-placeholder[data-guide])>[data-phase]{grid-area:1/1}
[data-input-scroll]>:has(.dsh-every-models-placeholder[data-guide])>[data-composer-placeholder]{position:static;grid-area:1/1;box-sizing:border-box;display:block;padding:4px 8px 0 14px;white-space:normal;overflow:visible;text-overflow:clip;-webkit-line-clamp:unset;line-clamp:none}
`

    /** The message bubble that owns the hidden text currently offered in the menu. */
    let hiddenSource = null
    /** Right-click target recorded before the Chat text-interaction dispatcher runs. */
    let contextTarget = null

    function hiddenEscaped(text, index) {
      let slashes = 0
      for (let cursor = index - 1; cursor >= 0 && text[cursor] === '\\'; cursor--) slashes++
      return slashes % 2 === 1
    }

    function nextHidden(text, from) {
      let cursor = from
      while (cursor < text.length) {
        const start = text.indexOf('&', cursor)
        if (start < 0) return undefined
        if (hiddenEscaped(text, start)) {
          cursor = start + 1
          continue
        }
        let search = start + 1
        let end = -1
        while (search < text.length) {
          end = text.indexOf('&', search)
          if (end < 0) break
          if (!hiddenEscaped(text, end)) break
          search = end + 1
        }
        if (end < 0) return undefined
        const value = text.slice(start + 1, end)
        if (value.trim().length > 0) return { start, end: end + 1, value }
        cursor = end + 1
      }
      return undefined
    }

    function unescapeHidden(text) {
      return text.replace(/\\([\\&,{}])/gu, '$1')
    }

    /** Hides `&...&` in sent user text; the composer keeps the literal spelling. */
    const hiddenRule = {
      id: 'dsh-every-models-hidden',
      order: 10,
      match(text, from) {
        const found = nextHidden(text, from)
        if (found === undefined) return undefined
        return {
          id: 'dsh-every-models-hidden',
          start: found.start,
          end: found.end,
          data: { text: found.value },
        }
      },
    }

    function hiddenNodesIn(source) {
      return source instanceof Element
        ? [...source.querySelectorAll('[data-dsh-hidden-node]')]
        : []
    }

    function HiddenText({ node, raw, interactive }) {
      if (!interactive) return h('span', null, raw)
      // Key by the hidden payload so a revealed old message cannot carry its
      // open state into a later message that reuses the same slot.
      return h('span', {
        key: node.data.text,
        className: 'dsh-every-models-hidden-node',
        'data-dsh-hidden-node': '',
      }, unescapeHidden(node.data.text))
    }

    function HiddenTextAction({ trigger, dismiss, t }) {
      if (trigger !== 'contextmenu' || hiddenSource === null) return null
      const nodes = hiddenNodesIn(hiddenSource)
      if (nodes.length === 0) return null
      const open = nodes.every(node => node.hasAttribute('data-dsh-hidden-open'))
      return h('button', {
        type: 'button',
        className: 'dsh-every-models-hidden-action',
        onPointerDown: event => event.preventDefault(),
        onClick: () => {
          for (const node of nodes) {
            if (open) node.removeAttribute('data-dsh-hidden-open')
            else node.setAttribute('data-dsh-hidden-open', '')
          }
          dismiss()
        },
      }, open ? t('hidden.hide') : t('hidden.show'))
    }

    function useSettings() {
      const [state, setState] = React.useState({ status: 'loading', handoff: true, error: null })
      React.useEffect(() => {
        let alive = true
        fetch('/api/dsh-every-models/settings', { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error(`settings ${String(response.status)}`)
            return response.json()
          })
          .then((payload) => {
            if (alive) setState({ status: 'ready', handoff: payload?.handoff !== false, error: null })
          })
          .catch((error) => {
            if (alive) {
              setState({
                status: 'error',
                handoff: true,
                error: error instanceof Error ? error.message : String(error),
              })
            }
          })
        return () => { alive = false }
      }, [])
      const update = React.useCallback(async (handoff) => {
        setState(previous => ({ ...previous, status: 'saving', handoff, error: null }))
        try {
          const response = await fetch('/api/dsh-every-models/settings', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ handoff }),
          })
          const payload = await response.json().catch(() => ({}))
          if (!response.ok) throw new Error(payload?.error ?? `settings ${String(response.status)}`)
          setState({ status: 'ready', handoff: payload?.handoff !== false, error: null })
        } catch (error) {
          setState(previous => ({
            ...previous,
            status: 'error',
            handoff: !handoff,
            error: error instanceof Error ? error.message : String(error),
          }))
        }
      }, [])
      return { ...state, update }
    }

    function HandoffSetting({ t }) {
      const settings = useSettings()
      return h('div', { className: 'dsh-every-models-setting' },
        h('div', { className: 'dsh-every-models-setting-copy' },
          h('div', { className: 'dsh-every-models-setting-title' }, t('handoff.title')),
          h('p', { className: 'dsh-every-models-setting-desc' }, t('handoff.desc')),
          settings.status === 'error'
            ? h('p', { className: 'dsh-every-models-setting-error', role: 'status', title: settings.error ?? undefined }, t('handoff.error'))
            : null,
        ),
        h('label', { className: 'dsh-every-models-switch' },
          h('input', {
            type: 'checkbox',
            checked: settings.handoff,
            disabled: settings.status === 'loading' || settings.status === 'saving',
            'aria-label': t('handoff.title'),
            onChange: event => { void settings.update(event.target.checked) },
          }),
          h('span', { className: 'dsh-every-models-switch-track' },
            h('span', { className: 'dsh-every-models-switch-thumb' }),
          ),
        ),
      )
    }

    function formatTokens(value) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return ''
      if (value >= 1_000_000) {
        const scaled = value / 1_000_000
        return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}M`
      }
      if (value >= 1_000) {
        const scaled = value / 1_000
        return `${Number.isInteger(scaled) ? scaled : scaled.toFixed(1)}K`
      }
      return String(value)
    }

    function sortProviders(providers) {
      const rank = new Map(PREFERRED.map((slug, index) => [slug, index]))
      return [...providers].sort((left, right) => {
        const a = rank.get(left.slug) ?? 100
        const b = rank.get(right.slug) ?? 100
        return a - b || left.name.localeCompare(right.name)
      })
    }

    function fromModelCatalog(catalog) {
      return catalog.groups.map(group => ({
        slug: group.id,
        name: group.name,
        models: group.models.map(model => ({
          id: model.id,
          displayName: model.name,
          description: model.description,
          reasoning: model.reasoning,
        })),
      }))
    }

    function useCatalog(ctx) {
      const [state, setState] = React.useState({ status: 'loading', providers: [] })
      React.useEffect(() => {
        let alive = true
        const finish = providers => {
          if (!alive) return
          setState({ status: 'ready', providers: sortProviders(providers) })
        }
        const fallback = () => {
          ctx.remote.session.modelCatalog().then((result) => {
            if (!result.ok) throw new Error(result.error.message)
            finish(fromModelCatalog(result.value))
          }).catch((error) => {
            if (alive) setState({ status: 'error', providers: [], error: error instanceof Error ? error.message : String(error) })
          })
        }
        fetch(ENDPOINT, { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error(`catalog ${String(response.status)}`)
            return response.json()
          })
          .then((payload) => finish(payload.providers))
          .catch(fallback)
        return () => { alive = false }
      }, [ctx])
      return state
    }

    function Chips({ model, t }) {
      const chips = []
      if (model.releaseDate !== undefined) chips.push(model.releaseDate)
      if (model.contextWindow !== undefined) chips.push(t('catalog.context', { value: formatTokens(model.contextWindow) }))
      if (model.maxOutput !== undefined) chips.push(t('catalog.output', { value: formatTokens(model.maxOutput) }))
      if (model.parameters !== undefined) chips.push(t('catalog.params', { value: model.parameters }))
      if (Array.isArray(model.modalities) && model.modalities.length > 0) {
        chips.push(t('catalog.modalities', { value: model.modalities.join(' + ') }))
      }
      if (model.reasoning?.efforts !== undefined && model.reasoning.efforts.length > 0) {
        chips.push(t('catalog.reasoning', { value: model.reasoning.efforts.map(effort => effort.name).join(' / ') }))
      }
      if (chips.length === 0) return null
      return h('div', { className: 'dsh-every-models-meta' }, chips.map((chip, index) =>
        h('span', { key: `${index}:${chip}`, className: 'dsh-every-models-chip' }, chip)))
    }

    function CatalogGroup({ provider, defaultOpen, forceOpen, t }) {
      const [open, setOpen] = React.useState(defaultOpen)
      React.useEffect(() => { if (forceOpen) setOpen(true) }, [forceOpen])
      return h('div', { className: 'dsh-every-models-group' },
        h('button', {
          type: 'button',
          className: 'dsh-every-models-group-head',
          'aria-expanded': open,
          onClick: () => setOpen(value => !value),
        },
          h('span', { className: 'dsh-every-models-group-name' }, provider.name),
          h('span', { className: 'dsh-every-models-group-count' },
            `${String(provider.models.length)}${open ? ' ▴' : ' ▾'}`),
        ),
        open
          ? h('ul', { className: 'dsh-every-models-list' }, provider.models.map(model =>
            h('li', { key: `${provider.slug}/${model.id}`, className: 'dsh-every-models-row' },
              h('div', { className: 'dsh-every-models-row-main' },
                h('span', { className: 'dsh-every-models-name' }, model.displayName ?? model.id),
                h('code', { className: 'dsh-every-models-id' }, model.id),
              ),
              model.description === undefined || model.description === ''
                ? null
                : h('p', { className: 'dsh-every-models-desc' }, model.description),
              h(Chips, { model, t }),
            ),
          ))
          : null,
      )
    }

    function CatalogCard({ ctx, t }) {
      const catalog = useCatalog(ctx)
      const [query, setQuery] = React.useState('')
      const groups = React.useMemo(() => {
        const needle = query.trim().toLowerCase()
        if (needle.length === 0) return catalog.providers
        return catalog.providers.map(provider => ({
          ...provider,
          models: provider.models.filter(model =>
            model.displayName.toLowerCase().includes(needle)
            || model.id.toLowerCase().includes(needle)
            || String(model.family ?? '').toLowerCase().includes(needle)),
        })).filter(provider => provider.models.length > 0)
      }, [catalog.providers, query])
      const modelCount = catalog.providers.reduce((total, provider) => total + provider.models.length, 0)
      const providerCount = catalog.providers.length
      return h('section', { className: 'dsh-every-models-card', 'aria-label': t('catalog.title') },
        h('div', { className: 'dsh-every-models-head' },
          h('div', null,
            h('h3', { className: 'dsh-every-models-title' }, t('catalog.title')),
            h('p', { className: 'dsh-every-models-intro' }, t('catalog.intro')),
          ),
          catalog.status === 'ready'
            ? h('span', { className: 'dsh-every-models-count' }, t('catalog.count', { count: modelCount, providers: providerCount }))
            : null,
        ),
        h(HandoffSetting, { t }),
        h('label', { className: 'dsh-every-models-search' },
          h('span', { className: 'dsh-every-models-sr' }, t('catalog.search')),
          h('input', {
            type: 'search',
            value: query,
            placeholder: t('catalog.search'),
            onChange: event => setQuery(event.target.value),
          }),
        ),
        catalog.status === 'loading'
          ? h('p', { className: 'dsh-every-models-empty' }, t('catalog.loading'))
          : catalog.status === 'error'
            ? h('p', { className: 'dsh-every-models-empty', role: 'status', title: catalog.error }, t('catalog.error'))
            : groups.length === 0
              ? h('p', { className: 'dsh-every-models-empty' }, t('catalog.empty'))
              : h('div', { className: 'dsh-every-models-groups' }, groups.map((provider, index) =>
                h(CatalogGroup, {
                  key: provider.slug,
                  provider,
                  defaultOpen: index === 0,
                  forceOpen: query.trim().length > 0,
                  t,
                }),
              )),
      )
    }

    /** Translate a built-in conversation key, keeping a readable fallback if the host renamed it. */
    function translateOr(t, key, fallback) {
      const text = typeof t === 'function' ? t(key) : key
      return typeof text === 'string' && text.length > 0 && text !== key ? text : fallback
    }

    function InputPlaceholderGuide({
      sessionId, useSession, useConversation, useSessions, useProjection, t, tConversation,
    }) {
      const session = useSession(snapshot => snapshot)
      const conversation = useConversation(snapshot => snapshot)
      const summaryBlank = useSessions(snapshot => snapshot?.byId?.[sessionId]?.blank === true)
      const planActive = useProjection('plan', plan => plan !== undefined && (plan.pending ? !plan.active : plan.active))
      let shellPhase = 'blank'
      if (session !== undefined && conversation !== undefined) {
        // Mirrors the stock conversation phase: anything already happening, or
        // a started session, is past the blank hero.
        const active = (conversation.activeTargets?.size ?? 0) > 0
          || (!session.blank && !session.awaitingFirstTurn)
          || session.running
        shellPhase = active ? 'active' : session.promptAttempted ? 'engaging' : 'blank'
      }
      const hero = shellPhase === 'blank' && (session?.openState === 'open' || summaryBlank)
      if (!hero) {
        return planActive
          ? translateOr(tConversation, 'placeholder.plan', '描述你的任务以生成计划')
          : translateOr(tConversation, 'placeholder.default', '发消息或创建任务, / 调用指令, @ 文件或对话')
      }
      return h('span', { className: 'dsh-every-models-placeholder', 'data-guide': '' },
        h('span', { className: 'dsh-every-models-placeholder-primary' },
          translateOr(tConversation, 'placeholder.hero', '描述你想要构建的内容, / 调用指令, @ 文件或对话')),
        h('span', { className: 'dsh-every-models-placeholder-guide' }, t('guide.text')),
      )
    }

    function ModelLibrary({ sessionId, locked, dismiss, reportFailure, t }) {
      const [open, setOpen] = React.useState(false)
      const [query, setQuery] = React.useState('')
      const [state, setState] = React.useState({
        status: 'idle', items: [], total: 0, nextOffset: null, error: null, errorSource: null,
      })
      const [selecting, setSelecting] = React.useState(null)
      const generation = React.useRef(0)

      const load = React.useCallback(async (offset, search, append) => {
        const current = ++generation.current
        setState(previous => ({
          ...previous,
          status: append ? 'more' : 'loading',
          error: null,
          errorSource: null,
          ...append ? {} : { items: [] },
        }))
        try {
          const params = new URLSearchParams({ flat: '1', limit: '60', offset: String(offset) })
          if (search.trim().length > 0) params.set('q', search.trim().slice(0, 120))
          const response = await fetch(`/api/dsh-every-models/catalog?${params.toString()}`, {
            headers: { accept: 'application/json' },
          })
          if (!response.ok) throw new Error(`catalog ${String(response.status)}`)
          const payload = await response.json()
          if (current !== generation.current) return
          setState(previous => ({
            status: 'ready',
            items: append ? [...previous.items, ...payload.items] : payload.items,
            total: payload.total,
            nextOffset: payload.nextOffset,
            error: null,
            errorSource: null,
          }))
        } catch (error) {
          if (current !== generation.current) return
          setState(previous => ({
            ...previous,
            status: 'error',
            error: error instanceof Error ? error.message : String(error),
            errorSource: 'load',
          }))
        }
      }, [])

      React.useEffect(() => {
        if (!open) return undefined
        const timer = window.setTimeout(() => { void load(0, query, false) }, 180)
        return () => { window.clearTimeout(timer) }
      }, [open, query, load])

      const select = async (item) => {
        if (locked || selecting !== null) return
        if (sessionId === undefined) {
          reportFailure?.(t('library.noSession'))
          return
        }
        const key = `${item.vendor}/${item.id}`
        setSelecting(key)
        try {
          const response = await fetch('/api/dsh-every-models/select', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId, vendor: item.vendor, id: item.id }),
          })
          const payload = await response.json().catch(() => ({}))
          if (!response.ok) throw new Error(payload?.error ?? `selection ${String(response.status)}`)
          dismiss?.()
          setOpen(false)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          if (reportFailure) reportFailure(message)
          else setState(previous => ({ ...previous, error: message, errorSource: 'select' }))
        } finally {
          setSelecting(null)
        }
      }

      return h(React.Fragment, null,
        h('button', {
          type: 'button',
          className: 'dsh-every-models-library-trigger',
          disabled: locked,
          'aria-expanded': open,
          onClick: () => setOpen(value => !value),
        },
          h('span', null, t('library.open')),
          h('span', { className: 'dsh-every-models-library-chevron', 'aria-hidden': true }, open ? '▴' : '▾'),
        ),
        open
          ? h('div', { className: 'dsh-every-models-library-panel' },
            h('input', {
              type: 'search',
              className: 'dsh-every-models-library-search',
              value: query,
              placeholder: t('library.search'),
              'aria-label': t('library.search'),
              onChange: event => setQuery(event.target.value),
            }),
            state.status === 'loading'
              ? h('p', { className: 'dsh-every-models-library-error' }, t('library.loading'))
              : state.items.length === 0 && state.status === 'ready'
                ? h('p', { className: 'dsh-every-models-library-error' }, t('library.empty'))
                : h('ul', { className: 'dsh-every-models-library-list' },
                  state.items.map(item => {
                    const key = `${item.vendor}/${item.id}`
                    return h('li', { key },
                      h('button', {
                        type: 'button',
                        className: 'dsh-every-models-library-row',
                        disabled: locked || selecting !== null,
                        'data-selecting': selecting === key || undefined,
                        title: `${item.displayName} · ${item.vendorName} · ${item.id}`,
                        'aria-label': t('library.select', { name: item.displayName }),
                        onClick: () => { void select(item) },
                      },
                        h('span', { className: 'dsh-every-models-library-name' }, item.displayName),
                        h('span', { className: 'dsh-every-models-library-vendor' }, item.vendorName),
                      ),
                    )
                  }),
                ),
            state.nextOffset !== null
              ? h('div', { className: 'dsh-every-models-library-meta' },
                h('span', null, t('library.total', { count: state.total })),
                h('button', {
                  type: 'button',
                  className: 'dsh-every-models-library-more',
                  disabled: state.status === 'more' || locked,
                  onClick: () => { void load(state.nextOffset, query, true) },
                }, state.status === 'more' ? t('library.loading') : t('library.more')),
              )
              : null,
            state.error === null
              ? null
              : h('p', {
                className: 'dsh-every-models-library-error',
                role: 'status',
                title: state.error,
              }, t(state.errorSource === 'select' ? 'library.selectError' : 'library.loadError')),
          )
          : null,
      )
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.session', 'uiConversation'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'dsh-every-models: locale')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = 'dsh-every-models'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'dsh-every-models: catalog styles')
        ctx.effect(() => {
          const remember = (event) => {
            contextTarget = event.target instanceof Element ? event.target : null
            hiddenSource = null
          }
          document.addEventListener('contextmenu', remember, true)
          return () => document.removeEventListener('contextmenu', remember, true)
        }, 'dsh-every-models: context target')
        ctx.effect(() => ctx.uiConversation.userText.register(hiddenRule), 'dsh-every-models: hidden text rule')
        ctx.effect(() => ctx.uiConversation.interactions.register({
          id: 'dsh-every-models-hidden',
          onInteraction(request) {
            if (request.trigger !== 'contextmenu') return
            const target = contextTarget
            if (!(target instanceof Element)) return
            const source = target.closest('[data-text-interaction-source]')
            if (!(source instanceof HTMLElement)) return
            if (source.querySelector('[data-dsh-hidden-node]') === null) return
            hiddenSource = source
            request.preventDefault()
            request.open()
          },
        }), 'dsh-every-models: hidden text interaction')
        ctx.slots.inject('conversation.chat.text-interaction', () => ctx.slots.register({
          name: 'conversation.chat.text-interaction',
          key: 'dsh-every-models-hidden',
          locale: NS,
        }, HiddenTextAction))
        ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node',
          key: 'dsh-every-models-hidden',
          priority: 100,
        }, HiddenText))
        const t = ctx.locale.bind(NS)
        const tConversation = ctx.locale.bind('conversation')
        ctx.slots.inject('conversation.input.placeholder', () => ctx.slots.register({
          name: 'conversation.input.placeholder',
          priority: 0,
          locale: NS,
          select: owner => ({ sessionId: owner.sessionId }),
        }, props => h(InputPlaceholderGuide, { ...props, t, tConversation })))
        ctx.slots.inject('settings.models.footer', () => ctx.slots.register({
          name: 'settings.models.footer',
          id: 'dsh-every-models-catalog',
          order: 900,
          locale: NS,
        }, () => h(CatalogCard, { ctx, t })))
        ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
          name: 'conversation.input.model.options',
          id: 'dsh-every-models-library',
          order: 10000,
          locale: NS,
        }, props => h(ModelLibrary, { ...props, t })))
      },
    }
  },
})
