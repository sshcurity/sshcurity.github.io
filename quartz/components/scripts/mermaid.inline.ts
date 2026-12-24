import { registerEscapeHandler, removeAllChildren } from "./util"

interface Position {
  x: number
  y: number
}

const SVG_DIAGRAM_ICON =
  '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="14" width="7" height="7" rx="1.5"/><path d="M6.5 10v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2"/><path d="M12 13v1"/></svg>'

const SVG_EXPAND_ICON =
  '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>'

const SVG_CLOSE_ICON =
  '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'

function detectDiagramKind(source: string): string {
  const firstLine =
    source
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith("%%")) ?? ""
  if (/^(flowchart|graph)\b/i.test(firstLine)) return "FLOWCHART"
  if (/^sequenceDiagram\b/i.test(firstLine)) return "SEQUENCE"
  if (/^stateDiagram/i.test(firstLine)) return "STATE"
  if (/^classDiagram\b/i.test(firstLine)) return "CLASS"
  if (/^erDiagram\b/i.test(firstLine)) return "ER DIAGRAM"
  if (/^gantt\b/i.test(firstLine)) return "TIMELINE"
  return "DIAGRAM"
}

class DiagramPanZoom {
  private isDragging = false
  private startPan: Position = { x: 0, y: 0 }
  private currentPan: Position = { x: 0, y: 0 }
  private scale = 1
  private readonly MIN_SCALE = 0.4
  private readonly MAX_SCALE = 3.5
  private zoomLabel: HTMLSpanElement | null = null

  cleanups: (() => void)[] = []

  constructor(
    private container: HTMLElement,
    private content: HTMLElement,
    private onClose: () => void,
  ) {
    this.setupEventListeners()
    this.setupNavigationControls()
    this.fitToContainer()
  }

  private setupEventListeners() {
    const mouseDownHandler = this.onMouseDown.bind(this)
    const mouseMoveHandler = this.onMouseMove.bind(this)
    const mouseUpHandler = this.onMouseUp.bind(this)
    const wheelHandler = this.onWheel.bind(this)

    const touchStartHandler = this.onTouchStart.bind(this)
    const touchMoveHandler = this.onTouchMove.bind(this)
    const touchEndHandler = this.onTouchEnd.bind(this)

    const resizeHandler = this.fitToContainer.bind(this)

    this.container.addEventListener("mousedown", mouseDownHandler)
    this.container.addEventListener("wheel", wheelHandler, { passive: false })
    document.addEventListener("mousemove", mouseMoveHandler)
    document.addEventListener("mouseup", mouseUpHandler)

    this.container.addEventListener("touchstart", touchStartHandler, { passive: false })
    document.addEventListener("touchmove", touchMoveHandler, { passive: false })
    document.addEventListener("touchend", touchEndHandler)

    window.addEventListener("resize", resizeHandler)

    this.cleanups.push(
      () => this.container.removeEventListener("mousedown", mouseDownHandler),
      () => this.container.removeEventListener("wheel", wheelHandler),
      () => document.removeEventListener("mousemove", mouseMoveHandler),
      () => document.removeEventListener("mouseup", mouseUpHandler),
      () => this.container.removeEventListener("touchstart", touchStartHandler),
      () => document.removeEventListener("touchmove", touchMoveHandler),
      () => document.removeEventListener("touchend", touchEndHandler),
      () => window.removeEventListener("resize", resizeHandler),
    )
  }

  cleanup() {
    for (const cleanup of this.cleanups) {
      cleanup()
    }
    this.container.querySelectorAll(".mermaid-controls, .mermaid-modal-close").forEach((el) => el.remove())
  }

