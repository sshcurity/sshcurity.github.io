const svgCopy =
  '<svg aria-hidden="true" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>'
const svgCheck =
  '<svg aria-hidden="true" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="14"><polyline points="20 6 9 17 4 12"/></svg>'

const LANG_LABELS: Record<string, string> = {
  js: "JavaScript",
  javascript: "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  py: "Python",
  python: "Python",
  sh: "Shell",
  bash: "Bash",
  zsh: "Zsh",
  powershell: "PowerShell",
  ps1: "PowerShell",
  cmd: "CMD",
  http: "HTTP",
  html: "HTML",
  xml: "XML",
  css: "CSS",
  scss: "SCSS",
  json: "JSON",
  yaml: "YAML",
  yml: "YAML",
  toml: "TOML",
  sql: "SQL",
  java: "Java",
  kotlin: "Kotlin",
  go: "Go",
  rust: "Rust",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  cs: "C#",
  php: "PHP",
  rb: "Ruby",
  ruby: "Ruby",
  swift: "Swift",
  dockerfile: "Dockerfile",
  hcl: "Terraform",
  terraform: "Terraform",
  tf: "Terraform",
  graphql: "GraphQL",
  md: "Markdown",
  markdown: "Markdown",
  diff: "Diff",
  ini: "INI",
  nginx: "Nginx",
  plaintext: "Text",
  text: "Text",
  txt: "Text",
}

function detectLang(pre: HTMLPreElement, codeBlock: HTMLElement): string {
  const raw =
    codeBlock.dataset.language ??
    pre.dataset.language ??
    Array.from(codeBlock.classList)
      .find((c) => c.startsWith("language-"))
      ?.slice("language-".length) ??
    ""
  const key = raw.trim().toLowerCase()
  if (!key) return "Code"
  return LANG_LABELS[key] ?? key.toUpperCase()
}

document.addEventListener("nav", () => {
  const els = document.getElementsByTagName("pre")
  for (let i = 0; i < els.length; i++) {
    const pre = els[i]
    const codeBlock = pre.getElementsByTagName("code")[0]
    if (!codeBlock) continue
    if (pre.querySelector(".clipboard-button")) continue

    const isMermaid = codeBlock.classList.contains("mermaid")
    const source = (
      codeBlock.dataset.clipboard ? JSON.parse(codeBlock.dataset.clipboard) : codeBlock.innerText
    ).replace(/\n\n/g, "\n")

    const button = document.createElement("button")
    button.className = isMermaid ? "clipboard-button" : "clipboard-button code-copy-btn"
    button.type = "button"
    button.ariaLabel = "Copy source"

    const setCopyState = (copied: boolean) => {
      if (isMermaid) {
        button.innerHTML = copied ? svgCheck : svgCopy
      } else {
        button.innerHTML = `${copied ? svgCheck : svgCopy}<span>${copied ? "Copied" : "Copy"}</span>`
      }
      button.classList.toggle("copied", copied)
    }
    setCopyState(false)

    let resetTimer: number | undefined
    function onClick() {
      navigator.clipboard.writeText(source).then(
        () => {
          button.blur()
          setCopyState(true)
          if (resetTimer) window.clearTimeout(resetTimer)
          resetTimer = window.setTimeout(() => {
            setCopyState(false)
          }, 1800)
        },
        (error) => console.error(error),
      )
    }

    button.addEventListener("click", onClick)
    window.addCleanup(() => {
      button.removeEventListener("click", onClick)
      if (resetTimer) window.clearTimeout(resetTimer)
    })

    if (isMermaid) {
      pre.prepend(button)
    } else {
      const header = document.createElement("div")
      header.className = "code-header"
      const langSpan = document.createElement("span")
      langSpan.className = "code-lang"
      langSpan.textContent = detectLang(pre, codeBlock)
      header.append(langSpan, button)
      pre.classList.add("has-code-header")
      pre.prepend(header)
    }
  }
})
