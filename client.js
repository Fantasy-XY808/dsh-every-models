/**
 * dsh-every-models — browser half.
 *
 * The catalog itself reaches the picker through the Host's LLM directory.
 * This half adds the Models settings card, the all-models search entry, the
 * parameter-flow composer panel for fictional catalog models, the placeholder
 * parameter guide, user-message parameter bars, and the local flow-card fence
 * renderer. Structured parameters go through the Host's local HTTP API; real
 * model turns and message sources are never rewritten.
 */
window.__ModuleLoader__.load({
  id: 'dsh-every-models',
  factory(require) {
    const React = require('react')
    let ReactDOM = null
    try { ReactDOM = require('react-dom') } catch {}
    let Primitives = null
    try { Primitives = require('@deepseek-ai/dsh-client-ui-primitives/client') } catch {}
    const portalToBody = (createPortal => (node => (
      createPortal && typeof document !== 'undefined' && document.body ? createPortal(node, document.body) : node
    )))(ReactDOM && typeof ReactDOM.createPortal === 'function' ? ReactDOM.createPortal.bind(ReactDOM) : null)
    const h = React.createElement
    const EmptyIcon = () => null
    const nativeIcon = name => (Primitives && typeof Primitives[name] === 'function' ? Primitives[name] : EmptyIcon)
    const STEP_ICONS = {
      think: nativeIcon('IconThinkOutlineRegular'),
      write: nativeIcon('IconEditOutlineRegular'),
      read: nativeIcon('IconBrowseOutlineRegular'),
      tool: nativeIcon('IconSparkleRegular'),
      search: nativeIcon('IconGlobeOutlineRegular'),
      browse: nativeIcon('IconBrowseOutlineRegular'),
      custom: nativeIcon('IconSparkleRegular'),
      params: nativeIcon('IconSlidersTwoOutlineRegular'),
    }
    const isRenderableComponent = component => typeof component === 'function'
      || (typeof component === 'object' && component !== null && component.$$typeof !== undefined)
    const NativeTooltip = isRenderableComponent(Primitives && Primitives.Tooltip)
      ? Primitives.Tooltip
      : null
    /** Wrap one anchor with the stock DSH Tooltip after a 1 s hover delay. */
    function withTooltip(node, label, options = {}) {
      if (typeof label !== 'string' || label.length === 0) return node
      if (!NativeTooltip) {
        return React.isValidElement(node)
          ? React.cloneElement(node, { title: options.title ?? label })
          : node
      }
      const key = options.key ?? (React.isValidElement(node) ? node.key : undefined)
      return h(NativeTooltip, {
        key: key ?? undefined,
        label,
        side: options.side ?? 'top',
        align: options.align ?? 'center',
        delayMs: 1000,
        portal: true,
        maxWidth: options.maxWidth ?? 280,
      }, node)
    }
    const NativeTag = isRenderableComponent(Primitives && Primitives.Tag)
      ? Primitives.Tag
      : function FallbackTag({ children, className }) { return h('span', { className }, children) }
    const NativeDisclosureRow = isRenderableComponent(Primitives && Primitives.DisclosureRow)
      ? Primitives.DisclosureRow
      : function FallbackDisclosureRow({ icon, title, open, expandable, onToggle, collapsedContent, children }) {
          const toggle = expandable && typeof onToggle === 'function' ? onToggle : undefined
          return h('div', { 'data-disclosure-root': '' },
            h('div', { 'data-disclosure-header': '' },
              h('div', { 'data-disclosure-row': toggle ? '' : undefined, role: toggle ? 'button' : undefined, tabIndex: toggle ? 0 : undefined, onClick: toggle },
                icon, title, collapsedContent,
              ),
            ),
            open ? children : null,
          )
        }
    const classNames = (...names) => names.filter(Boolean).join(' ')
    const NativeSwitch = isRenderableComponent(Primitives && Primitives.Switch)
      ? Primitives.Switch
      : function FallbackSwitch({ checked, onChange, label, disabled = false, title, className }) {
          return h('button', {
            type: 'button', role: 'switch', 'aria-checked': checked, 'aria-label': label, title, disabled,
            className: classNames('dsh-fallback-switch', className),
            onClick: () => { onChange(!checked) },
          }, h('span', { className: 'dsh-fallback-switch-thumb' }))
        }
    const NativeSegmentedControl = isRenderableComponent(Primitives && Primitives.SegmentedControl)
      ? Primitives.SegmentedControl
      : function FallbackSegmentedControl({ id, value, options, onChange, label, disabled = false, className }) {
          return h('div', { role: 'tablist', 'aria-label': label, className: classNames('dsh-fallback-segmented', className) },
            options.map(option => h('button', {
              key: option.value,
              id: `${id}-${option.value}`,
              type: 'button',
              role: 'tab',
              'aria-selected': option.value === value,
              disabled: disabled || option.disabled === true,
              title: option.title ?? undefined,
              onClick: () => { if (option.value !== value) onChange(option.value) },
            }, option.label)))
        }
    const NativeInput = isRenderableComponent(Primitives && Primitives.Input)
      ? Primitives.Input
      : React.forwardRef(function FallbackInput({ icon, className, ...rest }, ref) {
          return h('span', { className: classNames('dsh-fallback-input', className) },
            icon != null ? h('span', { className: 'dsh-fallback-input-icon' }, icon) : null,
            h('input', { ...rest, ref }),
          )
        })
    const NativeButton = isRenderableComponent(Primitives && Primitives.Button)
      ? Primitives.Button
      : React.forwardRef(function FallbackButton({
          variant = 'ghost', size = 'md', icon, className, children, type = 'button', ...rest
        }, ref) {
          return h('button', {
            ...rest, ref, type, className: classNames('dsh-fallback-button', `dsh-fallback-button-${variant}`, `dsh-fallback-button-${size}`, className),
          }, icon != null ? h('span', { className: 'dsh-fallback-button-icon' }, icon) : null, children)
        })
    const NativeSearchField = isRenderableComponent(Primitives && Primitives.SearchField)
      ? Primitives.SearchField
      : function FallbackSearchField({ className, placeholder, value, onChange, clearLabel, onClear, ...input }) {
          return h('div', { className: classNames('dsh-fallback-search', className) },
            h('input', {
              ...input, type: 'text', placeholder, value,
              onChange: event => { onChange(event.target.value) },
            }),
            value && clearLabel !== undefined
              ? h('button', { type: 'button', 'aria-label': clearLabel, onClick: onClear }, '×')
              : null)
        }
    const NativeMenu = isRenderableComponent(Primitives && Primitives.Menu)
      ? Primitives.Menu
      : function FallbackMenu({
          open, anchor, items = [], children, onSelect, onClose, anchorPoint, contextual = false,
          portal = false, listClassName, selectedId, autoFocus = false,
        }) {
          const listRef = React.useRef(null)
          React.useEffect(() => {
            if (!open) return undefined
            const onDown = event => {
              if (listRef.current && event.target instanceof Node && listRef.current.contains(event.target)) return
              if (onClose) onClose()
            }
            const onKey = event => { if (event.key === 'Escape' && onClose) onClose() }
            document.addEventListener('mousedown', onDown, true)
            document.addEventListener('keydown', onKey, true)
            return () => {
              document.removeEventListener('mousedown', onDown, true)
              document.removeEventListener('keydown', onKey, true)
            }
          }, [open, onClose])
          if (!open) return anchor ?? null
          const card = h('div', {
            ref: listRef,
            role: 'menu',
            'data-context-menu': contextual ? '' : undefined,
            className: classNames('dsh-fallback-menu', listClassName),
            style: anchorPoint ? { position: 'fixed', left: `${anchorPoint.x}px`, top: `${anchorPoint.y}px`, zIndex: 2147483000 } : undefined,
          }, items.map(entry => {
            if (entry === null || typeof entry !== 'object' || 'type' in entry) return null
            return h('button', {
              key: entry.id,
              type: 'button',
              role: 'menuitem',
              disabled: entry.disabled === true,
              'data-selected': entry.id === selectedId ? '' : undefined,
              onClick: event => {
                event.stopPropagation()
                if (entry.disabled === true) return
                if (onSelect) onSelect(entry.id)
              },
            }, entry.label)
          }), children)
          return h(React.Fragment, null, anchor ?? null, portal ? portalToBody(card) : card)
        }
    const NS = 'dsh-every-models'
    const ENDPOINT = '/api/dsh-every-models/catalog'
    const PREFERRED = ['deepseek', 'openai', 'anthropic', 'google', 'meta', 'mistral', 'alibaba', 'baidu', 'zhipu']

    const COPY = {
      zh: {
        'settings.nav': '模型大全',
        'settings.title': '模型大全',
        'settings.intro': '管理假模型对话接力、参数流程面板与模型目录。',
        'settings.plugin': '插件设置',
        'catalog.title': '全部模型',
        'catalog.intro': '当前安装中可选的模型，按厂商分组。',
        'catalog.count': '{count} 个模型 · {providers} 个厂商',
        'catalog.search': '搜索模型',
        'catalog.clear': '清除搜索',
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
        'guide.text': '参数流程：选中本插件模型后，输入框会变成参数面板；右键输入框可切换普通输入框，参数仍会生效。普通输入框里的 &...& 现在只是普通文字。',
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
        'panel.loading': '正在读取模型参数…',
        'panel.error': '参数面板加载失败，请稍后重试。',
        'panel.retry': '重试',
        'panel.title': '{name} · 参数流程',
        'panel.limit': '单条思考上限 {max}s',
        'panel.thinkOff': '思考已关闭',
        'panel.modeA': '速度→时长',
        'panel.modeB': '时长→速度',
        'panel.modeATitle': '按输出速度计算用时（用时自动生成）',
        'panel.modeBTitle': '按用时反算真实输出速度（TPS 自动生成）',
        'panel.param.totalThinkSeconds': '总思考秒数',
        'panel.param.totalThinkShort': '总思考',
        'panel.param.inputTokens': '未缓存',
        'panel.param.cacheReadTokens': '缓存读',
        'panel.param.cacheWriteTokens': '缓存写',
        'panel.param.outputTokens': '输出',
        'panel.param.reasoningTokens': '思考 tokens',
        'panel.param.cachePercent': '缓存',
        'panel.param.contextPercent': '上下文',
        'panel.param.cost': '费用',
        'panel.param.duration': '用时',
        'panel.param.ttft': 'TTFT',
        'panel.param.tps': 'TPS',
        'panel.param.toolSeconds': '工具耗时',
        'panel.param.title': '标题',
        'panel.tip.totalThinkSeconds': '所有「思考了」步骤的秒数之和；真实本地等待，每步受当前模型档位单条上限钳制。开启超时加速且总额超过阈值时，实际思考等待到阈值就提前结束，显示值保持不变。',
        'panel.tip.inputTokens': '未命中缓存的输入 tokens，计入提示侧总量、上下文占比与总 tokens。',
        'panel.tip.cacheReadTokens': '命中缓存的输入 tokens；原生底部缓存命中率 = 缓存读 ÷（未缓存 + 缓存读 + 缓存写）。',
        'panel.tip.cacheWriteTokens': '写入缓存的输入 tokens，同时计入提示侧总量与总 tokens。',
        'panel.tip.outputTokens': '输出 tokens（含思考 tokens）；解码窗口 = 输出 tokens ÷ 生效 TPS，它决定原生底部 tok/s。',
        'panel.tip.reasoningTokens': '输出 tokens 中计入思考的部分，不超过输出 tokens；关闭思考时固定为 0。',
        'panel.tip.cachePercent': '缓存读占提示侧 tokens 的比例；修改它会按当前提示总量反推缓存读与未缓存 tokens，与原生底部缓存命中一致。',
        'panel.tip.contextPercent': '提示侧 tokens ÷ 当前模型上下文窗口；修改它会等比调整未缓存/缓存读/缓存写，使上下文占用与目标一致。',
        'panel.tip.cost': '本轮生效费用；写入本地费用账本，并通过本地 API 同步到费用显示插件。',
        'panel.tip.duration': '用时 = TTFT + 输出 tokens ÷ TPS；速度→时长模式下只读，时长→速度模式下可直接编辑。',
        'panel.tip.ttft': '首 token 延迟；最终输出步骤在本组思考结束后额外真实等待 TTFT。',
        'panel.tip.tps': '解码速度（tokens/s）；原生底部 tok/s = usage.outputTokens ÷ 解码毫秒，与此值一致。超时加速只加快正文显示，不缩短解码窗口，也不会改变显示的输出速度。',
        'panel.tip.toolSeconds': '所有工具步骤的本地等待总耗时，平均分摊到每个工具调用步骤。',
        'panel.tip.title': '本轮结束后重命名会话的标题；留空会恢复「请自行修改」。',
        'panel.tip.section.think': '正式输出前的思考与执行步骤，按你排列的顺序由 DSH 原生 UI 渲染；按住步骤标签拖动可调整顺序。',
        'panel.tip.section.formal': '最终发给用户的正式回复，支持 Markdown；它不会改变 token 解码窗口，正文会在解码窗口内尽早流完。',
        'panel.tip.section.user': '实际发送给模型的消息文本；与普通输入框双向同步，发送后显示在用户气泡正文中。',
        'panel.tip.step.think': '在下一个动作或正式输出前插入一段思考；可展开填写思考正文，按住拖动调整顺序。单条秒数受当前模型档位上限钳制。',
        'panel.tip.step.write': '触发原生写入工具，显示文件名与增删行数 diff。',
        'panel.tip.step.read': '触发原生读取工具，显示文件名与读取行数。',
        'panel.tip.step.tool': '调用当前会话实际可用的工具（含插件与 MCP 工具），填写工具名与命令/说明。',
        'panel.tip.step.search': '触发原生网页搜索，填写多个搜索站点。',
        'panel.tip.step.browse': '触发原生网页抓取，填写网址与页面标题或操作说明。',
        'panel.tip.step.custom': '自定义文本步骤，映射为原生通用工具调用。',
        'panel.section.think': '总思考',
        'panel.add': '添加思考或执行项',
        'panel.add.think': '思考了',
        'panel.add.write': '已写入文件',
        'panel.add.read': '已读取文件',
        'panel.add.tool': '已调用工具',
        'panel.add.search': '搜索了',
        'panel.add.browse': '已浏览网页',
        'panel.add.custom': '自定义',
        'panel.step.think': '思考了',
        'panel.step.write': '已写入文件',
        'panel.step.read': '已读取文件',
        'panel.step.tool': '已调用工具',
        'panel.step.search': '搜索了',
        'panel.step.browse': '已浏览网页',
        'panel.step.custom': '自定义',
        'panel.thinkBody': '思考正文',
        'panel.thinkBodyPlaceholder': '可选：填写思考内容，发送后显示在灰色思考块中',
        'panel.thinkExpand': '展开思考正文',
        'panel.thinkCollapse': '收起思考正文',
        'panel.field.file': '文件名',
        'panel.field.added': '增加行数',
        'panel.field.removed': '删除行数',
        'panel.field.lines': '读取行数',
        'panel.field.thinkSeconds': '思考秒数',
        'panel.stepsLimit': '最多添加 64 个步骤',
        'panel.syncError': '参数同步失败，请重试。',
        'panel.field.tool': '工具名称',
        'panel.field.toolDetail': '调用命令或说明',
        'panel.field.sites': '搜索网站',
        'panel.field.url': '网址',
        'panel.field.pageTitle': '页面标题或操作说明',
        'panel.field.custom': '自定义文本',
        'panel.field.title': '标题',
        'panel.formal': '正式输出文本',
        'panel.formalHint': '可留空；支持 Markdown',
        'panel.formalPlaceholder': '可留空；支持 Markdown',
        'panel.userMessage': '用户消息',
        'panel.userPlaceholder': '输入发给 AI 的话…',
        'panel.userHint': 'Enter 发送，Shift+Enter 换行',
        'panel.delete': '删除此项',
        'panel.drag': '按住拖动调整顺序',
        'panel.clamp': '已按当前模型单条思考上限钳制为 {max}s',
        'panel.clampTotal': '已按当前模型单条思考上限钳制为共 {max}s',
        'panel.toolsEmpty': '当前没有读取到可用工具',
        'panel.step.toolEmpty': '暂无可用工具',
        'panel.contextMenu': '切换显示模式',
        'panel.toNormal': '切换到普通输入框（参数保留并继续生效）',
        'panel.toPanel': '切换到参数流程面板',
        'panel.paramBar': '本次生效参数',
        'panel.settings.display.title': '参数面板默认显示模式',
        'panel.settings.display.desc': '选中插件内模型时，输入框默认显示参数流程面板或普通输入框；右键输入框可随时切换。',
        'panel.settings.display.panel': '参数流程面板',
        'panel.settings.display.normal': '普通输入框',
        'panel.settings.memory.title': '参数记忆范围',
        'panel.settings.memory.desc': '修改的假模型参数保存在当前会话，或在所有会话之间共用。',
        'panel.settings.memory.session': '仅当前会话',
        'panel.settings.memory.global': '所有会话',
        'panel.settings.newConv.title': '新对话参数',
        'panel.settings.newConv.desc': '按会话记忆时，开新对话并选中插件模型后使用默认参数，或继承全局记录的上一次使用过的参数（含步骤与正式输出草稿，跨工作区通用）；全局记忆始终共享同一组参数。',
        'panel.settings.newConv.default': '默认参数',
        'panel.settings.newConv.last': '上次的参数',
        'panel.settings.time.title': '时间计算模式',
        'panel.settings.time.desc': '速度→时长：按输出速度自动算用时；时长→速度：按用时反算真实输出速度。',
        'panel.settings.time.A': '速度 → 时长',
        'panel.settings.time.B': '时长 → 速度',
        'panel.settings.accel.title': '超时加速',
        'panel.settings.accel.desc': '总思考实际耗时达到阈值后立即结束剩余思考等待，并按加速值（默认 1000）提高正文显示速度；令牌解码窗口仍按输出 tokens ÷ TPS 计时，原生底部 tok/s、面板与快照里显示的输出速度、用时数字都保持不变，不会把加速部分算进输出速度。可能耗费大量性能。',
        'panel.settings.accel.warning': '可能耗费大量性能',
        'panel.settings.accel.threshold': '阈值（秒）',
        'panel.settings.accel.tps': '加速输出速度（t/s）',
        'steps.think': '思考',
        'steps.write': '写入',
        'steps.read': '读取',
        'steps.tool': '工具调用',
        'steps.search': '搜索',
        'steps.browse': '浏览',
        'steps.custom': '自定义',
        'steps.rows': '{n} 行',
        'steps.summary.think': '已完成分析',
        'steps.summary.write': '已写入文件',
        'steps.summary.read': '已读取文件',
        'steps.summary.tool': '已调用工具',
        'steps.summary.search': '已搜索网页',
        'steps.summary.browse': '已访问网页',
        'steps.summary.custom': '自定义步骤',
        'steps.etc': '等',
        'steps.sep': '，',
        'steps.joinTwo': '{first}并{second}',
        'steps.sharedPrefix': '已',
        'steps.more': '{title}等',
        'params.title': '参数',
        'params.menu.show': '显示参数',
        'params.menu.hide': '隐藏参数',
        'params.sentSummary': '总思考 {think}s · 用时 {duration}s · TPS {tps}',
        'panel.settings.sentParams.title': '默认显示已发送参数',
        'panel.settings.sentParams.desc': '默认在用户消息上方显示已发送的参数条；也可右键任意已发送消息单独选择显示或隐藏。消息正文与历史记录不受影响。',
        'panel.settings.error': '设置保存失败，请稍后重试。',
      },
      en: {
        'settings.nav': 'Every Models',
        'settings.title': 'Every Models',
        'settings.intro': 'Manage fictional-model handoff, the parameter-flow panel, and the model catalog.',
        'settings.plugin': 'Plugin settings',
        'catalog.title': 'All models',
        'catalog.intro': 'Models available in this installation, grouped by provider.',
        'catalog.count': '{count} models · {providers} providers',
        'catalog.search': 'Search models',
        'catalog.clear': 'Clear search',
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
        'guide.text': 'Parameter flow: with a plugin model selected, the input becomes a parameter panel; right-click it to switch back to the normal input, and the parameters still apply. &...& typed in the normal input is plain text now.',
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
        'panel.loading': 'Loading model parameters…',
        'panel.error': 'Could not load the parameter panel. Try again later.',
        'panel.retry': 'Retry',
        'panel.title': '{name} · Parameter flow',
        'panel.limit': 'Per-thought limit {max}s',
        'panel.thinkOff': 'Thinking is off',
        'panel.modeA': 'Speed→time',
        'panel.modeB': 'Time→speed',
        'panel.modeATitle': 'Compute duration from output speed (duration is generated)',
        'panel.modeBTitle': 'Compute real output speed from duration (TPS is generated)',
        'panel.param.totalThinkSeconds': 'Think time',
        'panel.param.totalThinkShort': 'Think',
        'panel.param.inputTokens': 'Uncached',
        'panel.param.cacheReadTokens': 'Cache read',
        'panel.param.cacheWriteTokens': 'Cache write',
        'panel.param.outputTokens': 'Output',
        'panel.param.reasoningTokens': 'Think tokens',
        'panel.param.cachePercent': 'Cache',
        'panel.param.contextPercent': 'Context',
        'panel.param.cost': 'Cost',
        'panel.param.duration': 'Duration',
        'panel.param.ttft': 'TTFT',
        'panel.param.tps': 'TPS',
        'panel.param.toolSeconds': 'Tool time',
        'panel.param.title': 'Title',
        'panel.tip.totalThinkSeconds': 'Sum of every “Thought” step in seconds; slept locally in real time, with each step clamped to the selected model effort limit. With acceleration enabled and the total above the threshold, actual thinking wait stops at the threshold while displayed values stay unchanged.',
        'panel.tip.inputTokens': 'Uncached input tokens; counted in prompt-side total, context usage, and total tokens.',
        'panel.tip.cacheReadTokens': 'Cached input tokens; native cache hit = cache read ÷ (uncached + cache read + cache write).',
        'panel.tip.cacheWriteTokens': 'Input tokens written to cache; counted in prompt-side total and total tokens.',
        'panel.tip.outputTokens': 'Output tokens including thinking tokens; decode window = output tokens ÷ effective TPS, which drives the native footer tok/s.',
        'panel.tip.reasoningTokens': 'Portion of output tokens spent thinking, never above output tokens; fixed at 0 when thinking is off.',
        'panel.tip.cachePercent': 'Cache read share of prompt-side tokens; editing it back-solves cache-read and uncached tokens while keeping the prompt total, matching the native footer cache hit.',
        'panel.tip.contextPercent': 'Prompt-side tokens ÷ the selected model context window; editing it scales uncached/cache-read/cache-write tokens proportionally to hit the target.',
        'panel.tip.cost': 'Effective cost of this turn; stored in the local cost ledger and served through the local API to cost display plugins.',
        'panel.tip.duration': 'Duration = TTFT + output tokens ÷ TPS; read-only in speed→time mode and editable in time→speed mode.',
        'panel.tip.ttft': 'Time to first token; the final output step sleeps TTFT locally after its thinking steps.',
        'panel.tip.tps': 'Decode speed in tokens/s; native footer tok/s = usage.outputTokens ÷ decode milliseconds, matching this value. Over-threshold acceleration only speeds visible text appearance; it never shortens the decode window or changes the displayed output speed.',
        'panel.tip.toolSeconds': 'Total local wait for tool steps, split evenly across every tool call step.',
        'panel.tip.title': 'Session title applied after this turn; leaving it blank falls back to “请自行修改”.',
        'panel.tip.section.think': 'Thinking and action steps before the formal reply, rendered in your order by native DSH UI; drag a step label to reorder.',
        'panel.tip.section.formal': 'Final Markdown reply sent to the user; it never changes the token decode window and finishes as early as possible inside it.',
        'panel.tip.section.user': 'Message text actually sent to the model; synced both ways with the normal input and shown as the user bubble body.',
        'panel.tip.step.think': 'Insert a thought before the next action or the formal reply; expand to edit its text and drag to reorder. Seconds are clamped to the model effort limit.',
        'panel.tip.step.write': 'Trigger the native write tool with a file name and +added/-removed line diff.',
        'panel.tip.step.read': 'Trigger the native read tool with a file name and read line count.',
        'panel.tip.step.tool': 'Call any tool available in this session (including plugin and MCP tools) with a tool name and command/description.',
        'panel.tip.step.search': 'Trigger native web search with one or more sites.',
        'panel.tip.step.browse': 'Trigger native page fetch with a URL and page title or action note.',
        'panel.tip.step.custom': 'Custom text step mapped to a generic native tool call.',
        'panel.section.think': 'Thinking flow',
        'panel.add': 'Add a thinking or action step',
        'panel.add.think': 'Thought',
        'panel.add.write': 'Wrote file',
        'panel.add.read': 'Read file',
        'panel.add.tool': 'Called tool',
        'panel.add.search': 'Searched',
        'panel.add.browse': 'Browsed page',
        'panel.add.custom': 'Custom',
        'panel.step.think': 'Thought',
        'panel.step.write': 'Wrote',
        'panel.step.read': 'Read',
        'panel.step.tool': 'Tool call',
        'panel.step.search': 'Searched',
        'panel.step.browse': 'Browsed',
        'panel.step.custom': 'Custom',
        'panel.thinkBody': 'Thought text',
        'panel.thinkBodyPlaceholder': 'Optional: shown inside the gray thinking block after sending',
        'panel.thinkExpand': 'Expand thought text',
        'panel.thinkCollapse': 'Collapse thought text',
        'panel.field.file': 'File name',
        'panel.field.added': 'Added lines',
        'panel.field.removed': 'Removed lines',
        'panel.field.lines': 'Read lines',
        'panel.field.thinkSeconds': 'Thought seconds',
        'panel.stepsLimit': 'Up to 64 steps',
        'panel.syncError': 'Could not sync parameters. Try again.',
        'panel.field.tool': 'Tool name',
        'panel.field.toolDetail': 'Command or description',
        'panel.field.sites': 'Sites',
        'panel.field.url': 'URL',
        'panel.field.pageTitle': 'Page title or action',
        'panel.field.custom': 'Custom text',
        'panel.field.title': 'Title',
        'panel.formal': 'Formal output',
        'panel.formalHint': 'May be empty; Markdown supported',
        'panel.formalPlaceholder': 'May be empty; Markdown supported',
        'panel.userMessage': 'User message',
        'panel.userPlaceholder': 'Message to send to the AI…',
        'panel.userHint': 'Enter sends, Shift+Enter adds a line',
        'panel.delete': 'Remove this step',
        'panel.drag': 'Hold and drag to reorder',
        'panel.clamp': 'Clamped to the current model per-thought limit of {max}s',
        'panel.clampTotal': 'Clamped to the current model per-thought limit, {max}s total',
        'panel.toolsEmpty': 'No available tools were read',
        'panel.step.toolEmpty': 'No tools available',
        'panel.contextMenu': 'Switch display mode',
        'panel.toNormal': 'Switch to the normal input (parameters still apply)',
        'panel.toPanel': 'Switch to the parameter flow panel',
        'panel.paramBar': 'Effective parameters',
        'panel.settings.display.title': 'Default panel display mode',
        'panel.settings.display.desc': 'With a plugin model selected, show the parameter flow panel or the normal input by default. Right-click the input to switch at any time.',
        'panel.settings.display.panel': 'Parameter panel',
        'panel.settings.display.normal': 'Normal input',
        'panel.settings.memory.title': 'Parameter memory scope',
        'panel.settings.memory.desc': 'Remember edited fake-model parameters for the current session or share them across all sessions.',
        'panel.settings.memory.session': 'Current session',
        'panel.settings.memory.global': 'All sessions',
        'panel.settings.newConv.title': 'New conversation parameters',
        'panel.settings.newConv.desc': 'With session-scoped memory, a new conversation with a plugin model starts from default parameters or inherits the globally recorded last used parameters (including steps and formal-output draft, shared across workspaces). Global memory always shares one set of parameters.',
        'panel.settings.newConv.default': 'Default parameters',
        'panel.settings.newConv.last': 'Last used parameters',
        'panel.settings.time.title': 'Timing mode',
        'panel.settings.time.desc': 'Speed→duration computes duration from output speed; duration→speed derives real output speed from duration.',
        'panel.settings.time.A': 'Speed → duration',
        'panel.settings.time.B': 'Duration → speed',
        'panel.settings.accel.title': 'Over-threshold acceleration',
        'panel.settings.accel.desc': 'When actual thinking time reaches the threshold, remaining thinking wait ends immediately and visible text appears faster at the acceleration value (1000 by default); the token decode window still follows output tokens ÷ TPS, so native footer tok/s, panel/snapshot output speed, and duration stay unchanged and never include the accelerated part. May use a lot of performance.',
        'panel.settings.accel.warning': 'May use a lot of performance',
        'panel.settings.accel.threshold': 'Threshold (s)',
        'panel.settings.accel.tps': 'Accelerated output speed (t/s)',
        'steps.think': 'Think',
        'steps.write': 'Write',
        'steps.read': 'Read',
        'steps.tool': 'Tool call',
        'steps.search': 'Search',
        'steps.browse': 'Browse',
        'steps.custom': 'Custom',
        'steps.rows': '{n} lines',
        'steps.summary.think': 'Analysis completed',
        'steps.summary.write': 'Wrote files',
        'steps.summary.read': 'Read files',
        'steps.summary.tool': 'Called tools',
        'steps.summary.search': 'Searched the web',
        'steps.summary.browse': 'Visited web pages',
        'steps.summary.custom': 'Custom steps',
        'steps.etc': ', etc.',
        'steps.sep': ', ',
        'steps.joinTwo': '{first} and {second}',
        'steps.sharedPrefix': '',
        'steps.more': '{title}, etc.',
        'params.title': 'Parameters',
        'params.menu.show': 'Show parameters',
        'params.menu.hide': 'Hide parameters',
        'params.sentSummary': 'Think {think}s · Duration {duration}s · TPS {tps}',
        'panel.settings.sentParams.title': 'Show sent parameters by default',
        'panel.settings.sentParams.desc': 'Show the parameter bar above sent user messages by default; right-click any sent message to show or hide its parameters individually. Message text and history are unaffected.',
        'panel.settings.error': 'Could not save the setting. Try again later.',
      },
    }

    const CSS = `
/* Dedicated DSH Settings page: stock settings typography, sections, cards, and controls. */
.dsh-every-models-settings-page{display:flex;flex-direction:column;gap:24px;width:100%;max-width:720px;padding:8px 0;color:var(--dsw-alias-label-primary)}
.dsh-every-models-page-head{display:flex;flex-direction:column;gap:4px}
.dsh-every-models-page-title{margin:0;font-size:18px;line-height:28px;font-weight:500;color:var(--dsw-alias-label-primary)}
.dsh-every-models-page-intro{margin:0;font-size:14px;line-height:22px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-settings-section{display:flex;flex-direction:column;gap:10px;min-width:0}
.dsh-every-models-section-title{margin:0;font-size:13px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary)}
.dsh-every-models-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.dsh-every-models-intro{margin:2px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-count{flex:none;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.dsh-every-models-search{display:flex;width:100%;min-width:0;box-sizing:border-box}
.dsh-every-models-search input{flex:1;min-width:0;width:100%}
.dsh-every-models-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.dsh-every-models-groups{display:flex;flex-direction:column;box-sizing:border-box;padding:0 16px;border:0.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-xl,12px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-module-platform))}
.dsh-every-models-group{border-top:0.5px solid var(--dsw-alias-border-l2);padding:4px 0}
.dsh-every-models-group:first-child{border-top:none}
.dsh-every-models-group-head{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;width:100%;box-sizing:border-box;border:0;background:transparent;color:inherit;font:inherit;text-align:left;padding:8px 0}
.dsh-every-models-group-name{font-size:14px;font-weight:500;line-height:22px;color:var(--dsw-alias-label-primary)}
.dsh-every-models-group-count{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-list{list-style:none;margin:0 0 6px;padding:0;max-height:340px;overflow:auto}
.dsh-every-models-row{padding:10px 0;border-top:0.5px solid var(--dsw-alias-border-l2)}
.dsh-every-models-row:first-child{border-top:none}
.dsh-every-models-row-main{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.dsh-every-models-name{font-size:14px;line-height:22px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.dsh-every-models-id{flex:none;font-family:var(--dsw-font-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;line-height:18px;color:var(--dsw-alias-label-tertiary);max-width:52%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-every-models-desc{margin:2px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dsh-every-models-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.dsh-every-models-chip{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-empty{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-library{display:flex;flex-direction:column;gap:4px;padding:2px 0}
.dsh-every-models-library-trigger{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;box-sizing:border-box;min-height:36px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;padding:6px 10px;cursor:pointer;text-align:left}
.dsh-every-models-library-trigger:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-every-models-library-trigger:disabled{opacity:.4;cursor:default}
.dsh-every-models-library-chevron{color:var(--dsw-alias-label-tertiary);font-size:11px}
.dsh-every-models-library-panel{border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg,10px);padding:8px;background:var(--dsw-alias-bg-module-platform)}
.dsh-every-models-library-search{box-sizing:border-box;width:100%;height:32px;border:0.5px solid var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-module-base));color:var(--dsw-alias-label-primary);padding:0 10px;font:inherit;font-size:13px;outline:none}
.dsh-every-models-library-search:focus{border-color:var(--dsw-alias-state-business-primary)}
.dsh-every-models-library-list{list-style:none;margin:7px 0 0;padding:0;max-height:300px;overflow:auto}
.dsh-every-models-library-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;padding:7px 8px;border-radius:var(--dsw-radius-sm,6px);cursor:pointer}
.dsh-every-models-library-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-every-models-library-row[data-selecting]{opacity:.55}
.dsh-every-models-library-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:20px}
.dsh-every-models-library-vendor{flex:none;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-every-models-library-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-library-more{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;padding:5px 6px;cursor:pointer;border-radius:var(--dsw-radius-sm,6px)}
.dsh-every-models-library-more:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-every-models-library-error{margin:6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}

/* Settings rows: same two-column PreferenceRow geometry as stock settings. */
.dsh-every-models-setting-stack{display:flex;flex-direction:column;box-sizing:border-box;padding:0 16px;border:0.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-xl,12px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-module-platform))}
.dsh-every-models-setting{display:flex;align-items:center;gap:8px;margin:0;padding:16px 0;border-top:0.5px solid var(--dsw-alias-border-l2)}
.dsh-every-models-setting:first-child{border-top:none}
.dsh-every-models-setting-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;padding-right:48px}
.dsh-every-models-setting-title{font-size:14px;font-weight:400;line-height:22px;color:var(--dsw-alias-label-primary)}
.dsh-every-models-setting-desc{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dsh-every-models-setting-error{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary)}
.dsh-setting-control{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex:none;flex-wrap:wrap;max-width:62%}
.dsh-setting-inline{display:inline-flex;align-items:center;gap:6px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dsh-setting-number{width:76px}
.dsh-setting-number > input{text-align:right}
.dsh-setting-warning{display:block;margin-top:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warning,#c27a00))}
.dsh-every-models-placeholder{display:block;white-space:normal}
.dsh-every-models-placeholder-primary{display:block}
.dsh-every-models-placeholder-guide{display:block;color:var(--dsw-alias-label-caption);overflow-wrap:anywhere}
[data-input-scroll]>:has(.dsh-every-models-placeholder[data-guide]){display:grid}
[data-input-scroll]>:has(.dsh-every-models-placeholder[data-guide])>[data-phase]{grid-area:1/1}
[data-input-scroll]>:has(.dsh-every-models-placeholder[data-guide])>[data-composer-placeholder]{position:static;grid-area:1/1;box-sizing:border-box;display:block;padding:4px 8px 0 14px;white-space:normal;overflow:visible;text-overflow:clip;-webkit-line-clamp:unset;line-clamp:none}

/* Composer parameter panel: stock composer paddings, Input/Button/SegmentedControl primitives. */
[data-composer-card][data-dsh-param-panel]{padding-top:8px}
[data-composer-card][data-dsh-param-panel]>[data-composer-overlay]{position:static;inset:auto;height:auto;width:100%;box-sizing:border-box}
[data-composer-card][data-dsh-param-panel]>[data-input-scroll]{display:none}
.dsh-panel-anchor{display:contents}
.dsh-param-panel{display:flex;flex-direction:column;gap:8px;padding:0 12px 2px 12px;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);font-size:var(--dsh-content-font-size,14px);line-height:calc(20px + var(--dsh-content-font-delta,0px));text-align:left}
.dsh-param-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;min-height:24px}
.dsh-param-model{flex:1;min-width:0;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-param-head-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none}
.dsh-param-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:5px;align-items:end}
.dsh-param-field{display:flex;flex-direction:column;gap:2px;min-width:0}
.dsh-param-field-think{max-width:64px}
.dsh-param-field-title{grid-column:span 2}
.dsh-param-field-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-param-input{width:100%;min-width:0;height:28px;padding:0 6px;box-sizing:border-box}
.dsh-param-input > input{width:100%;min-width:0;padding:0;font-size:13px;line-height:20px}
.dsh-compact-input{min-width:0}
.dsh-param-section{display:flex;flex-direction:column;gap:4px;padding-top:8px;border-top:0.5px solid var(--dsw-alias-border-l2)}
.dsh-formal-head,.dsh-user-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-formal-label,.dsh-user-label{font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.dsh-param-hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.dsh-param-textarea{box-sizing:border-box;width:100%;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-module-base));color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;padding:6px 8px;outline:none;resize:vertical}
.dsh-param-textarea:focus{border-color:var(--dsw-alias-state-business-primary)}
.dsh-param-textarea::placeholder{color:var(--dsw-alias-label-tertiary)}
.dsh-formal-textarea{min-height:44px;max-height:140px}
.dsh-user-textarea{min-height:34px;max-height:120px;line-height:20px}
.dsh-think-section{display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:0.5px solid var(--dsw-alias-border-l2)}
.dsh-think-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.dsh-think-section-title{font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.dsh-limit-note{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.dsh-clamp-note{font-size:11px;line-height:16px;color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warning,#c27a00))}
.dsh-think-flow{display:flex;flex-wrap:wrap;align-items:flex-start;gap:5px}
.dsh-step-chip{display:inline-flex;flex-wrap:wrap;align-items:center;gap:3px;box-sizing:border-box;max-width:100%;padding:3px 6px;border:0.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-module-base))}
.dsh-step-chip[data-dragging]{opacity:.45}
.dsh-step-chip[data-drop-target]{border-color:var(--dsw-alias-state-business-primary)}
.dsh-step-label{cursor:grab;user-select:none;font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dsh-step-label:active{cursor:grabbing}
.dsh-step-input{flex:none;height:26px;padding:0 5px;box-sizing:border-box}
.dsh-step-input > input{padding:0;font-size:12px;line-height:18px}
.dsh-step-input-small{width:44px}
.dsh-step-input-file{width:86px}
.dsh-step-input-wide{width:118px}
.dsh-step-input-sites{width:136px}
.dsh-step-tool-trigger{max-width:118px}
.dsh-step-tool-trigger span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-step-unit{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.dsh-step-remove,.dsh-think-toggle{flex:none;width:22px;min-width:22px;height:24px;padding:0}
.dsh-step-add{color:var(--dsw-alias-state-success-primary);font-size:12px;line-height:18px}
.dsh-step-del{color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px}
.dsh-add-btn{box-sizing:border-box;width:26px;min-width:26px;height:26px;padding:0}
.dsh-think-editor{flex-basis:100%;display:flex}
.dsh-think-editor textarea{min-height:48px;max-height:140px;resize:vertical}
.dsh-add-wrap{position:relative;display:inline-flex;align-items:center}
.dsh-panel-loading,.dsh-panel-error{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 12px 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dsh-panel-retry{flex:none}
.dsh-every-models-user-params-anchor{}
.dsh-every-models-user-params{width:fit-content;max-width:min(100%,520px);min-width:0;margin-left:auto;align-self:flex-end}
.dsh-tip-anchor{display:inline-flex;align-items:center;min-width:0}
.dsh-user-params-body{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;margin:4px 0 0 calc(22px + var(--dsh-content-font-delta,0px));padding:2px 0}
.dsh-step-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.dsh-step-summary{display:inline-flex;align-items:center;gap:4px;flex:1 1 auto;min-width:0;overflow:hidden;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:var(--dsw-alias-label-tertiary);text-overflow:ellipsis;white-space:nowrap}

/* Fallbacks only apply when a host build lacks the matching native primitive. */
.dsh-fallback-input{display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;height:32px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-module-base))}
.dsh-fallback-input:focus-within{border-color:var(--dsw-alias-state-business-primary)}
.dsh-fallback-input > input{flex:1;min-width:0;width:100%;border:0;outline:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px}
.dsh-fallback-switch{box-sizing:border-box;position:relative;flex:none;width:36px;height:20px;padding:2px;border:0;border-radius:999px;background:var(--dsw-alias-border-l3);cursor:pointer}
.dsh-fallback-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary,var(--dsw-alias-button-primary-fill))}
.dsh-fallback-switch-thumb{display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-switch-thumb,var(--dsw-alias-bg-module-platform));transition:transform 120ms ease}
.dsh-fallback-switch[aria-checked="true"] .dsh-fallback-switch-thumb{transform:translateX(16px);background:var(--dsw-alias-label-primary-foreground,#fff)}
.dsh-fallback-button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:36px;padding:0 14px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;cursor:pointer}
.dsh-fallback-button-sm{height:28px;padding:0 10px;font-size:12px;line-height:18px;border-radius:var(--dsw-radius-sm,6px)}
.dsh-fallback-button-outline{box-shadow:inset 0 0 0 0.5px var(--dsw-alias-border-l3)}
.dsh-fallback-button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dsh-fallback-button:disabled{opacity:.4;cursor:default}
.dsh-fallback-segmented{display:inline-flex;align-items:center;gap:2px;padding:4px;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-interactive-bg-hover)}
.dsh-fallback-segmented > button{height:28px;padding:0 16px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:500;cursor:pointer}
.dsh-fallback-segmented > button[aria-selected="true"]{background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-module-platform));color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-soft)}
.dsh-fallback-search{display:flex;align-items:center;gap:6px;box-sizing:border-box;height:34px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-module-base))}
.dsh-fallback-search > input{flex:1;min-width:0;border:0;outline:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px}
.dsh-fallback-search > button{border:0;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;padding:0 4px}
.dsh-fallback-menu{display:flex;flex-direction:column;min-width:160px;padding:4px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg,10px);background:var(--dsw-alias-bg-module-platform);box-shadow:var(--dsw-elevation-panel,var(--dsw-elevation-soft));color:var(--dsw-alias-label-primary);z-index:2147483000}
.dsh-fallback-menu > button{border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:inherit;font:inherit;font-size:13px;line-height:20px;padding:7px 10px;text-align:left;cursor:pointer}
.dsh-fallback-menu > button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
`

    const API = '/api/dsh-every-models'
    const PANEL_VERSION = 2
    const PANEL_STORAGE_PREFIX = 'dsh-every-models:panel:'
    const PANEL_LAST_USED_KEY = `${PANEL_STORAGE_PREFIX}last-used`
    const DEFAULT_TITLE = '请自行修改'
    const SETTINGS_SECTION_ID = 'dsh-every-models'
    const MAX_TIMING = 14400
    const MAX_TPS = 1000000
    const DEFAULT_CLIENT_SETTINGS = Object.freeze({
      handoff: true,
      showSentParams: true,
      defaultDisplayMode: 'panel',
      memoryScope: 'session',
      timeMode: 'A',
      accelerateEnabled: true,
      accelerateThreshold: 10,
      accelerateTps: 1000,
      newConversationParams: 'default',
    })

    function clampNumber(value, min, max, fallback) {
      const number = typeof value === 'number' ? value : Number(value)
      if (!Number.isFinite(number)) return fallback
      return Math.min(max, Math.max(min, number))
    }

    function normalizeClientSettings(raw) {
      const source = raw && typeof raw === 'object' ? raw : {}
      return {
        handoff: source.handoff !== false,
        showSentParams: source.showSentParams !== false,
        defaultDisplayMode: source.defaultDisplayMode === 'normal' ? 'normal' : 'panel',
        memoryScope: source.memoryScope === 'global' ? 'global' : 'session',
        timeMode: source.timeMode === 'B' ? 'B' : 'A',
        accelerateEnabled: source.accelerateEnabled !== false,
        accelerateThreshold: clampNumber(source.accelerateThreshold, 1, 14400, 10),
        accelerateTps: clampNumber(source.accelerateTps, 1, MAX_TPS, 1000),
        newConversationParams: source.newConversationParams === 'last' ? 'last' : 'default',
      }
    }

    async function requestJson(url, options) {
      const response = await fetch(url, options)
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload?.error ?? `${url} ${String(response.status)}`)
      return payload
    }

    /* Cost-display bridge: the effective parameter ledger is the single source
     * of truth for simulated spend. Existing display plugins are third-party
     * readers of their own routes, so their JSON responses are reconciled with
     * the local API ledger instead of trusting token-derived estimates. */
    const COST_LEDGER_URL = `${API}/cost-ledger`
    const COST_PROVIDER_PREFIX = 'dsh-every-models'
    const COST_PRICE_MODEL = 'dsh-every-models-cost'
    const COST_RECORD_LIMIT = 4000

    function pad2(value) { return String(value).padStart(2, '0') }
    function localDayKeyAt(ms) {
      const date = new Date(Number(ms))
      if (!Number.isFinite(date.getTime())) return ''
      return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    }
    function beijingDayKeyAt(ms) {
      const date = new Date(Number(ms))
      if (!Number.isFinite(date.getTime())) return ''
      const shifted = new Date(date.getTime() + 8 * 3_600_000)
      return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`
    }
    function roundMoney(value) {
      const number = Number(value)
      if (!Number.isFinite(number)) return 0
      return Math.round(number * 100_000_000) / 100_000_000
    }
    function catalogCostItems(items) {
      if (!Array.isArray(items)) return []
      return items.filter(item => item && typeof item === 'object'
        && typeof item.provider === 'string' && item.provider.startsWith(COST_PROVIDER_PREFIX)
        && typeof item.ts === 'number' && Number.isFinite(item.ts)
        && typeof item.cost === 'number' && Number.isFinite(item.cost))
    }
    async function fetchCostLedgerItems(previousFetch) {
      try {
        const response = await previousFetch(COST_LEDGER_URL, { cache: 'no-store' })
        if (!response || response.ok === false) return []
        const payload = await response.json()
        return catalogCostItems(payload?.items).slice(-COST_RECORD_LIMIT)
      } catch { return [] }
    }
    function makeJsonResponse(response, data) {
      const status = typeof response?.status === 'number' ? response.status : 200
      const body = JSON.stringify(data)
      if (typeof Response === 'function') {
        const headers = typeof Headers === 'function' ? new Headers() : null
        try {
          if (headers && response?.headers && typeof response.headers.forEach === 'function') {
            response.headers.forEach((value, key) => {
              if (!/^content-(length|encoding)$/iu.test(key)) headers.set(key, value)
            })
          }
          if (headers) headers.set('content-type', 'application/json; charset=utf-8')
        } catch {}
        return new Response(body, {
          status,
          statusText: response?.statusText || 'OK',
          headers: headers || undefined,
        })
      }
      return {
        ok: response?.ok !== false,
        status,
        statusText: response?.statusText || 'OK',
        headers: response?.headers,
        json: async () => data,
        text: async () => body,
      }
    }
    function catalogCostsByDay(items, dayKeyFn) {
      const map = new Map()
      for (const item of items) {
        const day = dayKeyFn(item.ts)
        if (!day) continue
        const entry = map.get(day) || { total: 0, models: new Map(), ts: item.ts }
        entry.total = roundMoney(entry.total + item.cost)
        const model = String(item.model || item.displayName || COST_PRICE_MODEL)
        entry.models.set(model, roundMoney((entry.models.get(model) || 0) + item.cost))
        if (item.ts > entry.ts) entry.ts = item.ts
        map.set(day, entry)
      }
      return map
    }

    function whaleBilledTokens(item) {
      return Math.round((Number(item.inputTokens) || 0)
        + (Number(item.cacheReadTokens) || 0)
        + (Number(item.outputTokens) || 0))
    }

    function patchWhaleLastTurnPayload(payload, items) {
      if (!payload || typeof payload !== 'object' || payload.ok !== true) return payload
      if (payload.turn === null || payload.turn === undefined || payload.amount === null || payload.amount === undefined) return payload
      const ts = Number(payload.ts)
      if (!Number.isFinite(ts)) return payload
      const tokens = Number.isFinite(Number(payload.tokens)) ? Math.round(Number(payload.tokens)) : null
      let best = null
      let bestScore = Infinity
      for (const item of items) {
        const diff = Math.abs(item.ts - ts)
        if (diff > 8_000) continue
        const sameTokens = tokens !== null && whaleBilledTokens(item) === tokens
        if (tokens !== null && !sameTokens && diff > 1_500) continue
        const score = diff + (sameTokens ? 0 : 1_000)
        if (score < bestScore) {
          best = item
          bestScore = score
        }
      }
      if (best === null) return payload
      payload.amount = best.cost
      return payload
    }

    function patchWhaleUsagePayload(payload, items) {
      if (!payload || typeof payload !== 'object' || payload.ok !== true) return payload
      if (!payload.all || !Array.isArray(payload.all.events)) return payload
      const ledgerDays = catalogCostsByDay(items, beijingDayKeyAt)
      if (ledgerDays.size === 0) return payload
      const used = new Set()
      const eventInfoByDay = new Map()
      for (const event of payload.all.events) {
        if (!event || typeof event !== 'object') continue
        const ts = Number(event.ts)
        if (Number.isFinite(ts)) {
          let best = null
          let bestScore = Infinity
          const eventTokens = Number.isFinite(Number(event.tokens)) ? Math.round(Number(event.tokens)) : null
          for (const item of items) {
            if (used.has(item.id)) continue
            const diff = Math.abs(item.ts - ts)
            if (diff > 10_000) continue
            const sameModel = String(item.model || '') === String(event.model || '')
            const sameTokens = eventTokens !== null && whaleBilledTokens(item) === eventTokens
            if (!sameModel && !sameTokens) continue
            if (!sameModel && diff > 3_000) continue
            if (!sameTokens && diff > 5_000) continue
            const score = diff + (sameModel ? 0 : 2_000) + (sameTokens ? 0 : 1_000)
            if (score < bestScore) {
              best = item
              bestScore = score
            }
          }
          if (best !== null) {
            used.add(best.id)
            event.cost = best.cost
          }
        }
        const day = String(event.day || '')
        if (!day) continue
        const info = eventInfoByDay.get(day) || { sum: 0, models: new Map() }
        const cost = Number(event.cost) || 0
        info.sum = roundMoney(info.sum + cost)
        const model = String(event.model || '未知')
        info.models.set(model, roundMoney((info.models.get(model) || 0) + cost))
        eventInfoByDay.set(day, info)
      }
      // Ledger turns with no matching whale event (for example after the
      // event was pruned or its timestamp drifted) still count toward the day.
      const unmatchedByDay = new Map()
      for (const item of items) {
        if (used.has(item.id)) continue
        const day = beijingDayKeyAt(item.ts)
        if (!day) continue
        const extra = unmatchedByDay.get(day) || { total: 0, models: new Map() }
        extra.total = roundMoney(extra.total + item.cost)
        const model = String(item.model || item.displayName || COST_PRICE_MODEL)
        extra.models.set(model, roundMoney((extra.models.get(model) || 0) + item.cost))
        unmatchedByDay.set(day, extra)
      }
      const affectedDays = new Set()
      for (const day of ledgerDays.keys()) affectedDays.add(day)
      for (const day of unmatchedByDay.keys()) affectedDays.add(day)
      const patchCache = new Map()
      const dayPatch = (day) => {
        if (patchCache.has(day)) return patchCache.get(day)
        const info = eventInfoByDay.get(day) || { sum: 0, models: new Map() }
        const ledger = ledgerDays.get(day)
        const extra = unmatchedByDay.get(day)
        const combinedModels = new Map()
        for (const [model, cost] of info.models) combinedModels.set(model, roundMoney((combinedModels.get(model) || 0) + cost))
        if (extra) {
          for (const [model, cost] of extra.models) {
            combinedModels.set(model, roundMoney((combinedModels.get(model) || 0) + cost))
          }
        }
        const models = [...combinedModels.entries()]
          .map(([model, cost]) => ({ model, cost, source: 'events', currency: 'CNY' }))
          .sort((a, b) => b.cost - a.cost)
        const eventEstimate = roundMoney(info.sum + (extra ? extra.total : 0))
        const modelTotal = roundMoney(models.reduce((sum, row) => sum + row.cost, 0))
        const value = { eventEstimate, models, modelTotal, ledgerCost: ledger ? ledger.total : 0, hasLedger: Boolean(ledger) }
        patchCache.set(day, value)
        return value
      }
      const patchSummary = (entry) => {
        if (!entry || typeof entry !== 'object') return
        const day = String(entry.date || entry.day || '')
        if (!affectedDays.has(day)) return
        const info = dayPatch(day)
        entry.models = info.models
        entry.modelTotal = info.modelTotal
        entry.modelCurrency = 'CNY'
        entry.eventEstimate = info.eventEstimate
        const source = String(entry.source || '')
        if (source === 'events' || entry.label === '本地估算') {
          entry.amount = info.eventEstimate
          entry.total = info.eventEstimate
          entry.source = 'events'
        } else if (info.hasLedger) {
          entry.amount = roundMoney((Number(entry.amount) || 0) + info.ledgerCost)
          entry.total = entry.amount
        }
      }
      patchSummary(payload.today)
      const patchList = list => { if (Array.isArray(list)) for (const entry of list) patchSummary(entry) }
      patchList(payload.days7)
      if (payload.all && Array.isArray(payload.all.days)) patchList(payload.all.days)
      if (Array.isArray(payload.days7)) {
        const byCurrency = {}
        for (const day of payload.days7) {
          if (!day || typeof day !== 'object') continue
          const currency = String(day.currency || 'CNY')
          byCurrency[currency] = roundMoney((byCurrency[currency] || 0) + (Number(day.total) || 0))
        }
        payload.total7ByCurrency = byCurrency
        const todayCurrency = String(payload.today?.currency || 'CNY')
        payload.total7Currency = todayCurrency
        payload.total7 = byCurrency[todayCurrency] || 0
      }
      return payload
    }

    async function patchWhaleBalancePayload(payload, items, previousFetch) {
      if (!payload || typeof payload !== 'object' || payload.ok !== true) return payload
      const today = beijingDayKeyAt(Date.now())
      if (!items.some(item => beijingDayKeyAt(item.ts) === today)) return payload
      try {
        const response = await previousFetch('/dsh-whale/usage-records.json', { cache: 'no-store' })
        if (!response || response.ok === false) return payload
        const usage = patchWhaleUsagePayload(await response.json(), items)
        const todaySummary = usage?.today
        if (todaySummary && Number.isFinite(Number(todaySummary.total ?? todaySummary.amount))) {
          payload.todayUsage = Number(todaySummary.total ?? todaySummary.amount)
          payload.todayUsageCurrency = todaySummary.currency || payload.todayUsageCurrency || 'CNY'
          if (typeof todaySummary.label === 'string' && todaySummary.label) payload.usageLabel = todaySummary.label
        }
      } catch { /* keep original balance payload when usage records are unavailable */ }
      return payload
    }

    function patchProfileStatsSnapshot(data, items) {
      if (!data || typeof data !== 'object' || !Array.isArray(data.daily)) return data
      if (!data.slotKeys || typeof data.slotKeys !== 'object') return data
      const targets = new Map()
      for (const item of items) {
        const day = localDayKeyAt(item.ts)
        if (!day) continue
        let byDay = targets.get(item.provider)
        if (!byDay) {
          byDay = new Map()
          targets.set(item.provider, byDay)
        }
        const previous = byDay.get(day) || { cost: 0, ts: item.ts }
        previous.cost = roundMoney(previous.cost + item.cost)
        if (item.ts > previous.ts) previous.ts = item.ts
        byDay.set(day, previous)
      }
      if (targets.size === 0) return data
      const keys = data.slotKeys
      for (const kind of ['providers', 'models', 'projects']) {
        if (!Array.isArray(keys[kind])) keys[kind] = []
      }
      const indexOf = (kind, value) => {
        const existing = keys[kind].indexOf(value)
        if (existing !== -1) return existing
        keys[kind].push(value)
        return keys[kind].length - 1
      }
      if (!data.prices || typeof data.prices !== 'object') data.prices = {}
      if (!data.prices.models || typeof data.prices.models !== 'object') data.prices.models = {}
      data.prices.models[COST_PRICE_MODEL] = [0, 1, 0, 0]
      data.prices.currency = 'USD'
      data.prices.unit = 'per 1M tokens'
      if (!data.billing || typeof data.billing !== 'object') data.billing = {}
      if (!data.billing.providers || typeof data.billing.providers !== 'object') data.billing.providers = {}
      const usdCny = Number(data.billing.usdCny) > 0
        ? Number(data.billing.usdCny)
        : Number(data.prices.defaultUsdCny) > 0 ? Number(data.prices.defaultUsdCny) : 7
      const modelIndex = indexOf('models', COST_PRICE_MODEL)
      for (const provider of targets.keys()) {
        data.billing.providers[provider] = { mode: 'official' }
      }
      for (const entry of data.daily) {
        if (!entry || typeof entry !== 'object' || !Array.isArray(entry.slots)) continue
        const day = String(entry.date || '')
        if (!day) continue
        for (const [provider, byDay] of targets) {
          const target = byDay.get(day)
          if (!target) continue
          const providerIndex = indexOf('providers', provider)
          const matching = []
          for (const slot of entry.slots) {
            if (!Array.isArray(slot)) continue
            const slotProvider = typeof slot[1] === 'number' ? keys.providers[slot[1]] : slot[1]
            if (slotProvider === provider) matching.push(slot)
          }
          let anchor = matching[0]
          if (anchor && matching.length > 1) {
            // Keep exactly one carrier slot for this provider/day so no empty
            // original-model slots linger in the unpriced-models list.
            entry.slots = entry.slots.filter(slot => slot === anchor || !matching.includes(slot))
          }
          if (anchor) {
            anchor[4] = 0
            anchor[5] = 0
            anchor[6] = 0
            anchor[7] = 0
          } else {
            const projectIndex = keys.projects.length > 0 ? 0 : indexOf('projects', 'dsh-every-models')
            anchor = [Math.floor(target.ts / 3600000), providerIndex, modelIndex, projectIndex, 0, 0, 0, 0]
            entry.slots.push(anchor)
          }
          anchor[1] = providerIndex
          anchor[2] = modelIndex
          const outTokens = target.cost > 0
            ? Math.max(1, Math.round(target.cost * 1_000_000 / usdCny))
            : 0
          anchor[7] = outTokens
        }
      }
      return data
    }

    function installCostDisplayBridge() {
      if (typeof window === 'undefined' || typeof window.fetch !== 'function') return () => {}
      const scopeGlobal = typeof globalThis !== 'undefined' ? globalThis : window
      const previousFetch = window.fetch.bind(window)
      const bridge = async (input, init) => {
        const response = await previousFetch(input, init)
        try {
          const rawUrl = typeof input === 'string'
            ? input
            : (input && typeof input.url === 'string' ? input.url : '')
          const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase()
          if (method !== 'GET' || !rawUrl) return response
          let pathname = ''
          try {
            const origin = typeof window.location?.origin === 'string' ? window.location.origin : 'http://localhost'
            pathname = new URL(rawUrl, origin).pathname
          } catch { return response }
          const target = pathname === '/dsh-whale/last-turn.json' ? 'last-turn'
            : pathname === '/dsh-whale/usage-records.json' ? 'usage'
            : pathname === '/dsh-whale/balance.json' ? 'balance'
            : pathname === '/api/dsh-profile-stats/snapshot' ? 'profile'
            : null
          if (target === null) return response
          if (!response || response.ok === false || response.status === 304) return response
          let data
          try {
            const copy = typeof response.clone === 'function' ? response.clone() : response
            data = await copy.json()
          } catch { return response }
          const items = await fetchCostLedgerItems(previousFetch)
          if (items.length === 0) return response
          let patched = data
          if (target === 'last-turn') patched = patchWhaleLastTurnPayload(data, items)
          else if (target === 'usage') patched = patchWhaleUsagePayload(data, items)
          else if (target === 'balance') patched = await patchWhaleBalancePayload(data, items, previousFetch)
          else if (target === 'profile') patched = patchProfileStatsSnapshot(data, items)
          return makeJsonResponse(response, patched)
        } catch { return response }
      }
      window.fetch = bridge
      if (typeof scopeGlobal.fetch === 'function') scopeGlobal.fetch = bridge
      return () => {
        if (window.fetch === bridge) window.fetch = previousFetch
        if (scopeGlobal.fetch === bridge) scopeGlobal.fetch = previousFetch
      }
    }

    function useSettings() {
      const [state, setState] = React.useState({
        status: 'loading',
        value: { ...DEFAULT_CLIENT_SETTINGS },
        error: null,
      })
      const valueRef = React.useRef(state.value)
      valueRef.current = state.value
      React.useEffect(() => {
        let alive = true
        fetch(`${API}/settings`, { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error(`settings ${String(response.status)}`)
            return response.json()
          })
          .then((payload) => {
            publishShowSentParams(payload)
            if (alive) setState({ status: 'ready', value: normalizeClientSettings(payload), error: null })
          })
          .catch((error) => {
            if (alive) {
              setState({
                status: 'error',
                value: { ...DEFAULT_CLIENT_SETTINGS },
                error: error instanceof Error ? error.message : String(error),
              })
            }
          })
        return () => { alive = false }
      }, [])
      const update = React.useCallback(async (patch) => {
        const previous = valueRef.current
        const next = normalizeClientSettings({ ...previous, ...patch })
        setState({ status: 'saving', value: next, error: null })
        try {
          const payload = await requestJson(`${API}/settings`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(patch),
          })
          publishShowSentParams(payload)
          setState({ status: 'ready', value: normalizeClientSettings(payload), error: null })
        } catch (error) {
          setState({
            status: 'error',
            value: previous,
            error: error instanceof Error ? error.message : String(error),
          })
        }
      }, [])
      return { ...state, update }
    }

    function SettingSegment({ value, options, onChange, disabled, ariaLabel }) {
      const id = React.useId()
      return h(NativeSegmentedControl, {
        id,
        value,
        options,
        onChange: next => { if (next !== value) onChange(next) },
        label: ariaLabel,
        disabled,
      })
    }

    function SettingNumber({ value, min, max, onChange, disabled, label, unit }) {
      const format = number => String(Number.isInteger(number) ? number : Number(number.toFixed(2)))
      const [draft, setDraft] = React.useState(() => format(value))
      const focusedRef = React.useRef(false)
      React.useEffect(() => {
        if (!focusedRef.current) setDraft(format(value))
      }, [value])
      const commit = () => {
        const parsed = Number(String(draft).trim())
        if (Number.isFinite(parsed)) {
          const next = clampNumber(parsed, min, max, value)
          onChange(next)
          setDraft(format(next))
        } else {
          setDraft(format(value))
        }
      }
      return h('label', { className: 'dsh-setting-inline' },
        h('span', null, label),
        h(NativeInput, {
          className: 'dsh-setting-number',
          type: 'text',
          inputMode: 'decimal',
          value: draft,
          disabled,
          'aria-label': label,
          onFocus: () => { focusedRef.current = true },
          onChange: event => setDraft(event.target.value),
          onBlur: () => { focusedRef.current = false; commit() },
          onKeyDown: event => { if (event.key === 'Enter') event.currentTarget.blur() },
        }),
        unit ? h('span', null, unit) : null,
      )
    }

    function PluginSettings({ t }) {
      const settings = useSettings()
      const busy = settings.status === 'loading' || settings.status === 'saving'
      const value = settings.value
      return h('div', { className: 'dsh-every-models-setting-stack' },
        h('div', { className: 'dsh-every-models-setting' },
          h('div', { className: 'dsh-every-models-setting-copy' },
            h('div', { className: 'dsh-every-models-setting-title' }, t('handoff.title')),
            h('p', { className: 'dsh-every-models-setting-desc' }, t('handoff.desc')),
            settings.status === 'error'
              ? h('p', { className: 'dsh-every-models-setting-error', role: 'status', title: settings.error ?? undefined }, t('handoff.error'))
              : null,
          ),
          h(NativeSwitch, {
            checked: value.handoff,
            disabled: busy,
            label: t('handoff.title'),
            onChange: next => { void settings.update({ handoff: next }) },
          }),
        ),
        h('div', { className: 'dsh-every-models-setting' },
          h('div', { className: 'dsh-every-models-setting-copy' },
            h('div', { className: 'dsh-every-models-setting-title' }, t('panel.settings.sentParams.title')),
            h('p', { className: 'dsh-every-models-setting-desc' }, t('panel.settings.sentParams.desc')),
          ),
          h(NativeSwitch, {
            checked: value.showSentParams,
            disabled: busy,
            label: t('panel.settings.sentParams.title'),
            onChange: next => { void settings.update({ showSentParams: next }) },
          }),
        ),
        h('div', { className: 'dsh-every-models-setting' },
          h('div', { className: 'dsh-every-models-setting-copy' },
            h('div', { className: 'dsh-every-models-setting-title' }, t('panel.settings.display.title')),
            h('p', { className: 'dsh-every-models-setting-desc' }, t('panel.settings.display.desc')),
          ),
          h('div', { className: 'dsh-setting-control' },
            h(SettingSegment, {
              value: value.defaultDisplayMode,
              ariaLabel: t('panel.settings.display.title'),
              disabled: busy,
              onChange: nextDisplayMode => { void settings.update({ defaultDisplayMode: nextDisplayMode }) },
              options: [
                { value: 'panel', label: t('panel.settings.display.panel') },
                { value: 'normal', label: t('panel.settings.display.normal') },
              ],
            }),
          ),
        ),
        h('div', { className: 'dsh-every-models-setting' },
          h('div', { className: 'dsh-every-models-setting-copy' },
            h('div', { className: 'dsh-every-models-setting-title' }, t('panel.settings.memory.title')),
            h('p', { className: 'dsh-every-models-setting-desc' }, t('panel.settings.memory.desc')),
          ),
          h('div', { className: 'dsh-setting-control' },
            h(SettingSegment, {
              value: value.memoryScope,
              ariaLabel: t('panel.settings.memory.title'),
              disabled: busy,
              onChange: nextScope => { void settings.update({ memoryScope: nextScope }) },
              options: [
                { value: 'session', label: t('panel.settings.memory.session') },
                { value: 'global', label: t('panel.settings.memory.global') },
              ],
            }),
          ),
        ),
        h('div', { className: 'dsh-every-models-setting' },
          h('div', { className: 'dsh-every-models-setting-copy' },
            h('div', { className: 'dsh-every-models-setting-title' }, t('panel.settings.newConv.title')),
            h('p', { className: 'dsh-every-models-setting-desc' }, t('panel.settings.newConv.desc')),
          ),
          h('div', { className: 'dsh-setting-control' },
            h(SettingSegment, {
              value: value.newConversationParams,
              ariaLabel: t('panel.settings.newConv.title'),
              disabled: busy,
              onChange: nextMode => { void settings.update({ newConversationParams: nextMode }) },
              options: [
                { value: 'default', label: t('panel.settings.newConv.default') },
                { value: 'last', label: t('panel.settings.newConv.last') },
              ],
            }),
          ),
        ),
        h('div', { className: 'dsh-every-models-setting' },
          h('div', { className: 'dsh-every-models-setting-copy' },
            h('div', { className: 'dsh-every-models-setting-title' }, t('panel.settings.time.title')),
            h('p', { className: 'dsh-every-models-setting-desc' }, t('panel.settings.time.desc')),
          ),
          h('div', { className: 'dsh-setting-control' },
            h(SettingSegment, {
              value: value.timeMode,
              ariaLabel: t('panel.settings.time.title'),
              disabled: busy,
              onChange: nextMode => { void settings.update({ timeMode: nextMode }) },
              options: [
                { value: 'A', label: t('panel.settings.time.A') },
                { value: 'B', label: t('panel.settings.time.B') },
              ],
            }),
          ),
        ),
        h('div', { className: 'dsh-every-models-setting' },
          h('div', { className: 'dsh-every-models-setting-copy' },
            h('div', { className: 'dsh-every-models-setting-title' }, t('panel.settings.accel.title')),
            h('p', { className: 'dsh-every-models-setting-desc' }, t('panel.settings.accel.desc')),
            value.accelerateEnabled
              ? h('span', { className: 'dsh-setting-warning' }, t('panel.settings.accel.warning'))
              : null,
          ),
          h('div', { className: 'dsh-setting-control' },
            value.accelerateEnabled ? h(SettingNumber, {
              value: value.accelerateThreshold,
              min: 1,
              max: 14400,
              label: t('panel.settings.accel.threshold'),
              unit: 's',
              disabled: busy,
              onChange: nextThreshold => { void settings.update({ accelerateThreshold: nextThreshold }) },
            }) : null,
            value.accelerateEnabled ? h(SettingNumber, {
              value: value.accelerateTps,
              min: 1,
              max: MAX_TPS,
              label: t('panel.settings.accel.tps'),
              unit: 't/s',
              disabled: busy,
              onChange: nextTps => { void settings.update({ accelerateTps: nextTps }) },
            }) : null,
            h(NativeSwitch, {
              checked: value.accelerateEnabled,
              disabled: busy,
              label: t('panel.settings.accel.title'),
              onChange: next => { void settings.update({ accelerateEnabled: next }) },
            }),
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
        h(NativeTag, { key: `${index}:${chip}`, tone: 'outline' }, chip)))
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
      return h('div', { className: 'dsh-every-models-settings-page' },
        h('div', { className: 'dsh-every-models-page-head' },
          h('h2', { className: 'dsh-every-models-page-title' }, t('settings.title')),
          h('p', { className: 'dsh-every-models-page-intro' }, t('settings.intro')),
        ),
        h('section', { className: 'dsh-every-models-settings-section', 'aria-label': t('settings.plugin') },
          h('h3', { className: 'dsh-every-models-section-title' }, t('settings.plugin')),
          h(PluginSettings, { t }),
        ),
        h('section', { className: 'dsh-every-models-settings-section', 'aria-label': t('catalog.title') },
          h('div', { className: 'dsh-every-models-head' },
            h('div', null,
              h('h3', { className: 'dsh-every-models-section-title' }, t('catalog.title')),
              h('p', { className: 'dsh-every-models-intro' }, t('catalog.intro')),
            ),
            catalog.status === 'ready'
              ? h('span', { className: 'dsh-every-models-count' }, t('catalog.count', { count: modelCount, providers: providerCount }))
              : null,
          ),
          h(NativeSearchField, {
            className: 'dsh-every-models-search',
            placeholder: t('catalog.search'),
            'aria-label': t('catalog.search'),
            value: query,
            onChange: setQuery,
            ...(query.length > 0 ? { clearLabel: t('catalog.clear') } : {}),
            onClear: () => setQuery(''),
          }),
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
        ),
      )
    }

    /** Translate a built-in conversation key, keeping a readable fallback if the host renamed it. */
    const SEND_LABELS = Object.freeze([
      '发送消息', '排队发送', '插话发送', '继续生成',
      'Send message', 'Queue message', 'Steer message', 'Continue generating',
    ])

    function isFakeRoute(provider) {
      return typeof provider === 'string'
        && (provider === 'dsh-every-models' || provider.startsWith('dsh-every-models-'))
    }

    function formatNumberTrim(value, digits = 2) {
      const number = Number(value)
      if (!Number.isFinite(number)) return '0'
      const factor = 10 ** digits
      return String(Math.round(number * factor) / factor)
    }

    function formatTokenAmount(value) {
      const number = Number(value)
      if (!Number.isFinite(number) || number <= 0) return '0'
      if (number >= 1_000_000) return `${formatNumberTrim(number / 1_000_000, 2)}M`
      if (number >= 1_000) return `${formatNumberTrim(number / 1_000, 2)}k`
      return String(Math.round(number))
    }

    function parseNumberText(text) {
      const cleaned = String(text).replace(/[^0-9eE+.\-]/gu, '').trim()
      if (cleaned.length === 0) return null
      const number = Number(cleaned)
      return Number.isFinite(number) ? number : null
    }

    function parseTokenAmount(text) {
      const cleaned = String(text).trim().toLowerCase().replace(/[,_\s]/gu, '')
      const matched = cleaned.match(/^([0-9]+(?:\.[0-9]+)?)(k|m|万|w)?$/u)
      if (!matched) return null
      const base = Number(matched[1])
      if (!Number.isFinite(base)) return null
      const unit = matched[2]
      const multiplier = unit === 'k' ? 1_000 : unit === 'm' ? 1_000_000 : (unit === '万' || unit === 'w') ? 10_000 : 1
      return Math.round(base * multiplier)
    }

    function formatSitesText(sites) {
      return Array.isArray(sites) ? sites.join(', ') : String(sites ?? '')
    }

    function parseSitesText(value) {
      const parts = Array.isArray(value) ? value : String(value ?? '').split(/[,，、;；\n]+/u)
      const sites = parts.map(site => String(site).trim()).filter(site => site.length > 0)
      return sites.length > 0 ? Array.from(new Set(sites)).slice(0, 12) : null
    }

    function isReasoningModel(info) {
      return !!(info && info.reasoning && Array.isArray(info.reasoning.efforts) && info.reasoning.efforts.length > 0)
    }

    function panelModelIdentity(info) {
      if (!info || typeof info !== 'object') return ''
      const vendor = typeof info.vendor === 'string' ? info.vendor : ''
      const id = typeof info.id === 'string' ? info.id : ''
      if (id.length === 0) return ''
      if (vendor.length > 0 && !id.startsWith(`${vendor}/`)) return `${vendor}/${id}`
      return id
    }

    function infoMatchesSelection(info, provider, modelId) {
      if (!info || typeof info !== 'object' || modelId.length === 0) return false
      if (typeof info.provider === 'string' && info.provider.length > 0 && info.provider !== provider) return false
      if (info.id === modelId) return true
      const identity = panelModelIdentity(info)
      return identity.length > 0 && identity === modelId
    }

    function effectiveEffortFor(info, selection) {
      if (!isReasoningModel(info)) return 'none'
      const chosen = selection && typeof selection.reasoningEffort === 'string' ? selection.reasoningEffort : ''
      if (chosen.length > 0) return chosen
      const fallback = typeof info.reasoning.defaultEffort === 'string' ? info.reasoning.defaultEffort : ''
      if (fallback.length > 0) return fallback
      const ids = info.reasoning.efforts.map(effort => (typeof effort === 'string' ? effort : effort && effort.id)).filter(Boolean)
      return ids.includes('high') ? 'high' : (ids[0] ?? 'none')
    }

    function reasoningActiveFor(info, effort) {
      return isReasoningModel(info) && typeof effort === 'string' && effort.length > 0 && effort !== 'none'
    }

    function maxThinkForModel(info, effort) {
      if (!reasoningActiveFor(info, effort)) return 0
      const limits = info.limits && typeof info.limits === 'object' ? info.limits : {}
      const limit = limits[effort] ?? limits.high ?? limits.default ?? 4800
      return clampNumber(limit, 1, MAX_TIMING, 4800)
    }

    let clientStepSequence = 0
    function newStepId(type) {
      clientStepSequence += 1
      return `${type || 'step'}-${Date.now().toString(36)}-${clientStepSequence.toString(36)}`
    }

    function defaultToolForInfo(info) {
      const tools = info && Array.isArray(info.tools) ? info.tools : []
      return tools.includes('ops_bash') ? 'ops_bash' : (tools[0] ?? '')
    }

    function defaultThinkStep(maxThink) {
      const limit = clampNumber(maxThink, 1, MAX_TIMING, 4800)
      return { id: newStepId('think'), type: 'think', seconds: Math.min(10, limit), text: '', expanded: false }
    }

    function sumThinkSteps(steps) {
      if (!Array.isArray(steps)) return 0
      let total = 0
      for (const step of steps) {
        if (step && step.type === 'think') total += clampNumber(step.seconds, 0, MAX_TIMING, 0)
      }
      return Math.round(total * 100) / 100
    }

    function contextWindowForInfo(info) {
      const value = Number(info && (info.contextWindow ?? (info.context && info.context.contextWindow)))
      return Number.isFinite(value) && value > 0 ? value : 0
    }

    function panelTokenTotal(params) {
      return Math.max(0, Number(params && params.inputTokens) || 0)
        + Math.max(0, Number(params && params.cacheReadTokens) || 0)
        + Math.max(0, Number(params && params.cacheWriteTokens) || 0)
    }

    /** Keep cache % and context % derived from token fields, matching DSH's native footer. */
    function derivePercentFields(params, info) {
      const input = Math.max(0, Number(params.inputTokens) || 0)
      const read = Math.max(0, Number(params.cacheReadTokens) || 0)
      const write = Math.max(0, Number(params.cacheWriteTokens) || 0)
      const total = input + read + write
      const next = {
        ...params,
        cachePercent: total > 0 ? Math.round(clampNumber((read / total) * 100, 0, 100, 0) * 10) / 10 : 0,
      }
      const windowSize = contextWindowForInfo(info)
      if (windowSize > 0) {
        next.contextPercent = Math.round(clampNumber((total / windowSize) * 100, 0, 100, 0) * 10) / 10
      }
      return next
    }

    function createDefaultPanelParams(info) {
      return {
        totalThinkSeconds: 0,
        inputTokens: 12_000,
        cacheReadTokens: 48_000,
        cacheWriteTokens: 0,
        outputTokens: 1_500,
        reasoningTokens: 300,
        cachePercent: 80,
        contextPercent: 6,
        cost: 0.09,
        duration: 12.8,
        ttft: 0.8,
        tps: 125,
        toolSeconds: 0,
        title: DEFAULT_TITLE,
        steps: [],
        formalOutput: info && typeof info.intro === 'string' ? info.intro : '',
      }
    }

    function normalizeClientSteps(rawSteps, info, active, maxThink) {
      if (!Array.isArray(rawSteps)) return []
      const tools = info && Array.isArray(info.tools) ? info.tools : []
      const fallbackTool = defaultToolForInfo(info) || 'ops_bash'
      const result = []
      for (const raw of rawSteps.slice(0, 64)) {
        if (!raw || typeof raw !== 'object') continue
        const type = typeof raw.type === 'string' ? raw.type : ''
        const id = typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : newStepId(type)
        const nonEmpty = (value, fallback) => {
          const text = typeof value === 'string' ? value.trim() : ''
          return text.length > 0 ? text.slice(0, 4000) : fallback
        }
        if (type === 'think') {
          if (!active) continue
          result.push({
            id,
            type: 'think',
            seconds: clampNumber(raw.seconds, 0, maxThink, Math.min(10, maxThink)),
            text: typeof raw.text === 'string' ? raw.text.slice(0, 20_000) : '',
            expanded: raw.expanded === true,
          })
        } else if (type === 'write') {
          result.push({
            id,
            type: 'write',
            file: nonEmpty(raw.file, 'list.json'),
            added: Math.round(clampNumber(raw.added, 0, 1_000_000_000, 7)),
            removed: Math.round(clampNumber(raw.removed, 0, 1_000_000_000, 12)),
          })
        } else if (type === 'read') {
          result.push({
            id,
            type: 'read',
            file: nonEmpty(raw.file, 'README.md'),
            lines: Math.round(clampNumber(raw.lines, 0, 1_000_000_000, 120)),
          })
        } else if (type === 'tool') {
          const tool = nonEmpty(raw.tool, fallbackTool)
          result.push({
            id,
            type: 'tool',
            tool: tools.length > 0 && !tools.includes(tool) ? fallbackTool : tool,
            detail: nonEmpty(raw.detail, `执行 ${tool}`),
          })
        } else if (type === 'search') {
          result.push({
            id,
            type: 'search',
            sites: parseSitesText(raw.sites) ?? ['google.com', 'github.com'],
          })
        } else if (type === 'browse') {
          result.push({
            id,
            type: 'browse',
            url: nonEmpty(raw.url, 'https://example.com'),
            title: nonEmpty(raw.title, '查看页面'),
          })
        } else if (type === 'custom') {
          result.push({ id, type: 'custom', text: nonEmpty(raw.text, '自定义步骤') })
        }
      }
      return result
    }

    function adaptPanelState(base, info, effort, meta, options = {}) {
      const active = reasoningActiveFor(info, effort)
      const maxThink = maxThinkForModel(info, effort)
      const defaults = createDefaultPanelParams(info)
      const rawParams = base && base.params && typeof base.params === 'object' ? base.params : {}
      const outputTokens = Math.round(clampNumber(rawParams.outputTokens, 1, 1_000_000_000, defaults.outputTokens))
      const params = {
        totalThinkSeconds: clampNumber(rawParams.totalThinkSeconds, 0, MAX_TIMING, defaults.totalThinkSeconds),
        inputTokens: Math.round(clampNumber(rawParams.inputTokens, 0, 1_000_000_000, defaults.inputTokens)),
        cacheReadTokens: Math.round(clampNumber(rawParams.cacheReadTokens, 0, 1_000_000_000, defaults.cacheReadTokens)),
        cacheWriteTokens: Math.round(clampNumber(rawParams.cacheWriteTokens, 0, 1_000_000_000, defaults.cacheWriteTokens)),
        outputTokens,
        reasoningTokens: Math.round(clampNumber(rawParams.reasoningTokens, 0, outputTokens, Math.min(defaults.reasoningTokens, outputTokens))),
        cachePercent: clampNumber(rawParams.cachePercent, 0, 100, defaults.cachePercent),
        contextPercent: clampNumber(rawParams.contextPercent, 0, 100, defaults.contextPercent),
        cost: clampNumber(rawParams.cost, 0, 10_000_000, defaults.cost),
        duration: clampNumber(rawParams.duration, 0.1, MAX_TIMING, defaults.duration),
        ttft: clampNumber(rawParams.ttft, 0, MAX_TIMING, defaults.ttft),
        tps: clampNumber(rawParams.tps, 0.1, MAX_TPS, defaults.tps),
        toolSeconds: clampNumber(rawParams.toolSeconds, 0, MAX_TIMING, defaults.toolSeconds),
        title: typeof rawParams.title === 'string' && rawParams.title.trim().length > 0
          ? rawParams.title.trim().slice(0, 80)
          : DEFAULT_TITLE,
        steps: normalizeClientSteps(rawParams.steps, info, active, maxThink),
        formalOutput: typeof rawParams.formalOutput === 'string' ? rawParams.formalOutput.slice(0, 60_000) : defaults.formalOutput,
      }
      const wasActive = meta && typeof meta.reasoningActive === 'boolean' ? meta.reasoningActive : null
      if (!active) params.reasoningTokens = 0
      if (!active) {
        params.steps = params.steps.filter(step => step.type !== 'think')
      } else {
        if (!params.steps.some(step => step.type === 'think')
          && (options.fresh === true || wasActive === false || options.modelChanged === true || !meta)) {
          params.steps = [defaultThinkStep(maxThink), ...params.steps]
        }
        params.steps = params.steps.map(step => (step.type === 'think'
          ? { ...step, seconds: clampNumber(step.seconds, 0, maxThink, Math.min(10, maxThink)) }
          : step))
      }
      params.totalThinkSeconds = active ? sumThinkSteps(params.steps) : 0
      const formalTouched = base && base.formalTouched === true
      if (!formalTouched && (options.fresh === true || options.modelChanged === true)) {
        params.formalOutput = defaults.formalOutput
      }
      return {
        version: PANEL_VERSION,
        displayMode: base && (base.displayMode === 'panel' || base.displayMode === 'normal') ? base.displayMode : null,
        formalTouched,
        params: derivePercentFields(params, info),
        meta: {
          modelKey: `${info && info.provider ? info.provider : ''}/${panelModelIdentity(info)}`,
          effort,
          reasoningActive: active,
          maxThink,
        },
      }
    }

    function createPanelState(info, effort) {
      const base = {
        version: PANEL_VERSION,
        displayMode: null,
        formalTouched: false,
        params: createDefaultPanelParams(info),
        meta: null,
      }
      return adaptPanelState(base, info, effort, null, { fresh: true, modelChanged: true })
    }

    function readStoredPanel(key) {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return null
        const raw = window.localStorage.getItem(key)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (parsed && parsed.version === PANEL_VERSION && parsed.params && typeof parsed.params === 'object') return parsed
      } catch {}
      return null
    }

    /** Parameter snapshot eligible to seed a new conversation (no UI-only expanded flags or display mode). */
    function lastUsedSnapshot(state) {
      const steps = Array.isArray(state.params.steps)
        ? state.params.steps.map(step => {
            if (!step || typeof step !== 'object') return step
            const { expanded, ...rest } = step
            return rest
          })
        : []
      return {
        version: PANEL_VERSION,
        formalTouched: state.formalTouched === true,
        params: { ...state.params, steps },
        meta: state.meta ?? null,
      }
    }

    function panelStateSignature(state) {
      try { return JSON.stringify(lastUsedSnapshot(state)) } catch { return '' }
    }

    /** Pick the newest last-used snapshot between local cache and the Host-global file (shared across workspaces). */
    function chooseLastUsedSnapshot(info) {
      const local = readStoredPanel(PANEL_LAST_USED_KEY)
      const rawHost = info && info.lastParams
      const host = rawHost && rawHost.version === 1 && rawHost.params && typeof rawHost.params === 'object'
        ? {
            version: PANEL_VERSION,
            formalTouched: rawHost.formalTouched === true,
            params: rawHost.params,
            meta: rawHost.meta && typeof rawHost.meta === 'object' ? rawHost.meta : null,
            updatedAt: Number(rawHost.updatedAt) || 0,
          }
        : null
      if (host && (!local || host.updatedAt >= (Number(local.updatedAt) || 0))) return host
      return local
    }

    function computePanelTiming(params, timeMode) {
      const ttft = clampNumber(params.ttft, 0, MAX_TIMING, 0.8)
      const outputTokens = clampNumber(params.outputTokens, 1, 1_000_000_000, 1500)
      if (timeMode === 'B') {
        const duration = clampNumber(params.duration, 0.1, MAX_TIMING, 12.8)
        const decode = Math.max(0.1, duration - ttft)
        const tps = clampNumber(outputTokens / decode, 0.1, MAX_TPS, 125)
        return { mode: 'B', ttft, duration, tps, outputSeconds: decode }
      }
      const tps = clampNumber(params.tps, 0.1, MAX_TPS, 125)
      const outputSeconds = outputTokens / tps
      const duration = clampNumber(ttft + outputSeconds, 0, MAX_TIMING, 12.8)
      return { mode: 'A', ttft, duration, tps, outputSeconds }
    }

    function sanitizeClientStepForHost(step, info, active, maxThink) {
      const tools = info && Array.isArray(info.tools) ? info.tools : []
      const fallbackTool = defaultToolForInfo(info) || 'ops_bash'
      if (!step || typeof step !== 'object') return null
      const id = typeof step.id === 'string' && step.id.length > 0 ? step.id : newStepId(step.type)
      const text = (value, fallback, max = 2000) => {
        const result = typeof value === 'string' ? value.trim() : ''
        return result.length > 0 ? result.slice(0, max) : fallback
      }
      switch (step.type) {
        case 'think':
          if (!active) return null
          return {
            id,
            type: 'think',
            seconds: Math.round(clampNumber(step.seconds, 0, maxThink, 10) * 100) / 100,
            text: typeof step.text === 'string' ? step.text.slice(0, 20_000) : '',
          }
        case 'write':
          return {
            id,
            type: 'write',
            file: text(step.file, 'list.json', 400),
            added: Math.round(clampNumber(step.added, 0, 1_000_000_000, 7)),
            removed: Math.round(clampNumber(step.removed, 0, 1_000_000_000, 12)),
          }
        case 'read':
          return {
            id,
            type: 'read',
            file: text(step.file, 'README.md', 400),
            lines: Math.round(clampNumber(step.lines, 0, 1_000_000_000, 120)),
          }
        case 'tool': {
          const tool = text(step.tool, fallbackTool, 200)
          return {
            id,
            type: 'tool',
            tool: tools.length > 0 && !tools.includes(tool) ? fallbackTool : tool,
            detail: text(step.detail, `执行 ${tool}`, 2000),
          }
        }
        case 'search':
          return { id, type: 'search', sites: parseSitesText(step.sites) ?? ['google.com', 'github.com'] }
        case 'browse':
          return {
            id,
            type: 'browse',
            url: text(step.url, 'https://example.com', 2000),
            title: text(step.title, '查看页面', 300),
          }
        case 'custom':
          return { id, type: 'custom', text: text(step.text, '自定义步骤', 2000) }
        default:
          return null
      }
    }

    function buildHostParams(params, info, effort, timeMode, timing) {
      const active = reasoningActiveFor(info, effort)
      const maxThink = maxThinkForModel(info, effort)
      const steps = (Array.isArray(params.steps) ? params.steps : [])
        .map(step => sanitizeClientStepForHost(step, info, active, maxThink))
        .filter(Boolean)
      const title = typeof params.title === 'string' && params.title.trim().length > 0
        ? params.title.trim().slice(0, 80)
        : DEFAULT_TITLE
      const outputTokens = Math.round(clampNumber(params.outputTokens, 1, 1_000_000_000, 1500))
      return {
        totalThinkSeconds: active ? sumThinkSteps(steps) : 0,
        inputTokens: Math.round(clampNumber(params.inputTokens, 0, 1_000_000_000, 12_000)),
        cacheReadTokens: Math.round(clampNumber(params.cacheReadTokens, 0, 1_000_000_000, 48_000)),
        cacheWriteTokens: Math.round(clampNumber(params.cacheWriteTokens, 0, 1_000_000_000, 0)),
        outputTokens,
        reasoningTokens: active ? Math.round(clampNumber(params.reasoningTokens, 0, outputTokens, Math.min(300, outputTokens))) : 0,
        cachePercent: Math.round(clampNumber(params.cachePercent, 0, 100, 80) * 10) / 10,
        contextPercent: Math.round(clampNumber(params.contextPercent, 0, 100, 6) * 10) / 10,
        cost: Math.round(clampNumber(params.cost, 0, 10_000_000, 0.09) * 10_000) / 10_000,
        duration: Math.round(clampNumber(timing.duration, 0.1, MAX_TIMING, 12.8) * 100) / 100,
        ttft: Math.round(clampNumber(params.ttft, 0, MAX_TIMING, 0.8) * 100) / 100,
        tps: Math.round(clampNumber(timing.tps, 0.1, MAX_TPS, 125) * 100) / 100,
        toolSeconds: Math.round(clampNumber(params.toolSeconds, 0, MAX_TIMING, 0) * 100) / 100,
        title,
        steps,
        formalOutput: typeof params.formalOutput === 'string' ? params.formalOutput.slice(0, 60_000) : '',
        timeMode: timeMode === 'B' ? 'B' : 'A',
      }
    }

    function distributeThinkSeconds(steps, target, maxThink) {
      const think = steps.filter(step => step.type === 'think')
      if (think.length === 0) return steps
      const max = clampNumber(maxThink, 1, MAX_TIMING, 600)
      const total = clampNumber(target, 0, max * think.length, 0)
      const weights = think.map(step => Math.max(0.1, clampNumber(step.seconds, 0, max, 1)))
      const assigned = new Map()
      const active = think.map((_, index) => index)
      let remaining = total
      while (active.length > 0) {
        const weightSum = active.reduce((sum, index) => sum + weights[index], 0)
        let cappedIndex = -1
        if (weightSum > 0) {
          for (const index of active) {
            if (remaining * (weights[index] / weightSum) >= max - 1e-9) { cappedIndex = index; break }
          }
        } else if (remaining >= max * active.length - 1e-9) {
          cappedIndex = active[0]
        }
        if (cappedIndex < 0) {
          for (const index of active) {
            assigned.set(index, weightSum > 0 ? Math.min(max, remaining * (weights[index] / weightSum)) : remaining / active.length)
          }
          break
        }
        assigned.set(cappedIndex, max)
        remaining = Math.max(0, remaining - max)
        active.splice(active.indexOf(cappedIndex), 1)
      }
      let thinkIndex = 0
      return steps.map(step => {
        if (step.type !== 'think') return step
        const value = assigned.get(thinkIndex) ?? 0
        thinkIndex += 1
        return { ...step, seconds: Math.round(clampNumber(value, 0, max, 0) * 100) / 100 }
      })
    }

    function CompactInput({
      value, format, parse, onCommit, readOnly, disabled, className,
      role, ariaLabel, placeholder, fallbackOnEmpty, numeric, min, max, inputMode, onClamp,
    }) {
      const formatValue = format ?? (inputValue => String(inputValue ?? ''))
      const [draft, setDraft] = React.useState(() => formatValue(value))
      const focusedRef = React.useRef(false)
      const cancelRef = React.useRef(false)
      React.useEffect(() => {
        if (!focusedRef.current) setDraft(formatValue(value))
      }, [value])
      const fieldClass = classNames('dsh-compact-input', className)
      if (readOnly) {
        return h(NativeInput, {
          className: fieldClass,
          'data-role': role,
          type: 'text',
          inputMode,
          readOnly: true,
          tabIndex: -1,
          'aria-label': ariaLabel ?? undefined,
          value: formatValue(value),
        })
      }
      const commit = () => {
        if (cancelRef.current) {
          cancelRef.current = false
          setDraft(formatValue(value))
          return
        }
        if (parse) {
          const parsed = parse(draft)
          if (parsed === null || parsed === undefined || (typeof parsed === 'number' && !Number.isFinite(parsed))) {
            setDraft(formatValue(value))
            return
          }
          let next = parsed
          if (numeric) {
            const fallback = typeof value === 'number' && Number.isFinite(value) ? value : (min ?? 0)
            const clamped = clampNumber(parsed, min ?? -Infinity, max ?? Infinity, fallback)
            if (onClamp && Math.abs(clamped - parsed) > 1e-9) onClamp(parsed, clamped)
            next = clamped
          }
          onCommit(next)
          setDraft(formatValue(next))
          return
        }
        const trimmed = String(draft).trim()
        const next = trimmed.length > 0 ? trimmed : (fallbackOnEmpty ?? value)
        onCommit(next)
        setDraft(formatValue(next))
      }
      return h(NativeInput, {
        className: fieldClass,
        'data-role': role,
        type: 'text',
        inputMode,
        value: draft,
        placeholder,
        disabled,
        readOnly,
        'aria-label': ariaLabel,
        onFocus: () => { focusedRef.current = true },
        onChange: event => setDraft(event.target.value),
        onBlur: () => { focusedRef.current = false; commit() },
        onKeyDown: event => {
          if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() }
          if (event.key === 'Escape') {
            cancelRef.current = true
            focusedRef.current = false
            event.currentTarget.blur()
          }
        },
      })
    }

    function PanelParamStrip({ params, reasoningActive, maxThink, timeMode, timing, onParam, onTotalThink, onNotice, t }) {
      const field = (key, label, unit, content, options = {}) => h('label', {
        key,
        className: classNames('dsh-param-field', options.className),
      },
        withTooltip(
          h('span', { className: 'dsh-param-field-label' }, unit ? `${label} (${unit})` : label),
          t(`panel.tip.${key}`),
          { maxWidth: 300 },
        ),
        content,
      )
      const numberInput = (key, options = {}) => h(CompactInput, {
        value: options.readOnly ? options.value : params[key],
        className: 'dsh-param-input',
        role: options.readOnly ? 'readonly' : 'param',
        numeric: !options.readOnly,
        readOnly: options.readOnly === true,
        min: options.min,
        max: options.max,
        format: options.format ?? formatNumberTrim,
        parse: options.parse ?? parseNumberText,
        inputMode: 'decimal',
        ariaLabel: t(`panel.param.${key}`),
        onCommit: next => onParam(key, next),
      })
      const thinkCount = Array.isArray(params.steps) ? params.steps.filter(step => step.type === 'think').length : 0
      const totalMax = reasoningActive ? maxThink * Math.max(1, thinkCount) : 0
      return h('div', { className: 'dsh-param-strip' },
        field('totalThinkSeconds', t('panel.param.totalThinkShort'), 's',
          reasoningActive
            ? h(CompactInput, {
              value: params.totalThinkSeconds,
              className: 'dsh-param-input',
              role: 'param',
              numeric: true,
              min: 0,
              max: totalMax,
              format: formatNumberTrim,
              parse: parseNumberText,
              inputMode: 'decimal',
              ariaLabel: t('panel.param.totalThinkSeconds'),
              onCommit: onTotalThink,
              onClamp: () => onNotice?.(t('panel.clampTotal', { max: totalMax })),
            })
            : h(CompactInput, {
              value: 0,
              className: 'dsh-param-input',
              role: 'readonly',
              readOnly: true,
              format: formatNumberTrim,
              ariaLabel: t('panel.param.totalThinkSeconds'),
            }),
          { className: 'dsh-param-field-think', title: reasoningActive ? undefined : t('panel.thinkOff') }),
        field('inputTokens', t('panel.param.inputTokens'), '', numberInput('inputTokens', {
          min: 0, max: 1_000_000_000, format: formatTokenAmount, parse: parseTokenAmount,
        })),
        field('cacheReadTokens', t('panel.param.cacheReadTokens'), '', numberInput('cacheReadTokens', {
          min: 0, max: 1_000_000_000, format: formatTokenAmount, parse: parseTokenAmount,
        })),
        field('cacheWriteTokens', t('panel.param.cacheWriteTokens'), '', numberInput('cacheWriteTokens', {
          min: 0, max: 1_000_000_000, format: formatTokenAmount, parse: parseTokenAmount,
        })),
        field('outputTokens', t('panel.param.outputTokens'), '', numberInput('outputTokens', {
          min: 1, max: 1_000_000_000, format: formatTokenAmount, parse: parseTokenAmount,
        })),
        field('reasoningTokens', t('panel.param.reasoningTokens'), '', numberInput('reasoningTokens', {
          min: 0, max: Math.max(1, Number(params.outputTokens) || 1), format: formatTokenAmount, parse: parseTokenAmount,
        })),
        field('cachePercent', t('panel.param.cachePercent'), '%',
          numberInput('cachePercent', { min: 0, max: 100 })),
        field('contextPercent', t('panel.param.contextPercent'), '%',
          numberInput('contextPercent', { min: 0, max: 100 })),
        field('cost', t('panel.param.cost'), '￥',
          numberInput('cost', { min: 0, max: 10_000_000, format: value => formatNumberTrim(value, 4) })),
        field('duration', t('panel.param.duration'), 's',
          numberInput('duration', {
            min: 0.1,
            max: MAX_TIMING,
            readOnly: timeMode === 'A',
            value: timing.duration,
          }),
          { title: timeMode === 'A' ? t('panel.modeATitle') : t('panel.modeBTitle') }),
        field('ttft', t('panel.param.ttft'), 's',
          numberInput('ttft', { min: 0, max: MAX_TIMING })),
        field('tps', t('panel.param.tps'), 't/s',
          numberInput('tps', {
            min: 0.1,
            max: MAX_TPS,
            readOnly: timeMode === 'B',
            value: timing.tps,
          }),
          { title: timeMode === 'B' ? t('panel.modeBTitle') : t('panel.modeATitle') }),
        field('toolSeconds', t('panel.param.toolSeconds'), 's',
          numberInput('toolSeconds', { min: 0, max: MAX_TIMING })),
        field('title', t('panel.param.title'), '',
          h(CompactInput, {
            value: params.title,
            className: 'dsh-param-input',
            role: 'title',
            inputMode: 'text',
            ariaLabel: t('panel.field.title'),
            fallbackOnEmpty: DEFAULT_TITLE,
            format: value => String(value ?? ''),
            onCommit: next => onParam('title', next),
          }),
          { className: 'dsh-param-field-title' }),
      )
    }

    function ToolSelect({ step, tools, onSelect, t }) {
      const [open, setOpen] = React.useState(false)
      const options = tools.includes(step.tool) ? tools : [step.tool, ...tools]
      const items = options.length > 0
        ? options.map(tool => ({ id: tool, label: tool }))
        : [{ id: step.tool || 'tool', label: step.tool || t('panel.step.toolEmpty') }]
      const trigger = h(NativeButton, {
        type: 'button',
        variant: 'outline',
        size: 'sm',
        className: 'dsh-step-tool-trigger',
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-label': t('panel.field.tool'),
        onClick: () => setOpen(value => !value),
      },
        h('span', null, step.tool || t('panel.step.toolEmpty')),
        h(nativeIcon('IconChevronDownOutlineRegular'), { size: 14 }),
      )
      return h(NativeMenu, {
        open,
        anchor: trigger,
        items,
        selectedId: step.tool,
        onSelect: tool => { setOpen(false); onSelect(tool) },
        onClose: () => setOpen(false),
        portal: true,
        align: 'start',
        side: 'bottom',
        listClassName: 'dsh-tool-menu',
      })
    }

    function ThinkingFlow({
      steps, tools, reasoningActive, maxThink, onStepsChange, createStep, onNotice, t,
    }) {
      const [dragIndex, setDragIndex] = React.useState(null)
      const [dropIndex, setDropIndex] = React.useState(null)
      const [menuOpen, setMenuOpen] = React.useState(false)
      const addButtonRef = React.useRef(null)

      const updateStep = (id, patch) => {
        onStepsChange(steps.map(step => (step.id === id ? { ...step, ...patch } : step)))
      }

      const renderStep = (step, index) => {
        const chips = []
        const stepLabel = t(`panel.step.${step.type}`)
        const dragHandle = withTooltip(h('span', {
          className: 'dsh-step-label',
          draggable: true,
          onDragStart: event => {
            setDragIndex(index)
            try {
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData('text/plain', String(index))
            } catch {}
          },
          onDragEnd: () => { setDragIndex(null); setDropIndex(null) },
        }, stepLabel), t(`panel.tip.step.${step.type}`), { key: 'label', maxWidth: 300 })

        if (step.type === 'think') {
          chips.push(dragHandle)
          chips.push(h(CompactInput, {
            key: 'seconds',
            value: step.seconds,
            className: 'dsh-step-input dsh-step-input-small',
            role: 'small',
            numeric: true,
            min: 0,
            max: maxThink,
            format: formatNumberTrim,
            parse: parseNumberText,
            inputMode: 'decimal',
            ariaLabel: t('panel.field.thinkSeconds'),
            onClamp: () => onNotice(t('panel.clamp', { max: maxThink })),
            onCommit: next => {
              if (next > maxThink) onNotice(t('panel.clamp', { max: maxThink }))
              updateStep(step.id, { seconds: clampNumber(next, 0, maxThink, 0) })
            },
          }))
          chips.push(h('span', { key: 'unit', className: 'dsh-step-unit' }, 's'))
          const expanded = step.expanded === true
          chips.push(h(NativeButton, {
            key: 'expand',
            type: 'button',
            variant: 'ghost',
            size: 'sm',
            className: 'dsh-think-toggle',
            icon: h(nativeIcon(expanded ? 'IconChevronDownOutlineRegular' : 'IconChevronRightOutlineRegular'), { size: 14 }),
            'aria-expanded': expanded,
            'aria-label': t(expanded ? 'panel.thinkCollapse' : 'panel.thinkExpand'),
            title: t(expanded ? 'panel.thinkCollapse' : 'panel.thinkExpand'),
            onClick: () => updateStep(step.id, { expanded: !expanded }),
          }))
        } else if (step.type === 'write') {
          chips.push(dragHandle)
          chips.push(h(CompactInput, {
            key: 'file',
            value: step.file,
            className: 'dsh-step-input dsh-step-input-file',
            role: 'file',
            inputMode: 'text',
            ariaLabel: t('panel.field.file'),
            placeholder: 'list.json',
            fallbackOnEmpty: step.file || 'list.json',
            format: value => String(value ?? ''),
            onCommit: next => updateStep(step.id, { file: next }),
          }))
          chips.push(h('span', { key: 'plus', className: 'dsh-step-add' }, '+'))
          chips.push(h(CompactInput, {
            key: 'added',
            value: step.added,
            className: 'dsh-step-input dsh-step-input-small',
            role: 'small',
            numeric: true,
            min: 0,
            max: 1_000_000_000,
            format: formatNumberTrim,
            parse: parseNumberText,
            inputMode: 'numeric',
            ariaLabel: t('panel.field.added'),
            onCommit: next => updateStep(step.id, { added: Math.round(next) }),
          }))
          chips.push(h('span', { key: 'minus', className: 'dsh-step-del' }, '-'))
          chips.push(h(CompactInput, {
            key: 'removed',
            value: step.removed,
            className: 'dsh-step-input dsh-step-input-small',
            role: 'small',
            numeric: true,
            min: 0,
            max: 1_000_000_000,
            format: formatNumberTrim,
            parse: parseNumberText,
            inputMode: 'numeric',
            ariaLabel: t('panel.field.removed'),
            onCommit: next => updateStep(step.id, { removed: Math.round(next) }),
          }))
        } else if (step.type === 'read') {
          chips.push(dragHandle)
          chips.push(h(CompactInput, {
            key: 'file',
            value: step.file,
            className: 'dsh-step-input dsh-step-input-file',
            role: 'file',
            inputMode: 'text',
            ariaLabel: t('panel.field.file'),
            placeholder: 'README.md',
            fallbackOnEmpty: step.file || 'README.md',
            format: value => String(value ?? ''),
            onCommit: next => updateStep(step.id, { file: next }),
          }))
          chips.push(h(CompactInput, {
            key: 'lines',
            value: step.lines,
            className: 'dsh-step-input dsh-step-input-small',
            role: 'small',
            numeric: true,
            min: 0,
            max: 1_000_000_000,
            format: formatNumberTrim,
            parse: parseNumberText,
            inputMode: 'numeric',
            ariaLabel: t('panel.field.lines'),
            onCommit: next => updateStep(step.id, { lines: Math.round(next) }),
          }))
          chips.push(h('span', { key: 'lines-unit', className: 'dsh-step-unit' }, t('panel.field.lines')))
        } else if (step.type === 'tool') {
          chips.push(dragHandle)
          chips.push(h(ToolSelect, {
            key: 'tool',
            step,
            tools,
            t,
            onSelect: tool => {
              updateStep(step.id, {
                tool,
                detail: step.detail && step.detail !== `执行 ${step.tool}` ? step.detail : `执行 ${tool}`,
              })
            },
          }))
          chips.push(h(CompactInput, {
            key: 'detail',
            value: step.detail,
            className: 'dsh-step-input dsh-step-input-wide',
            role: 'wide',
            inputMode: 'text',
            ariaLabel: t('panel.field.toolDetail'),
            placeholder: t('panel.field.toolDetail'),
            fallbackOnEmpty: step.detail || `执行 ${step.tool}`,
            format: value => String(value ?? ''),
            onCommit: next => updateStep(step.id, { detail: next }),
          }))
        } else if (step.type === 'search') {
          chips.push(dragHandle)
          chips.push(h(CompactInput, {
            key: 'sites',
            value: step.sites,
            className: 'dsh-step-input dsh-step-input-sites',
            role: 'sites',
            inputMode: 'text',
            ariaLabel: t('panel.field.sites'),
            placeholder: 'google.com, github.com',
            format: formatSitesText,
            parse: parseSitesText,
            onCommit: next => updateStep(step.id, { sites: Array.isArray(next) ? next : (parseSitesText(next) ?? step.sites) }),
          }))
        } else if (step.type === 'browse') {
          chips.push(dragHandle)
          chips.push(h(CompactInput, {
            key: 'url',
            value: step.url,
            className: 'dsh-step-input dsh-step-input-wide',
            role: 'wide',
            inputMode: 'url',
            ariaLabel: t('panel.field.url'),
            placeholder: 'https://example.com',
            fallbackOnEmpty: step.url || 'https://example.com',
            format: value => String(value ?? ''),
            onCommit: next => updateStep(step.id, { url: next }),
          }))
          chips.push(h(CompactInput, {
            key: 'title',
            value: step.title,
            className: 'dsh-step-input dsh-step-input-wide',
            role: 'wide',
            inputMode: 'text',
            ariaLabel: t('panel.field.pageTitle'),
            placeholder: t('panel.field.pageTitle'),
            fallbackOnEmpty: step.title || '查看页面',
            format: value => String(value ?? ''),
            onCommit: next => updateStep(step.id, { title: next }),
          }))
        } else {
          chips.push(dragHandle)
          chips.push(h(CompactInput, {
            key: 'text',
            value: step.text,
            className: 'dsh-step-input dsh-step-input-wide',
            role: 'wide',
            inputMode: 'text',
            ariaLabel: t('panel.field.custom'),
            placeholder: t('panel.field.custom'),
            fallbackOnEmpty: step.text || '自定义步骤',
            format: value => String(value ?? ''),
            onCommit: next => updateStep(step.id, { text: next }),
          }))
        }

        chips.push(h(NativeButton, {
          key: 'remove',
          type: 'button',
          variant: 'ghost',
          size: 'sm',
          className: 'dsh-step-remove',
          icon: h(nativeIcon('IconCloseOutlineRegular'), { size: 14 }),
          'aria-label': t('panel.delete'),
          title: t('panel.delete'),
          onClick: () => onStepsChange(steps.filter(item => item.id !== step.id)),
        }))

        if (step.type === 'think' && step.expanded === true) {
          chips.push(h('div', { key: 'editor', className: 'dsh-think-editor' },
            h('textarea', {
              className: 'dsh-param-textarea',
              value: step.text ?? '',
              placeholder: t('panel.thinkBodyPlaceholder'),
              'aria-label': t('panel.thinkBody'),
              onChange: event => updateStep(step.id, { text: event.target.value }),
            }),
          ))
        }

        return h('div', {
          key: step.id,
          className: `dsh-step-chip dsh-step-chip-${step.type}`,
          'data-dragging': dragIndex === index ? '' : undefined,
          'data-drop-target': dropIndex === index && dragIndex !== index ? '' : undefined,
          onDragOver: event => {
            if (dragIndex === null) return
            event.preventDefault()
            try { event.dataTransfer.dropEffect = 'move' } catch {}
            if (dropIndex !== index) setDropIndex(index)
          },
          onDragLeave: () => { if (dropIndex === index) setDropIndex(null) },
          onDrop: event => {
            event.preventDefault()
            const from = dragIndex ?? Number(event.dataTransfer.getData('text/plain'))
            if (Number.isInteger(from) && from >= 0 && from < steps.length && from !== index) {
              const next = [...steps]
              const moved = next.splice(from, 1)[0]
              next.splice(index, 0, moved)
              onStepsChange(next)
            }
            setDragIndex(null)
            setDropIndex(null)
          },
        }, chips)
      }

      const addOptions = []
      if (reasoningActive) addOptions.push('think')
      addOptions.push('write', 'read')
      if (tools.length > 0) addOptions.push('tool')
      addOptions.push('search', 'browse', 'custom')

      const addMenu = h(NativeMenu, {
        open: menuOpen,
        anchor: null,
        anchorRef: addButtonRef,
        items: addOptions.map(type => ({ id: type, label: t(`panel.add.${type}`) })),
        onSelect: type => {
          const nextStep = createStep(type)
          if (nextStep) onStepsChange([...steps, nextStep])
          setMenuOpen(false)
        },
        onClose: () => setMenuOpen(false),
        portal: true,
        align: 'start',
        side: 'bottom',
        listClassName: 'dsh-add-menu',
      })

      return h('div', { className: 'dsh-think-flow' },
        steps.map(renderStep),
        h('div', { key: 'add', className: 'dsh-add-wrap' },
          h(NativeButton, {
            ref: addButtonRef,
            type: 'button',
            variant: 'outline',
            size: 'sm',
            className: 'dsh-add-btn',
            icon: h(nativeIcon('IconPlusOutlineRegular'), { size: 14 }),
            'aria-label': t('panel.add'),
            title: t('panel.add'),
            'aria-haspopup': 'menu',
            'aria-expanded': menuOpen,
            onClick: () => setMenuOpen(value => !value),
          }),
          addMenu,
        ),
      )
    }

    function StepIcon({ type }) {
      const Icon = STEP_ICONS[type] ?? STEP_ICONS.custom
      return h(Icon, { size: 14 })
    }

    function StepSeparator() {
      return h('span', { className: 'dsh-step-sep', 'data-shimmer-decoration': '', 'aria-hidden': true })
    }

    const messageParamsCache = new Map()
    const messageParamsKey = (sessionId, rpcId) => `${typeof sessionId === 'string' ? sessionId : ''}::${rpcId}`
    const SENT_PARAMS_OVERRIDE_STORAGE = 'dsh-every-models:sent-params-visibility:v1'

    const sentParamsState = {
      loaded: false,
      visible: true,
      pending: null,
      listeners: new Set(),
    }

    function publishShowSentParams(raw) {
      const next = normalizeClientSettings(raw).showSentParams
      sentParamsState.loaded = true
      sentParamsState.visible = next
      for (const listener of [...sentParamsState.listeners]) listener(next)
    }

    function ensureSentParamsSetting() {
      if (sentParamsState.loaded || sentParamsState.pending !== null) return
      sentParamsState.pending = fetch(`${API}/settings`, { headers: { accept: 'application/json' } })
        .then(response => {
          if (!response.ok) throw new Error(`settings ${String(response.status)}`)
          return response.json()
        })
        .then(payload => { publishShowSentParams(payload) })
        .catch(() => { publishShowSentParams({ showSentParams: true }) })
        .finally(() => { sentParamsState.pending = null })
    }

    function useShowSentParams() {
      const [visible, setVisible] = React.useState(() => (sentParamsState.loaded ? sentParamsState.visible : false))
      React.useEffect(() => {
        sentParamsState.listeners.add(setVisible)
        ensureSentParamsSetting()
        return () => { sentParamsState.listeners.delete(setVisible) }
      }, [])
      return visible
    }

    const sentParamsOverrides = {
      loaded: false,
      map: {},
      listeners: new Set(),
    }

    function loadSentParamsOverrides() {
      if (sentParamsOverrides.loaded) return
      sentParamsOverrides.loaded = true
      try {
        const raw = window.localStorage.getItem(SENT_PARAMS_OVERRIDE_STORAGE)
        if (!raw) return
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object') return
        for (const [key, value] of Object.entries(parsed)) {
          if (typeof value === 'boolean') sentParamsOverrides.map[key] = value
        }
      } catch {}
    }

    function persistSentParamsOverrides() {
      try {
        window.localStorage.setItem(SENT_PARAMS_OVERRIDE_STORAGE, JSON.stringify(sentParamsOverrides.map))
      } catch {}
    }

    function setSentParamsVisibleOverride(key, visible) {
      if (typeof key !== 'string' || key.length === 0) return
      loadSentParamsOverrides()
      sentParamsOverrides.map[key] = visible === true
      const keys = Object.keys(sentParamsOverrides.map)
      if (keys.length > 500) {
        for (const oldKey of keys.slice(0, keys.length - 500)) delete sentParamsOverrides.map[oldKey]
      }
      persistSentParamsOverrides()
      for (const listener of [...sentParamsOverrides.listeners]) listener()
    }

    function useSentParamsOverride(key) {
      loadSentParamsOverrides()
      return React.useSyncExternalStore(
        callback => {
          sentParamsOverrides.listeners.add(callback)
          return () => { sentParamsOverrides.listeners.delete(callback) }
        },
        () => {
          if (typeof key !== 'string' || key.length === 0) return undefined
          const value = sentParamsOverrides.map[key]
          return typeof value === 'boolean' ? value : undefined
        },
      )
    }

    function UserParamsBar({ sessionId, rpcId, t }) {
      const showSentParams = useShowSentParams()
      const cacheKey = typeof rpcId === 'string' && rpcId.length > 0 ? messageParamsKey(sessionId, rpcId) : ''
      const override = useSentParamsOverride(cacheKey)
      const visible = typeof override === 'boolean' ? override : showSentParams
      const [params, setParams] = React.useState(() => (cacheKey ? (messageParamsCache.get(cacheKey) ?? null) : null))
      const [open, setOpen] = React.useState(true)
      const [menu, setMenu] = React.useState(null)
      const anchorRef = React.useRef(null)
      const toggleOpen = React.useCallback(() => setOpen(value => !value), [])
      React.useEffect(() => {
        if (typeof rpcId !== 'string' || rpcId.length === 0) {
          setParams(null)
          return undefined
        }
        const viewKey = messageParamsKey(sessionId, rpcId)
        const cached = messageParamsCache.get(viewKey)
        if (cached) {
          setParams(cached)
          return undefined
        }
        let alive = true
        const query = new URLSearchParams({ rpcId })
        if (typeof sessionId === 'string' && sessionId.length > 0) query.set('sessionId', sessionId)
        requestJson(`${API}/message-params?${query.toString()}`, { headers: { accept: 'application/json' } })
          .then(payload => {
            if (!alive) return
            if (payload && payload.params && typeof payload.params === 'object') {
              if (messageParamsCache.size >= 300) {
                const oldest = messageParamsCache.keys().next().value
                if (oldest !== undefined) messageParamsCache.delete(oldest)
              }
              messageParamsCache.set(viewKey, payload.params)
              setParams(payload.params)
            }
          })
          .catch(() => {})
        return () => { alive = false }
      }, [sessionId, rpcId])

      const hasParams = !!params
      React.useEffect(() => {
        if (!hasParams) return undefined
        const anchor = anchorRef.current
        const row = anchor && anchor.closest
          ? anchor.closest('[data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]')
          : null
        if (!row) return undefined
        const onContextMenu = event => {
          const selection = typeof window.getSelection === 'function' ? window.getSelection() : null
          const selectedInRow = !!(selection && !selection.isCollapsed && row.contains(selection.anchorNode) && row.contains(selection.focusNode))
          if (selectedInRow) return
          event.preventDefault()
          event.stopPropagation()
          if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation()
          setMenu({ x: event.clientX, y: event.clientY })
        }
        row.addEventListener('contextmenu', onContextMenu, true)
        return () => row.removeEventListener('contextmenu', onContextMenu, true)
      }, [hasParams, cacheKey])

      if (!params) return null
      const rows = [
        ['panel.param.totalThinkSeconds', `${formatNumberTrim(params.totalThinkSeconds, 2)}s`],
        ['panel.param.inputTokens', formatTokenAmount(params.inputTokens)],
        ['panel.param.cacheReadTokens', formatTokenAmount(params.cacheReadTokens)],
        ['panel.param.cacheWriteTokens', formatTokenAmount(params.cacheWriteTokens ?? 0)],
        ['panel.param.outputTokens', formatTokenAmount(params.outputTokens)],
        ['panel.param.reasoningTokens', formatTokenAmount(params.reasoningTokens ?? 0)],
        ['panel.param.cachePercent', `${formatNumberTrim(params.cachePercent, 1)}%`],
        ['panel.param.contextPercent', `${formatNumberTrim(params.contextPercent, 1)}%`],
        ['panel.param.cost', `${formatNumberTrim(params.cost, 4)}￥`],
        ['panel.param.duration', `${formatNumberTrim(params.duration, 2)}s`],
        ['panel.param.ttft', `${formatNumberTrim(params.ttft, 2)}s`],
        ['panel.param.tps', formatNumberTrim(params.tps, 2)],
        ['panel.param.toolSeconds', `${formatNumberTrim(params.toolSeconds ?? 0, 2)}s`],
        ['panel.param.title', String(params.title ?? DEFAULT_TITLE)],
      ]
      const summary = t('params.sentSummary', {
        think: formatNumberTrim(params.totalThinkSeconds, 2),
        duration: formatNumberTrim(params.duration, 2),
        tps: formatNumberTrim(params.tps, 2),
      })
      const tags = rows.map(([labelKey, value]) => {
        const tipKey = labelKey.replace('panel.param.', 'panel.tip.')
        return withTooltip(
          h('span', { key: labelKey, className: 'dsh-tip-anchor' },
            h(NativeTag, { tone: 'outline' }, `${t(labelKey)} ${value}`)),
          t(tipKey),
          { maxWidth: 300 },
        )
      })
      const bar = visible
        ? h('div', { className: 'dsh-every-models-user-params', 'data-dsh-user-params': '' },
          h(NativeDisclosureRow, {
            icon: h(StepIcon, { type: 'params' }),
            title: t('params.title'),
            open,
            expandable: true,
            expandOnRowClick: true,
            keepContentWhenOpen: true,
            onToggle: toggleOpen,
            collapsedContent: [
              h(StepSeparator, { key: 'sep' }),
              h('span', { key: 'summary', className: 'dsh-step-summary' }, summary),
            ],
          }, open ? h('div', { className: 'dsh-user-params-body' }, tags) : null),
        )
        : null
      const anchor = h('span', {
        ref: anchorRef,
        className: 'dsh-every-models-user-params-anchor',
        'data-dsh-user-params': '',
        'data-hidden': visible ? undefined : '',
        'data-rpc-id': typeof rpcId === 'string' ? rpcId : undefined,
        style: visible ? { display: 'contents' } : { display: 'none' },
      }, bar)
      const menuNode = menu
        ? h(NativeMenu, {
          open: true,
          anchor: null,
          anchorPoint: { x: menu.x, y: menu.y },
          contextual: true,
          portal: true,
          autoFocus: true,
          listClassName: 'dsh-user-params-menu',
          items: [
            { id: 'show', label: t('params.menu.show') },
            { id: 'hide', label: t('params.menu.hide') },
          ],
          selectedId: visible ? 'show' : 'hide',
          onSelect: id => {
            setSentParamsVisibleOverride(cacheKey, id === 'show')
            setMenu(null)
          },
          onClose: () => setMenu(null),
        })
        : null
      return h(React.Fragment, null, anchor, menuNode)
    }

    function ParamPanelOverlay({ sessionId, useInput, inputActions, useProjection, t, modelDirectories }) {
      const projectedSelection = useProjection('modelSelection', value => (value ? (value.next ?? value.lastUsed ?? null) : null))
      const directory = React.useMemo(() => {
        if (!modelDirectories || typeof modelDirectories.directoryFor !== 'function') return null
        if (typeof sessionId !== 'string' || sessionId.length === 0) return null
        try {
          return modelDirectories.directoryFor(sessionId)
        } catch {
          return null
        }
      }, [modelDirectories, sessionId])
      const subscribeDirectory = React.useCallback(callback => {
        const store = directory && directory.store
        if (!store || typeof store.subscribe !== 'function') return () => {}
        return store.subscribe(callback)
      }, [directory])
      const getDirectorySnapshot = React.useCallback(() => {
        const store = directory && directory.store
        if (!store || typeof store.getSnapshot !== 'function') return null
        try {
          return store.getSnapshot()
        } catch {
          return null
        }
      }, [directory])
      const directoryState = React.useSyncExternalStore(subscribeDirectory, getDirectorySnapshot, () => null)
      React.useEffect(() => {
        if (!directory || typeof directory.load !== 'function') return
        try {
          void Promise.resolve(directory.load()).catch(() => {})
        } catch {}
      }, [directory])
      const selection = (directoryState && directoryState.current) || projectedSelection
      const draft = useInput(state => (state && typeof state.draft === 'string' ? state.draft : ''))
      const phase = useInput(state => (state && typeof state.phase === 'string' ? state.phase : 'plain'))
      const provider = selection && typeof selection.provider === 'string' ? selection.provider : ''
      const modelId = selection && typeof selection.model === 'string' ? selection.model : ''
      const fakeActive = isFakeRoute(provider) && modelId.length > 0

      const [reloadTick, setReloadTick] = React.useState(0)
      const [infoState, setInfoState] = React.useState({ status: 'idle', data: null, error: null })
      const [settingsOverride, setSettingsOverride] = React.useState({})
      const [panelState, setPanelState] = React.useState(null)
      const [userMessage, setUserMessage] = React.useState(typeof draft === 'string' ? draft : '')
      const [notice, setNotice] = React.useState('')
      const [menu, setMenu] = React.useState(null)

      const anchorRef = React.useRef(null)
      const userMessageRef = React.useRef(typeof draft === 'string' ? draft : '')
      const loadedKeyRef = React.useRef(null)
      const stateOwnerKeyRef = React.useRef(null)
      const seedSignatureRef = React.useRef(null)
      const prevLimitKeyRef = React.useRef(null)
      const prevModelKeyRef = React.useRef(null)
      const submitLockRef = React.useRef(false)
      const latestRef = React.useRef({})

      React.useEffect(() => {
        if (!fakeActive) {
          setInfoState({ status: 'idle', data: null, error: null })
          return undefined
        }
        let alive = true
        setInfoState({ status: 'loading', data: null, error: null })
        const query = new URLSearchParams({ provider, model: modelId })
        if (typeof sessionId === 'string' && sessionId.length > 0) query.set('sessionId', sessionId)
        requestJson(`${API}/panel-info?${query.toString()}`, { headers: { accept: 'application/json' } })
          .then(payload => {
            if (alive) setInfoState({ status: 'ready', data: payload, error: null })
          })
          .catch(error => {
            if (alive) {
              setInfoState({
                status: 'error',
                data: null,
                error: error instanceof Error ? error.message : String(error),
              })
            }
          })
        return () => { alive = false }
      }, [fakeActive, provider, modelId, sessionId, reloadTick])

      const rawInfo = infoState.data
      // A model switch renders once with the old response still in state while
      // the new panel-info request is starting; never adapt or render stale info.
      const info = rawInfo && infoMatchesSelection(rawInfo, provider, modelId) ? rawInfo : null
      const infoLoading = fakeActive && (infoState.status === 'loading' || (infoState.status === 'ready' && !info))
      const infoSettings = info && info.settings && typeof info.settings === 'object' ? info.settings : DEFAULT_CLIENT_SETTINGS
      const settings = React.useMemo(
        () => normalizeClientSettings({ ...infoSettings, ...settingsOverride }),
        [infoSettings, settingsOverride],
      )
      const effectiveEffort = effectiveEffortFor(info, selection)
      const reasoningActive = reasoningActiveFor(info, effectiveEffort)
      const maxThink = maxThinkForModel(info, effectiveEffort)
      const storageKey = info
        ? `${PANEL_STORAGE_PREFIX}${settings.memoryScope === 'global' ? 'global' : String(sessionId ?? 'default')}`
        : ''

      React.useEffect(() => {
        if (!info || infoState.status !== 'ready' || storageKey.length === 0) return
        const currentModelKey = `${provider}/${modelId}`
        const limitKey = `${currentModelKey}::${effectiveEffort}`
        if (loadedKeyRef.current !== storageKey) {
          const stored = readStoredPanel(storageKey)
          const inherited = !stored && settings.newConversationParams === 'last'
            ? chooseLastUsedSnapshot(info)
            : null
          const fromLastUsed = !!(inherited && inherited.params)
          loadedKeyRef.current = storageKey
          prevLimitKeyRef.current = limitKey
          prevModelKeyRef.current = currentModelKey
          setPanelState(() => {
            // storageKey changed (session scope <-> global scope or another session):
            // never carry the previous scope's params into the new storage bucket.
            const seed = stored && stored.params
              ? stored
              : fromLastUsed
                ? { ...inherited, displayMode: null }
                : createPanelState(info, effectiveEffort)
            const meta = seed && seed.meta ? seed.meta : null
            const storedModel = meta && meta.modelKey ? meta.modelKey : null
            const modelChanged = !!(storedModel && storedModel !== currentModelKey)
            const adapted = adaptPanelState(seed, info, effectiveEffort, meta, {
              fresh: !stored && !fromLastUsed,
              modelChanged,
            })
            seedSignatureRef.current = panelStateSignature(adapted)
            stateOwnerKeyRef.current = storageKey
            return adapted
          })
          return
        }
        if (prevLimitKeyRef.current !== limitKey) {
          const modelChanged = prevModelKeyRef.current !== currentModelKey
          prevLimitKeyRef.current = limitKey
          prevModelKeyRef.current = currentModelKey
          setPanelState(prev => (prev
            ? adaptPanelState(prev, info, effectiveEffort, prev.meta ?? null, { fresh: false, modelChanged })
            : createPanelState(info, effectiveEffort)))
        }
      }, [infoState.status, info, provider, modelId, effectiveEffort, storageKey, settings.newConversationParams])

      const previousTimeModeRef = React.useRef(settings.timeMode)
      React.useEffect(() => {
        const previousMode = previousTimeModeRef.current
        previousTimeModeRef.current = settings.timeMode
        if (previousMode !== 'A' || settings.timeMode !== 'B') return
        setPanelState(prevState => {
          if (!prevState) return prevState
          const timing = computePanelTiming(prevState.params, 'A')
          const duration = Math.round(clampNumber(timing.duration, 0.1, MAX_TIMING, 12.8) * 100) / 100
          if (Math.abs((Number(prevState.params.duration) || 0) - duration) < 0.001) return prevState
          return { ...prevState, params: { ...prevState.params, duration } }
        })
      }, [settings.timeMode])

      React.useEffect(() => {
        if (!panelState || !storageKey || infoState.status !== 'ready') return
        if (stateOwnerKeyRef.current !== storageKey) return
        try {
          window.localStorage.setItem(storageKey, JSON.stringify({
            version: PANEL_VERSION,
            displayMode: panelState.displayMode,
            formalTouched: panelState.formalTouched,
            params: panelState.params,
            meta: panelState.meta,
          }))
          const snapshot = lastUsedSnapshot(panelState)
          const signature = JSON.stringify(snapshot)
          if (seedSignatureRef.current !== signature) {
            const updatedAt = Date.now()
            window.localStorage.setItem(PANEL_LAST_USED_KEY, JSON.stringify({ ...snapshot, updatedAt }))
            seedSignatureRef.current = signature
            const live = latestRef.current
            const liveInfo = live && live.info ? live.info : info
            const liveSelection = live && live.selection ? live.selection : selection
            if (liveInfo && liveSelection && typeof liveSelection.provider === 'string' && typeof liveSelection.model === 'string') {
              requestJson(`${API}/last-params`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                  provider: liveSelection.provider,
                  model: liveSelection.model,
                  reasoningEffort: effectiveEffortFor(liveInfo, liveSelection),
                  params: snapshot.params,
                  formalTouched: snapshot.formalTouched,
                  updatedAt,
                }),
              }).catch(() => {})
            }
          }
        } catch {}
      }, [panelState, storageKey, infoState.status])

      React.useEffect(() => {
        if (!fakeActive) return
        if (draft === userMessageRef.current) return
        userMessageRef.current = draft
        setUserMessage(draft)
      }, [draft, fakeActive])

      React.useEffect(() => {
        if (!notice) return undefined
        const timer = window.setTimeout(() => setNotice(''), 4500)
        return () => window.clearTimeout(timer)
      }, [notice])

      const panelReady = !!(fakeActive && info && panelState && infoState.status === 'ready')
      const activeDisplayMode = panelState ? (panelState.displayMode ?? settings.defaultDisplayMode) : settings.defaultDisplayMode
      const panelVisible = panelReady && activeDisplayMode === 'panel'
      const mode = panelReady && activeDisplayMode === 'panel' ? 'panel' : 'normal'

      const patchSettings = React.useCallback(async (patch) => {
        setSettingsOverride(prev => ({ ...prev, ...patch }))
        try {
          const payload = await requestJson(`${API}/settings`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(patch),
          })
          const normalized = normalizeClientSettings(payload)
          publishShowSentParams(payload)
          const applied = {}
          for (const key of Object.keys(patch)) applied[key] = normalized[key]
          setSettingsOverride(prev => ({ ...prev, ...applied }))
        } catch (error) {
          setSettingsOverride(prev => {
            const next = { ...prev }
            for (const key of Object.keys(patch)) delete next[key]
            return next
          })
          setNotice(t('panel.settings.error'))
        }
      }, [t])

      const buildBody = React.useCallback(() => {
        const current = latestRef.current
        if (!current.panelReady || !current.info || !current.panelState || !current.selection) return null
        if (typeof current.sessionId !== 'string' || current.sessionId.length === 0) return null
        const effort = effectiveEffortFor(current.info, current.selection)
        const timeMode = current.settings.timeMode === 'B' ? 'B' : 'A'
        const timing = computePanelTiming(current.panelState.params, timeMode)
        const params = buildHostParams(current.panelState.params, current.info, effort, timeMode, timing)
        return {
          sessionId: current.sessionId,
          provider: current.selection.provider,
          model: current.selection.model,
          reasoningEffort: effort,
          params,
        }
      }, [])

      const postPanelState = React.useCallback(() => {
        const body = buildBody()
        if (!body) return Promise.resolve(null)
        return requestJson(`${API}/panel-state`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
      }, [buildBody])

      const submitPanel = React.useCallback(async () => {
        const current = latestRef.current
        if (!current.panelReady) return
        const message = current.mode === 'panel' ? current.userMessage : current.inputDraft
        if (typeof message !== 'string' || message.trim().length === 0) return
        if (submitLockRef.current) return
        submitLockRef.current = true
        try {
          try {
            await postPanelState()
          } catch (error) {
            current.notify?.(current.t ? current.t('panel.syncError') : '')
            return
          }
          const actions = latestRef.current.inputActions
          if (actions && typeof actions.submit === 'function') actions.submit()
        } finally {
          window.setTimeout(() => { submitLockRef.current = false }, 160)
        }
      }, [postPanelState])

      React.useEffect(() => {
        const getCard = () => {
          const anchor = anchorRef.current
          return anchor && anchor.closest ? anchor.closest('[data-composer-card]') : null
        }
        const onKeyDown = event => {
          if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
          const current = latestRef.current
          if (!current.panelReady) return
          const card = getCard()
          const target = event.target instanceof Element ? event.target : null
          if (!card || !target || !card.contains(target)) return
          if (!target.closest('[data-input-scroll]')) return
          if (current.phase && current.phase !== 'plain') return
          if (typeof current.inputDraft !== 'string' || current.inputDraft.trim().length === 0) return
          event.preventDefault()
          event.stopImmediatePropagation()
          void submitPanel()
        }
        const onClick = event => {
          const current = latestRef.current
          if (!current.panelReady) return
          const card = getCard()
          const target = event.target instanceof Element ? event.target : null
          if (!card || !target || !card.contains(target)) return
          const button = target.closest('button')
          if (!button || button.disabled) return
          const label = (button.getAttribute('aria-label') ?? '').trim()
          if (!SEND_LABELS.includes(label)) return
          const message = current.mode === 'panel' ? current.userMessage : current.inputDraft
          if (typeof message !== 'string' || message.trim().length === 0) return
          event.preventDefault()
          event.stopImmediatePropagation()
          void submitPanel()
        }
        window.addEventListener('keydown', onKeyDown, true)
        document.addEventListener('click', onClick, true)
        return () => {
          window.removeEventListener('keydown', onKeyDown, true)
          document.removeEventListener('click', onClick, true)
        }
      }, [submitPanel])

      const syncSignature = React.useMemo(() => {
        if (!fakeActive || infoState.status !== 'ready' || !info || !panelState || !selection) return ''
        if (typeof sessionId !== 'string' || sessionId.length === 0) return ''
        const steps = Array.isArray(panelState.params.steps)
          ? panelState.params.steps.map(step => {
            const { expanded, ...rest } = step
            return rest
          })
          : []
        return JSON.stringify({
          sessionId,
          provider,
          model: modelId,
          effort: effectiveEffort,
          timeMode: settings.timeMode,
          params: { ...panelState.params, steps },
        })
      }, [fakeActive, infoState.status, info, panelState, selection, sessionId, provider, modelId, effectiveEffort, settings.timeMode])

      React.useEffect(() => {
        if (!syncSignature) return undefined
        const timer = window.setTimeout(() => { void postPanelState().catch(() => {}) }, 220)
        return () => window.clearTimeout(timer)
      }, [syncSignature, postPanelState])

      React.useEffect(() => {
        const onContextMenu = event => {
          const current = latestRef.current
          if (!current.fakeActive) return
          const anchor = anchorRef.current
          const card = anchor && anchor.closest ? anchor.closest('[data-composer-card]') : null
          const target = event.target instanceof Element ? event.target : null
          if (!card || !target || !card.contains(target)) return
          if (target.closest('.dsh-param-menu')) return
          event.preventDefault()
          event.stopPropagation()
          const x = Math.max(4, Math.min(event.clientX, Math.max(4, window.innerWidth - 236)))
          const y = Math.max(4, Math.min(event.clientY, Math.max(4, window.innerHeight - 96)))
          setMenu({ x, y })
        }
        document.addEventListener('contextmenu', onContextMenu, true)
        return () => document.removeEventListener('contextmenu', onContextMenu, true)
      }, [])

      React.useEffect(() => {
        const anchor = anchorRef.current
        const card = anchor && anchor.closest ? anchor.closest('[data-composer-card]') : null
        if (!card) return undefined
        if (panelVisible) card.setAttribute('data-dsh-param-panel', '')
        else card.removeAttribute('data-dsh-param-panel')
        return () => { card.removeAttribute('data-dsh-param-panel') }
      }, [panelVisible, fakeActive])

      latestRef.current = {
        fakeActive,
        panelReady,
        info,
        panelState,
        settings,
        selection,
        sessionId,
        userMessage,
        inputDraft: draft,
        phase,
        mode,
        inputActions,
        t,
        notify: message => setNotice(message),
      }

      if (!fakeActive) return null

      const changeUserMessage = value => {
        userMessageRef.current = value
        setUserMessage(value)
        try { latestRef.current.inputActions?.setDraft?.(value) } catch {}
      }

      const toggleDisplayMode = () => {
        setPanelState(prev => {
          if (!prev) return prev
          const currentMode = prev.displayMode ?? settings.defaultDisplayMode ?? 'panel'
          const nextMode = currentMode === 'panel' ? 'normal' : 'panel'
          if (nextMode === 'panel') {
            const currentDraft = typeof latestRef.current.inputDraft === 'string' ? latestRef.current.inputDraft : ''
            userMessageRef.current = currentDraft
            setUserMessage(currentDraft)
          } else {
            try { latestRef.current.inputActions?.setDraft?.(userMessageRef.current) } catch {}
          }
          return { ...prev, displayMode: nextMode }
        })
        setMenu(null)
      }

      const updateParam = (key, value) => {
        setPanelState(prev => {
          if (!prev) return prev
          let nextParams = { ...prev.params, [key]: value }
          if (key === 'title') {
            nextParams.title = typeof value === 'string' && value.trim().length > 0
              ? value.trim().slice(0, 80)
              : DEFAULT_TITLE
          }
          if (key === 'outputTokens') {
            nextParams.reasoningTokens = Math.min(
              Math.max(0, Number(nextParams.reasoningTokens) || 0),
              Math.max(1, Number(value) || 1),
            )
          }
          if (key === 'reasoningTokens') {
            nextParams.reasoningTokens = Math.min(
              Math.max(0, Number(value) || 0),
              Math.max(1, Number(prev.params.outputTokens) || 1),
            )
          }
          if (key === 'cachePercent') {
            const pct = clampNumber(value, 0, 100, Number(prev.params.cachePercent) || 0)
            const currentTotal = Math.round(panelTokenTotal(prev.params))
            const total = currentTotal > 0 ? currentTotal : 100_000
            const write = Math.min(total, Math.max(0, Math.round(Number(prev.params.cacheWriteTokens) || 0)))
            const read = Math.round(clampNumber((total - write) * pct / 100, 0, Math.max(0, total - write), 0))
            nextParams.cacheWriteTokens = write
            nextParams.cacheReadTokens = read
            nextParams.inputTokens = Math.max(0, total - write - read)
            nextParams.cachePercent = pct
          } else if (key === 'contextPercent') {
            const pct = clampNumber(value, 0, 100, Number(prev.params.contextPercent) || 0)
            const windowSize = contextWindowForInfo(info)
            if (windowSize > 0) {
              const target = Math.min(1_000_000_000, Math.max(0, Math.round(windowSize * pct / 100)))
              const currentTotal = panelTokenTotal(prev.params)
              const oldWrite = Math.max(0, Number(prev.params.cacheWriteTokens) || 0)
              const oldRead = Math.max(0, Number(prev.params.cacheReadTokens) || 0)
              if (target === 0) {
                nextParams.inputTokens = 0
                nextParams.cacheReadTokens = 0
                nextParams.cacheWriteTokens = 0
              } else if (currentTotal === 0) {
                const read = Math.round(target * 0.8)
                nextParams.cacheWriteTokens = 0
                nextParams.cacheReadTokens = read
                nextParams.inputTokens = target - read
              } else {
                const ratio = target / currentTotal
                const write = Math.min(target, Math.round(oldWrite * ratio))
                const read = Math.min(target - write, Math.round(oldRead * ratio))
                nextParams.cacheWriteTokens = write
                nextParams.cacheReadTokens = read
                nextParams.inputTokens = Math.max(0, target - write - read)
              }
              nextParams.contextPercent = pct
            }
          }
          if (key === 'inputTokens' || key === 'cacheReadTokens' || key === 'cacheWriteTokens'
            || key === 'cachePercent' || key === 'contextPercent') {
            nextParams = derivePercentFields(nextParams, info)
          }
          return { ...prev, params: nextParams }
        })
      }

      const changeSteps = nextSteps => {
        setPanelState(prev => {
          if (!prev) return prev
          const active = prev.meta && typeof prev.meta.reasoningActive === 'boolean'
            ? prev.meta.reasoningActive
            : reasoningActiveFor(info, effectiveEffort)
          return {
            ...prev,
            params: {
              ...prev.params,
              steps: nextSteps,
              totalThinkSeconds: active ? sumThinkSteps(nextSteps) : 0,
            },
          }
        })
      }

      const createStep = type => {
        const tools = info && Array.isArray(info.tools) ? info.tools : []
        const fallbackTool = defaultToolForInfo(info) || 'ops_bash'
        if (type === 'think') return reasoningActive ? defaultThinkStep(maxThink) : null
        if (type === 'write') return { id: newStepId('write'), type: 'write', file: 'list.json', added: 7, removed: 12 }
        if (type === 'read') return { id: newStepId('read'), type: 'read', file: 'README.md', lines: 120 }
        if (type === 'tool') {
          if (tools.length === 0) return null
          return { id: newStepId('tool'), type: 'tool', tool: fallbackTool, detail: `执行 ${fallbackTool}` }
        }
        if (type === 'search') return { id: newStepId('search'), type: 'search', sites: ['google.com', 'github.com'] }
        if (type === 'browse') return { id: newStepId('browse'), type: 'browse', url: 'https://example.com', title: '查看页面' }
        return { id: newStepId('custom'), type: 'custom', text: '自定义步骤' }
      }

      const commitTotalThink = next => {
        if (!reasoningActive || !panelState) return
        const thinkSteps = panelState.params.steps.filter(step => step.type === 'think')
        const maxTotal = maxThink * Math.max(1, thinkSteps.length)
        const target = clampNumber(next, 0, maxTotal, panelState.params.totalThinkSeconds)
        if (next > maxTotal) setNotice(t('panel.clampTotal', { max: maxTotal }))
        if (thinkSteps.length === 0) {
          if (target <= 0) {
            setPanelState(prev => (prev ? { ...prev, params: { ...prev.params, totalThinkSeconds: 0 } } : prev))
            return
          }
          changeSteps([...panelState.params.steps, { ...defaultThinkStep(maxThink), seconds: target }])
          return
        }
        if (thinkSteps.length === 1) {
          changeSteps(panelState.params.steps.map(step => (step.type === 'think'
            ? { ...step, seconds: clampNumber(target, 0, maxThink, 0) }
            : step)))
          return
        }
        changeSteps(distributeThinkSeconds(panelState.params.steps, target, maxThink))
      }

      let panelContent = null
      if (infoLoading && activeDisplayMode === 'panel') {
        panelContent = h('div', { className: 'dsh-panel-loading' }, h('span', null, t('panel.loading')))
      } else if (infoState.status === 'error' && activeDisplayMode === 'panel') {
        panelContent = h('div', { className: 'dsh-panel-error' },
          h('span', null, t('panel.error')),
          h(NativeButton, {
            type: 'button',
            variant: 'ghost',
            size: 'sm',
            className: 'dsh-panel-retry',
            onClick: () => setReloadTick(value => value + 1),
          }, t('panel.retry')),
        )
      } else if (panelVisible && info && panelState) {
        const params = panelState.params
        const timing = computePanelTiming(params, settings.timeMode)
        const tools = Array.isArray(info.tools) ? info.tools : []
        panelContent = h('div', { className: 'dsh-param-panel' },
          h('div', { className: 'dsh-param-head' },
            h('span', { className: 'dsh-param-model', title: `${info.displayName ?? modelId} · ${info.vendorName ?? ''}` },
              t('panel.title', { name: info.displayName ?? modelId })),
            h('div', { className: 'dsh-param-head-right' },
              h(SettingSegment, {
                value: settings.timeMode,
                ariaLabel: t('panel.settings.time.title'),
                onChange: nextMode => { if (settings.timeMode !== nextMode) void patchSettings({ timeMode: nextMode }) },
                options: [
                  { value: 'A', label: t('panel.modeA'), title: t('panel.modeATitle') },
                  { value: 'B', label: t('panel.modeB'), title: t('panel.modeBTitle') },
                ],
              }),
            ),
          ),
          notice ? h('div', { className: 'dsh-clamp-note', role: 'status' }, notice) : null,
          h(PanelParamStrip, {
            params,
            reasoningActive,
            maxThink,
            timeMode: settings.timeMode,
            timing,
            onParam: updateParam,
            onTotalThink: commitTotalThink,
            onNotice: setNotice,
            t,
          }),
          h('div', { className: 'dsh-think-section' },
            h('div', { className: 'dsh-think-head' },
              withTooltip(h('span', { className: 'dsh-think-section-title' }, t('panel.section.think')), t('panel.tip.section.think'), { maxWidth: 300 }),
              reasoningActive
                ? h('span', { className: 'dsh-limit-note' }, t('panel.limit', { max: maxThink }))
                : h('span', { className: 'dsh-limit-note' }, t('panel.thinkOff')),
            ),
            h(ThinkingFlow, {
              steps: params.steps,
              tools,
              reasoningActive,
              maxThink,
              onStepsChange: changeSteps,
              createStep,
              onNotice: setNotice,
              t,
            }),
          ),
          h('div', { className: 'dsh-param-section dsh-formal-chip' },
            h('div', { className: 'dsh-formal-head' },
              withTooltip(h('span', { className: 'dsh-formal-label' }, t('panel.formal')), t('panel.tip.section.formal'), { maxWidth: 300 }),
              h('span', { className: 'dsh-param-hint' }, t('panel.formalHint')),
            ),
            h('textarea', {
              className: 'dsh-param-textarea dsh-formal-textarea',
              rows: 2,
              value: params.formalOutput,
              placeholder: t('panel.formalPlaceholder'),
              'aria-label': t('panel.formal'),
              onChange: event => {
                const value = event.target.value
                setPanelState(prev => (prev
                  ? { ...prev, formalTouched: true, params: { ...prev.params, formalOutput: value.slice(0, 60_000) } }
                  : prev))
              },
            }),
          ),
          h('div', { className: 'dsh-param-section dsh-user-box' },
            h('div', { className: 'dsh-user-head' },
              withTooltip(h('span', { className: 'dsh-user-label' }, t('panel.userMessage')), t('panel.tip.section.user'), { maxWidth: 300 }),
              h('span', { className: 'dsh-param-hint' }, t('panel.userHint')),
            ),
            h('textarea', {
              className: 'dsh-param-textarea dsh-user-textarea',
              rows: 1,
              value: userMessage,
              placeholder: t('panel.userPlaceholder'),
              'aria-label': t('panel.userMessage'),
              onChange: event => changeUserMessage(event.target.value),
              onKeyDown: event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
                  event.preventDefault()
                  void submitPanel()
                }
              },
            }),
          ),
        )
      }

      const menuNode = menu
        ? h(NativeMenu, {
          open: true,
          anchor: null,
          anchorPoint: { x: menu.x, y: menu.y },
          contextual: true,
          portal: true,
          autoFocus: true,
          listClassName: 'dsh-param-menu',
          items: [{
            id: 'toggle-display-mode',
            label: `${t('panel.contextMenu')}：${mode === 'panel' ? t('panel.settings.display.normal') : t('panel.settings.display.panel')}`,
            icon: h(StepIcon, { type: 'params' }),
          }],
          onSelect: id => { if (id === 'toggle-display-mode') toggleDisplayMode() },
          onClose: () => setMenu(null),
        })
        : null

      return h('span', { ref: anchorRef, className: 'dsh-panel-anchor' }, panelContent, menuNode)
    }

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

    function selectUserRpc(owner) {
      const source = owner && typeof owner === 'object' ? owner.source : null
      if (!source || typeof source !== 'object') return null
      const rpcId = typeof source.rpcId === 'string' && source.rpcId.length > 0 ? source.rpcId : null
      return rpcId ? { rpcId } : null
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.session', 'uiConversation', 'modelDirectories'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'dsh-every-models: locale')
        ctx.effect(() => installCostDisplayBridge(), 'dsh-every-models: effective cost display bridge')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = 'dsh-every-models'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'dsh-every-models: catalog styles')
        const t = ctx.locale.bind(NS)
        const tConversation = ctx.locale.bind('conversation')
        ctx.slots.inject('conversation.input.placeholder', () => ctx.slots.register({
          name: 'conversation.input.placeholder',
          priority: 0,
          locale: NS,
          select: owner => ({ sessionId: owner.sessionId }),
        }, props => h(InputPlaceholderGuide, { ...props, t, tConversation })))
        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay',
          id: 'dsh-every-models-panel',
          order: 0,
          locale: NS,
        }, props => h(ParamPanelOverlay, { ...props, t, modelDirectories: ctx.modelDirectories })))
        ctx.slots.inject('conversation.chat.user.before', () => ctx.slots.register({
          name: 'conversation.chat.user.before',
          select: selectUserRpc,
          priority: 0,
          locale: NS,
        }, props => h(UserParamsBar, {
          sessionId: props.sessionId,
          rpcId: props.matched && props.matched.rpcId ? props.matched.rpcId : null,
          t,
        })))
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: SETTINGS_SECTION_ID,
          order: 20,
          label: () => t('settings.nav'),
          locale: NS,
        }, () => h(CatalogCard, { ctx, t })))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: SETTINGS_SECTION_ID,
          label: () => t('settings.nav'),
        }, ({ size }) => h(nativeIcon('IconSlidersTwoOutlineRegular'), { size: typeof size === 'number' ? size : 16 })))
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
