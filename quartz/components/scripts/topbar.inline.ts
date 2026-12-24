// 1) Sync --topbar-height with the rendered header height so body offset and
//    sticky sidebars never collide with the fixed TopBar across breakpoints.
// 2) Drive the subtle 2px reading progress bar on scrollable pages (articles).
function setupTopBar() {
  const topbar = document.querySelector(".topbar") as HTMLElement | null
  if (!topbar) return

  const syncHeight = () => {
    document.documentElement.style.setProperty("--topbar-height", `${topbar.offsetHeight}px`)
  }
  syncHeight()

  const observer = new ResizeObserver(syncHeight)
  observer.observe(topbar)
  window.addCleanup(() => observer.disconnect())

  const progressBar = topbar.querySelector(".reading-progress-bar") as HTMLElement | null
  if (!progressBar) return

  const slug = document.body.dataset.slug ?? ""
  const isHome = slug === "index" || slug === "ko/index" || slug === "en/index"

  let rafId = 0
  const updateProgress = () => {
    rafId = 0
    if (isHome) {
      progressBar.style.width = "0%"
      return
    }
    const scrollable = document.documentElement.scrollHeight - window.innerHeight
    if (scrollable <= 120) {
      progressBar.style.width = "0%"
      return
    }
    const ratio = Math.max(0, Math.min(1, window.scrollY / scrollable))
    progressBar.style.width = `${(ratio * 100).toFixed(2)}%`
  }

  const onScroll = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(updateProgress)
    }
  }

  updateProgress()
  window.addEventListener("scroll", onScroll, { passive: true })
  window.addEventListener("resize", onScroll, { passive: true })
  window.addCleanup(() => {
    window.removeEventListener("scroll", onScroll)
    window.removeEventListener("resize", onScroll)
    if (rafId) window.cancelAnimationFrame(rafId)
  })
}

document.addEventListener("nav", setupTopBar)