  private setupNavigationControls() {
    this.container.querySelectorAll(".mermaid-controls, .mermaid-modal-close").forEach((el) => el.remove())

    const closeBtn = document.createElement("button")
    closeBtn.type = "button"
    closeBtn.className = "mermaid-modal-close"
    closeBtn.ariaLabel = "Close diagram modal"
    closeBtn.innerHTML = SVG_CLOSE_ICON
    const onCloseClick = (e: MouseEvent) => {
      e.stopPropagation()
      this.onClose()
    }
    closeBtn.addEventListener("click", onCloseClick)
    this.cleanups.push(() => closeBtn.removeEventListener("click", onCloseClick))
    this.container.appendChild(closeBtn)

    const controls = document.createElement("div")
    controls.className = "mermaid-controls"

    const zoomOut = this.createButton("−", () => this.zoom(-0.15))
    const pctLabel = document.createElement("span")
    pctLabel.className = "mermaid-zoom-pct"
    pctLabel.textContent = "100%"
    this.zoomLabel = pctLabel
    const zoomIn = this.createButton("+", () => this.zoom(0.15))
    const fitBtn = this.createButton("Fit", () => this.fitToContainer())

    controls.append(zoomOut, pctLabel, zoomIn, fitBtn)
    this.container.appendChild(controls)
  }

  private createButton(text: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement("button")
    button.type = "button"
    button.textContent = text
    button.className = "mermaid-control-button"
    const handler = (e: MouseEvent) => {
      e.stopPropagation()
      onClick()
    }
    button.addEventListener("click", handler)
    this.cleanups.push(() => button.removeEventListener("click", handler))
    return button
  }

  private onWheel(e: WheelEvent) {
    e.preventDefault()
    const delta = e.deltaY < 0 ? 0.12 : -0.12
    this.zoom(delta)
  }

  private onMouseDown(e: MouseEvent) {
    if (e.button !== 0) return
    if ((e.target as HTMLElement).closest(".mermaid-controls, .mermaid-modal-close")) return
    this.isDragging = true
    this.startPan = { x: e.clientX - this.currentPan.x, y: e.clientY - this.currentPan.y }
    this.container.style.cursor = "grabbing"
  }

  private onMouseMove(e: MouseEvent) {
    if (!this.isDragging) return
    e.preventDefault()

    this.currentPan = {
      x: e.clientX - this.startPan.x,
      y: e.clientY - this.startPan.y,
    }

    this.updateTransform()
  }

  private onMouseUp() {
    this.isDragging = false
    this.container.style.cursor = "grab"
  }

  private onTouchStart(e: TouchEvent) {
    if (e.touches.length !== 1) return
    if ((e.target as HTMLElement).closest(".mermaid-controls, .mermaid-modal-close")) return
    this.isDragging = true
    const touch = e.touches[0]
    this.startPan = { x: touch.clientX - this.currentPan.x, y: touch.clientY - this.currentPan.y }
  }

  private onTouchMove(e: TouchEvent) {
    if (!this.isDragging || e.touches.length !== 1) return
    e.preventDefault()

    const touch = e.touches[0]
    this.currentPan = {
      x: touch.clientX - this.startPan.x,
      y: touch.clientY - this.startPan.y,
    }

    this.updateTransform()
  }

  private onTouchEnd() {
    this.isDragging = false
  }

  private zoom(delta: number) {
    const newScale = Math.min(Math.max(this.scale + delta, this.MIN_SCALE), this.MAX_SCALE)

    const rect = this.content.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2

    const scaleDiff = newScale - this.scale
    this.currentPan.x -= centerX * scaleDiff
    this.currentPan.y -= centerY * scaleDiff

    this.scale = newScale
    this.updateTransform()
  }

  private updateTransform() {
    this.content.style.transform = `translate(${this.currentPan.x}px, ${this.currentPan.y}px) scale(${this.scale})`
    if (this.zoomLabel) {
      this.zoomLabel.textContent = `${Math.round(this.scale * 100)}%`
    }
  }

