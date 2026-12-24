import { registerEscapeHandler, removeAllChildren } from "./util"

interface Position {
  x: number
  y: number
}

const SVG_NS = "http://www.w3.org/2000/svg"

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
  if (/^(flowchart|graph)\b/i.test(firstLine)) return "DIAGRAM · FLOWCHART"
  if (/^sequenceDiagram\b/i.test(firstLine)) return "DIAGRAM · SEQUENCE"
  if (/^stateDiagram/i.test(firstLine)) return "DIAGRAM · STATE"
  if (/^classDiagram\b/i.test(firstLine)) return "DIAGRAM · CLASS"
  if (/^erDiagram\b/i.test(firstLine)) return "DIAGRAM · ER"
  if (/^gantt\b/i.test(firstLine)) return "DIAGRAM · TIMELINE"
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
    this.container
      .querySelectorAll(".mermaid-controls, .mermaid-modal-close")
      .forEach((el) => el.remove())
  }

  private setupNavigationControls() {
    this.container
      .querySelectorAll(".mermaid-controls, .mermaid-modal-close")
      .forEach((el) => el.remove())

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

// Style 3 Editorial Security Research palette (Wiz / Cloudflare aesthetic)
interface EditorialPalette {
  canvas: string
  cardFill: string
  cardBorder: string
  text: string
  mutedText: string
  line: string
  clusterBkg: string
  clusterBorder: string
  edgeLabelBg: string
  accentDefault: string
  accentWarn: string
  accentCrit: string
  accentSafe: string
  critFill: string
  critBorder: string
  warnFill: string
  warnBorder: string
  safeFill: string
  safeBorder: string
  noteBg: string
  noteBorder: string
}

function getEditorialPalette(darkMode: boolean): EditorialPalette {
  if (darkMode) {
    return {
      canvas: "#0b1120",
      cardFill: "#111827",
      cardBorder: "#1f2937",
      text: "#f8fafc",
      mutedText: "#94a3b8",
      line: "#64748b",
      clusterBkg: "#0f172a",
      clusterBorder: "#334155",
      edgeLabelBg: "#1e293b",
      accentDefault: "#38bdf8",
      accentWarn: "#f59e0b",
      accentCrit: "#ef4444",
      accentSafe: "#10b981",
      critFill: "#1c1015",
      critBorder: "#451a22",
      warnFill: "#1c170f",
      warnBorder: "#422f14",
      safeFill: "#0d1f18",
      safeBorder: "#164332",
      noteBg: "#1c170f",
      noteBorder: "#f59e0b",
    }
  }
  return {
    canvas: "#f8fafc",
    cardFill: "#ffffff",
    cardBorder: "#cbd5e1",
    text: "#0f172a",
    mutedText: "#475569",
    line: "#475569",
    clusterBkg: "#f1f5f9",
    clusterBorder: "#cbd5e1",
    edgeLabelBg: "#ffffff",
    accentDefault: "#0284c7",
    accentWarn: "#d97706",
    accentCrit: "#dc2626",
    accentSafe: "#059669",
    critFill: "#fef2f2",
    critBorder: "#fca5a5",
    warnFill: "#fffbeb",
    warnBorder: "#fcd34d",
    safeFill: "#ecfdf5",
    safeBorder: "#6ee7b7",
    noteBg: "#fffbeb",
    noteBorder: "#d97706",
  }
}

type NodeTone = "default" | "warn" | "crit" | "safe"

function classifyNodeTone(label: string): NodeTone {
  if (/🚨/.test(label)) return "crit"
  if (/🛡️|✅/.test(label)) return "safe"
  if (/⚠️/.test(label)) return "warn"
  return "default"
}

// Create a pure-path top accent bar matching rx=8 card corners (no clipPath IDs, clone-safe)
function makeTopAccentPath(x: number, y: number, w: number, color: string): SVGPathElement {
  const r = Math.min(8, w / 4)
  const barH = 3.5
  const dy = Math.min(barH, r)
  const dx = r - Math.sqrt(Math.max(0, r * r - (r - dy) * (r - dy)))
  const path = document.createElementNS(SVG_NS, "path")
  path.setAttribute(
    "d",
    `M ${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)} A ${r} ${r} 0 0 1 ${(x + r).toFixed(2)} ${y.toFixed(2)} L ${(x + w - r).toFixed(2)} ${y.toFixed(2)} A ${r} ${r} 0 0 1 ${(x + w - dx).toFixed(2)} ${(y + dy).toFixed(2)} Z`,
  )
  path.style.setProperty("fill", color, "important")
  path.style.setProperty("stroke", "none", "important")
  path.setAttribute("class", "ed-top-accent")
  return path
}

// Enhance rendered Mermaid SVG with Style 3 editorial card accents & clean edge pills
function enhanceEditorialSvg(svg: SVGElement, palette: EditorialPalette) {
  // 1) Flowchart / state / class rectangular nodes: top 3px accent bar + semantic tones
  for (const node of svg.querySelectorAll<SVGGElement>(".node")) {
    const label = node.querySelector(".nodeLabel, .label")?.textContent ?? ""
    const tone = classifyNodeTone(label)
    const accent =
      tone === "crit"
        ? palette.accentCrit
        : tone === "warn"
          ? palette.accentWarn
          : tone === "safe"
            ? palette.accentSafe
            : palette.accentDefault

    const cardFill =
      tone === "crit"
        ? palette.critFill
        : tone === "warn"
          ? palette.warnFill
          : tone === "safe"
            ? palette.safeFill
            : palette.cardFill

    const cardBorder =
      tone === "crit"
        ? palette.critBorder
        : tone === "warn"
          ? palette.warnBorder
          : tone === "safe"
            ? palette.safeBorder
            : palette.cardBorder

    const rect = node.querySelector<SVGRectElement>(":scope > rect")
    if (rect) {
      rect.style.setProperty("fill", cardFill, "important")
      rect.style.setProperty("stroke", cardBorder, "important")
      rect.setAttribute("rx", "8")
      rect.setAttribute("ry", "8")

      const x = parseFloat(rect.getAttribute("x") ?? "NaN")
      const y = parseFloat(rect.getAttribute("y") ?? "NaN")
      const w = parseFloat(rect.getAttribute("width") ?? "NaN")
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(w) && w >= 24) {
        rect.insertAdjacentElement("afterend", makeTopAccentPath(x, y, w, accent))
      }
    } else {
      // Diamonds, stadiums, cylinders, circles
      for (const shape of node.querySelectorAll<SVGElement>("polygon, circle, path.basic")) {
        shape.style.setProperty("fill", cardFill, "important")
        shape.style.setProperty("stroke", accent, "important")
      }
    }
  }

  // 2) Subgraph / cluster zones: subtle editorial dashed containers
  for (const cluster of svg.querySelectorAll<SVGGElement>(".cluster")) {
    const label = cluster.querySelector(".cluster-label, .nodeLabel, .label")?.textContent ?? ""
    const tone = classifyNodeTone(label)
    const rect = cluster.querySelector<SVGRectElement>(":scope > rect")
    if (!rect) continue
    rect.setAttribute("rx", "10")
    rect.setAttribute("ry", "10")
    if (tone === "crit") {
      rect.style.setProperty("fill", palette.critFill, "important")
      rect.style.setProperty("stroke", palette.critBorder, "important")
    } else if (tone === "warn") {
      rect.style.setProperty("fill", palette.warnFill, "important")
      rect.style.setProperty("stroke", palette.warnBorder, "important")
    } else if (tone === "safe") {
      rect.style.setProperty("fill", palette.safeFill, "important")
      rect.style.setProperty("stroke", palette.safeBorder, "important")
    } else {
      rect.style.setProperty("fill", palette.clusterBkg, "important")
      rect.style.setProperty("stroke", palette.clusterBorder, "important")
    }
  }

  // 3) Sequence diagram actor cards: crisp top accent bar
  for (const actorRect of svg.querySelectorAll<SVGRectElement>("rect.actor")) {
    actorRect.style.setProperty("fill", palette.cardFill, "important")
    actorRect.style.setProperty("stroke", palette.cardBorder, "important")
    actorRect.setAttribute("rx", "8")
    actorRect.setAttribute("ry", "8")
    const x = parseFloat(actorRect.getAttribute("x") ?? "NaN")
    const y = parseFloat(actorRect.getAttribute("y") ?? "NaN")
    const w = parseFloat(actorRect.getAttribute("width") ?? "NaN")
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(w) && w >= 24) {
      actorRect.insertAdjacentElement("afterend", makeTopAccentPath(x, y, w, palette.accentDefault))
    }
  }

  // 4) Mark only non-empty edge labels and fit foreignObject + centering to actual rendered pill size
  let resizedEdgeLabel = false
  for (const lbl of svg.querySelectorAll<SVGGElement>("g.edgeLabel")) {
    if ((lbl.textContent ?? "").trim().length === 0) continue
    lbl.classList.add("has-edge-text")

    const fo = lbl.querySelector<SVGForeignObjectElement>("foreignObject")
    const bkg = fo?.querySelector<HTMLElement>(".labelBkg")
    const labelG = lbl.querySelector<SVGGElement>("g.label")
    if (!fo || !bkg) continue

    // Temporarily give the foreignObject room so padding/border never force extra line wraps
    const origW = parseFloat(fo.getAttribute("width") ?? "0") || 120
    const maxPillW = Math.max(240, Math.ceil(origW) + 32)
    fo.setAttribute("width", String(maxPillW))
    fo.setAttribute("height", "240")
    bkg.style.setProperty("display", "inline-block", "important")
    bkg.style.setProperty("width", "max-content", "important")
    bkg.style.setProperty("max-width", `${maxPillW - 4}px`, "important")
    bkg.style.setProperty("white-space", "normal", "important")

    const fitW = Math.ceil(bkg.offsetWidth) + 2
    const fitH = Math.ceil(bkg.offsetHeight) + 2
    if (fitW > 4 && fitH > 4) {
      fo.setAttribute("width", String(fitW))
      fo.setAttribute("height", String(fitH))
      if (labelG) {
        labelG.setAttribute(
          "transform",
          `translate(${(-fitW / 2).toFixed(2)}, ${(-fitH / 2).toFixed(2)})`,
        )
      }
      resizedEdgeLabel = true
    }
  }

  // Pad SVG viewBox slightly when edge labels were expanded so far-edge pills never clip at SVG bounds
  if (resizedEdgeLabel) {
    const vb = svg.getAttribute("viewBox")
    if (vb) {
      const parts = vb.trim().split(/[\s,]+/).map(Number)
      if (parts.length === 4 && parts.every(Number.isFinite)) {
        const [vx, vy, vw, vh] = parts
        svg.setAttribute("viewBox", `${vx - 16} ${vy - 10} ${vw + 32} ${vh + 20}`)
      }
    }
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

const EDITORIAL_FONT_STACK =
  '"Pretendard Variable", "Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Segoe UI", "Malgun Gothic", sans-serif'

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

        const darkMode = document.documentElement.getAttribute("saved-theme") === "dark"
        const p = getEditorialPalette(darkMode)

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "loose",
          theme: "base",
          themeVariables: {
            darkMode,
            background: p.canvas,
            fontFamily: EDITORIAL_FONT_STACK,
            fontSize: "14px",
            primaryColor: p.cardFill,
            primaryTextColor: p.text,
            primaryBorderColor: p.cardBorder,
            secondaryColor: p.clusterBkg,
            tertiaryColor: p.clusterBkg,
            lineColor: p.line,
            textColor: p.text,
            clusterBkg: p.clusterBkg,
            clusterBorder: p.clusterBorder,
            titleColor: p.text,
            edgeLabelBackground: p.edgeLabelBg,
            nodeTextColor: p.text,
            actorBkg: p.cardFill,
            actorBorder: p.cardBorder,
            actorTextColor: p.text,
            actorLineColor: p.clusterBorder,
            signalColor: p.line,
            signalTextColor: p.text,
            labelBoxBkgColor: p.cardFill,
            labelBoxBorderColor: p.cardBorder,
            labelTextColor: p.text,
            loopTextColor: p.mutedText,
            noteBkgColor: p.noteBg,
            noteBorderColor: p.noteBorder,
            noteTextColor: p.text,
            activationBkgColor: darkMode ? "#17253d" : "#e0f2fe",
            activationBorderColor: p.accentDefault,
            sequenceNumberColor: p.canvas,
          },
          flowchart: {
            padding: 18,
            nodeSpacing: 40,
            rankSpacing: 46,
            curve: "basis",
            htmlLabels: true,
            subGraphTitleMargin: { top: 24, bottom: 14 },
          },
          sequence: {
            boxMargin: 14,
            boxTextMargin: 10,
            noteMargin: 14,
            messageMargin: 44,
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

        for (const node of nodes) {
          const svg = node.querySelector("svg")
          if (svg) enhanceEditorialSvg(svg, p)
        }
      } while (pendingRerender)
    } finally {
      rendering = false
    }
  }

  document.addEventListener("themechange", renderMermaid)
  window.addCleanup(() => document.removeEventListener("themechange", renderMermaid))

  // Wait briefly for web fonts (Pretendard) so Mermaid measures text boxes accurately
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))])
  }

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