  private fitToContainer() {
    const svg = this.content.querySelector("svg")
    if (!svg) return
    this.scale = 1
    this.content.style.transform = "translate(0px, 0px) scale(1)"

    const rect = svg.getBoundingClientRect()
    const padX = 72
    const padY = 96
    const availW = Math.max(200, this.container.clientWidth - padX)
    const availH = Math.max(200, this.container.clientHeight - padY)

    const naturalW = rect.width || 600
    const naturalH = rect.height || 300
    const fitScale = Math.min(availW / naturalW, availH / naturalH, 1.35)
    this.scale = Math.max(this.MIN_SCALE, Math.min(this.MAX_SCALE, fitScale))

    this.currentPan = {
      x: (this.container.clientWidth - naturalW * this.scale) / 2,
      y: (this.container.clientHeight - naturalH * this.scale) / 2,
    }
    this.updateTransform()
  }
}

const cssVars = [
  "--secondary",
  "--tertiary",
  "--gray",
  "--light",
  "--lightgray",
  "--highlight",
  "--dark",
  "--darkgray",
  "--codeBg",
  "--bodyFont",
] as const

function mix(a: string, b: string, t: number): string {
  const expand = (h: string) => {
    const s = h.trim()
    return s.length === 4 ? "#" + [...s.slice(1)].map((c) => c + c).join("") : s
  }
  const [ea, eb] = [expand(a), expand(b)]
  const hexColor = /^#[0-9a-fA-F]{6,8}$/
  if (!hexColor.test(ea) || !hexColor.test(eb)) return a
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [p(ea), p(eb)]
  return (
    "#" +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  )
}

// Semantic tint by marker emoji in the label: 🚨 risk, 🛡️/✅ safe, ⚠️ caution.
const SEMANTIC: [RegExp, string, string][] = [
  [/🚨/, "#dc2626", "#f87171"],
  [/🛡️|✅/, "#15803d", "#4ade80"],
  [/⚠️/, "#d97706", "#fbbf24"],
]

function tintSemantic(svg: SVGElement, cardBase: string, darkMode: boolean) {
  const paint = (shapes: NodeListOf<SVGElement>, hue: string, fillT: number, strokeT: number) => {
    for (const s of shapes) {
      s.style.setProperty("fill", mix(cardBase, hue, fillT), "important")
      s.style.setProperty("stroke", mix(cardBase, hue, strokeT), "important")
    }
  }
  for (const el of svg.querySelectorAll<SVGElement>(".node, .cluster")) {
    const label = el.querySelector(".nodeLabel, .cluster-label, .label")?.textContent ?? ""
    const hit = SEMANTIC.find(([re]) => re.test(label))
    if (!hit) continue
    const hue = darkMode ? hit[2] : hit[1]
    const isCluster = el.classList.contains("cluster")
    paint(
      el.querySelectorAll(isCluster ? ":scope > rect" : "rect, polygon, circle, path.basic"),
      hue,
      isCluster ? (darkMode ? 0.08 : 0.05) : darkMode ? 0.18 : 0.09,
      isCluster ? 0.55 : 0.78,
    )
  }
}

function showMermaidLoadError(nodes: NodeListOf<HTMLElement>) {
  for (const node of nodes) {
    const pre = node.parentElement as HTMLPreElement
    if (!pre || pre.previousElementSibling?.classList.contains("mermaid-load-error")) continue
    const notice = document.createElement("div")
    notice.className = "mermaid-load-error"
    notice.textContent =
      "다이어그램을 불러오지 못했습니다 (렌더링 스크립트 로드 실패). 아래는 원본 다이어그램 코드입니다."
    pre.before(notice)
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`mermaid: import timed out after ${ms}ms`)), ms)
    promise.then(
      (v) => {
        clearTimeout(timer)
        resolve(v)
      },
      (e) => {
        clearTimeout(timer)
        reject(e)
      },
    )
  })
}

let mermaidImport = undefined
document.addEventListener("nav", async () => {
  const center = document.querySelector(".center") as HTMLElement
  if (!center) return
  const nodes = center.querySelectorAll("code.mermaid") as NodeListOf<HTMLElement>
  if (nodes.length === 0) return

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mermaid: any
  try {
    const mermaidModuleUrl = new URL("/static/vendor/mermaid/mermaid.esm.min.mjs", location.origin)
      .href
    mermaidImport ||= await withTimeout(
      import(/* @vite-ignore */ /* webpackIgnore: true */ mermaidModuleUrl),
      9000,
    )
    mermaid = mermaidImport.default
  } catch (err) {
    console.error("mermaid: failed to load", err)
    showMermaidLoadError(nodes)
    return
  }

  const textMapping: WeakMap<HTMLElement, string> = new WeakMap()
  for (const node of nodes) {
    textMapping.set(node, node.textContent ?? "")
  }

  let rendering = false
  let pendingRerender = false

  async function renderMermaid() {
    if (rendering) {
      pendingRerender = true
      return
    }
    rendering = true
    try {
      do {
        pendingRerender = false
        for (const node of nodes) {
          node.removeAttribute("data-processed")
          const oldText = textMapping.get(node)
          if (oldText) {
            node.innerHTML = oldText
          }
        }

        const computedStyleMap = cssVars.reduce(
          (acc, key) => {
            acc[key] = window.getComputedStyle(document.documentElement).getPropertyValue(key)
            return acc
          },
          {} as Record<(typeof cssVars)[number], string>,
        )

        const darkMode = document.documentElement.getAttribute("saved-theme") === "dark"
        const c = computedStyleMap
        const bg = c["--light"].trim()
        const accent = c["--secondary"].trim()
        const text = c["--dark"].trim()
        const darkgray = c["--darkgray"].trim()

        // Distinct elevated card fills & crisp connector strokes for both Theme C and Theme B
        const nodeFill = darkMode ? "#151f2e" : "#ffffff"
        const nodeBorder = darkMode ? accent : mix(bg, accent, 0.78)
        const lineColor = darkMode ? "#8ea3bc" : "#475569"
        const clusterBkg = darkMode ? "#101824" : "#eef3fa"
        const clusterBorder = darkMode ? "#304766" : "#b8cae0"
        const edgeLabelBg = darkMode ? "#151f2e" : "#ffffff"
        const noteBg = darkMode ? "#261f12" : "#fffbeb"
        const noteBorder = darkMode ? "#d99b38" : "#d97706"

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "loose",
          theme: "base",
          themeVariables: {
            darkMode,
            background: bg,
            fontFamily: `${c["--bodyFont"]}, "D2Coding", system-ui, sans-serif`,
            fontSize: "14.5px",
            primaryColor: nodeFill,
            primaryTextColor: text,
            primaryBorderColor: nodeBorder,
            secondaryColor: darkMode ? "#182436" : "#f1f5f9",
            tertiaryColor: clusterBkg,
            lineColor,
            textColor: text,
            clusterBkg,
            clusterBorder,
            titleColor: text,
            edgeLabelBackground: edgeLabelBg,
            nodeTextColor: text,
            actorBkg: nodeFill,
            actorBorder: nodeBorder,
            actorTextColor: text,
            actorLineColor: darkMode ? "#4a607a" : "#94a3b8",
            signalColor: lineColor,
            signalTextColor: text,
            labelBoxBkgColor: nodeFill,
            labelBoxBorderColor: nodeBorder,
            labelTextColor: text,
            loopTextColor: darkgray,
            noteBkgColor: noteBg,
            noteBorderColor: noteBorder,
            noteTextColor: text,
            activationBkgColor: mix(nodeFill, accent, darkMode ? 0.22 : 0.14),
            activationBorderColor: nodeBorder,
            sequenceNumberColor: bg,
          },
          flowchart: {
            padding: 16,
            nodeSpacing: 38,
            rankSpacing: 44,
            curve: "basis",
            htmlLabels: true,
            subGraphTitleMargin: { top: 24, bottom: 12 },
          },
          sequence: {
            boxMargin: 12,
            boxTextMargin: 8,
            noteMargin: 12,
            messageMargin: 42,
            mirrorActors: false,
            wrap: true,
          },
        })

        try {
          await mermaid.run({ nodes })
        } catch (err) {
          console.error("mermaid: failed to render diagram", err)
          showMermaidLoadError(nodes)
          return
        }
        const semanticBase = darkMode ? "#151f2e" : "#ffffff"
        for (const node of nodes) {
          const svg = node.querySelector("svg")
          if (!svg) continue
          tintSemantic(svg, semanticBase, darkMode)
          for (const lbl of svg.querySelectorAll<Element>(".edgeLabel")) {
            if ((lbl.textContent ?? "").trim().length > 0) {
              lbl.classList.add("has-edge-text")
            }
          }
        }
      } while (pendingRerender)
    } finally {
      rendering = false
    }
  }

  // Register before first render so a theme toggle mid-render queues cleanly
  document.addEventListener("themechange", renderMermaid)
  window.addCleanup(() => document.removeEventListener("themechange", renderMermaid))

  await renderMermaid()

  const isEn = document.documentElement.lang === "en"
  const expandLabel = isEn ? "Expand" : "확대"

  for (let i = 0; i < nodes.length; i++) {
    const codeBlock = nodes[i] as HTMLElement
    const pre = codeBlock.parentElement as HTMLPreElement
    if (!pre) continue

    const clipboardBtn = pre.querySelector(".clipboard-button") as HTMLButtonElement | null
    const expandBtn = pre.querySelector(".expand-button") as HTMLButtonElement | null
    const popupContainer = pre.querySelector("#mermaid-container") as HTMLElement | null

    // Build integrated toolbar frame matching .code-header
    if (!pre.querySelector(".mermaid-header")) {
      const header = document.createElement("div")
      header.className = "mermaid-header"

      const titleGroup = document.createElement("span")
      titleGroup.className = "mermaid-title-group"
      const kind = detectDiagramKind(textMapping.get(codeBlock) ?? "")
      titleGroup.innerHTML = `${SVG_DIAGRAM_ICON}<span class="mermaid-kind">${kind}</span>`

      const actions = document.createElement("div")
      actions.className = "mermaid-actions"

      if (expandBtn) {
        expandBtn.className = "mermaid-action-btn expand-button"
        expandBtn.style.right = ""
        expandBtn.innerHTML = `${SVG_EXPAND_ICON}<span>${expandLabel}</span>`
        actions.appendChild(expandBtn)
      }

      if (clipboardBtn) {
        clipboardBtn.classList.add("mermaid-action-btn", "code-copy-btn")
        actions.appendChild(clipboardBtn)
      }

      header.append(titleGroup, actions)
      pre.classList.add("has-mermaid-header")
      pre.prepend(header)
    }

    if (!popupContainer || !expandBtn) continue

    let panZoom: DiagramPanZoom | null = null
    function hideMermaid() {
      popupContainer!.classList.remove("active")
      panZoom?.cleanup()
      panZoom = null
    }

    function showMermaid() {
      const svg = codeBlock.querySelector("svg")
      const container = popupContainer!.querySelector("#mermaid-space") as HTMLElement
      const content = popupContainer!.querySelector(".mermaid-content") as HTMLElement
      if (!svg || !container || !content) return
      removeAllChildren(content)

      const mermaidContent = svg.cloneNode(true) as SVGElement
      content.appendChild(mermaidContent)

      popupContainer!.classList.add("active")
      container.style.cursor = "grab"

      panZoom = new DiagramPanZoom(container, content, hideMermaid)
    }

    const onCanvasClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("a")) return
      showMermaid()
    }

    const onBackdropClick = (e: MouseEvent) => {
      if (e.target === popupContainer) {
        hideMermaid()
      }
    }

    expandBtn.addEventListener("click", showMermaid)
    codeBlock.addEventListener("click", onCanvasClick)
    popupContainer.addEventListener("click", onBackdropClick)
    registerEscapeHandler(popupContainer, hideMermaid)

    window.addCleanup(() => {
      panZoom?.cleanup()
      expandBtn.removeEventListener("click", showMermaid)
      codeBlock.removeEventListener("click", onCanvasClick)
      popupContainer.removeEventListener("click", onBackdropClick)
    })
  }
})
