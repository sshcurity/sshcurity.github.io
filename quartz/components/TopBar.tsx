import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug } from "../util/path"
import LanguageSwitchConstructor from "./LanguageSwitch"
import DarkmodeConstructor from "./Darkmode"
import SearchConstructor from "./Search"
import ReaderModeConstructor from "./ReaderMode"
import { currentLang } from "../util/i18nRouting"
import { concatenateResources } from "../util/resources"
import styles from "./styles/topbar.scss"
// @ts-ignore
import topBarScript from "./scripts/topbar.inline"

const LanguageSwitch = LanguageSwitchConstructor()
const Darkmode = DarkmodeConstructor()
const Search = SearchConstructor()
const ReaderMode = ReaderModeConstructor()

// Fixed, full-width header bar rendered outside the sidebar grid (see renderPage.tsx).
// Shares the exact same brand emblem, navigation hierarchy, and light/dark control
// language as /security-issues/ and /CVE-PoC/ for a unified SshCurity experience.
const TopBar: QuartzComponent = (props: QuartzComponentProps) => {
  const { cfg, fileData } = props
  const slug = (fileData.slug ?? ("index" as FullSlug)) as FullSlug
  const lang = currentLang(slug)
  const navLangPrefix = lang === "en" ? "en" : "ko"
  const isAbout = slug === "ko/about" || slug === "en/about"
  const isBlog = !isAbout

  const blogLabel = lang === "en" ? "Blog" : "블로그"
  const securityIssuesLabel = lang === "en" ? "Security Issues · ATT&CK" : "보안 이슈 · ATT&CK 정리"
  const cvePocLabel = lang === "en" ? "CVE · PoC Tracker" : "CVE · PoC 트래커"
  const aboutLabel = lang === "en" ? "About" : "소개"
  const navAria = lang === "en" ? "Primary navigation" : "주요 내비게이션"

  return (
    <div class="topbar" role="banner">
      <div class="topbar-inner">
        <div class="topbar-brand-group">
          <a href={`/${navLangPrefix}/`} class="topbar-logo" aria-label={`${cfg.pageTitle} Home`}>
            <span class="topbar-mark" aria-hidden="true">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M12 2.5L4.5 5.6v5.8c0 4.9 3.2 9.2 7.5 10.6 4.3-1.4 7.5-5.7 7.5-10.6V5.6L12 2.5z" />
                <polyline points="8.75 10 11.25 12.2 8.75 14.4" />
                <line x1="12.75" y1="14.4" x2="15.5" y2="14.4" />
              </svg>
            </span>
            <span class="topbar-wordmark">{cfg.pageTitle}</span>
          </a>
          <span class="topbar-divider" aria-hidden="true" />
        </div>

        <nav class="topbar-nav" aria-label={navAria}>
          <a
            href={`/${navLangPrefix}/`}
            class={`topbar-nav-link${isBlog ? " active" : ""}`}
            aria-current={isBlog ? "page" : undefined}
          >
            {blogLabel}
          </a>
          <a href="/security-issues/" data-router-ignore class="topbar-nav-link">
            {securityIssuesLabel}
          </a>
          <a href="/CVE-PoC/" data-router-ignore class="topbar-nav-link">
            {cvePocLabel}
          </a>
          <a
            href={`/${navLangPrefix}/about`}
            class={`topbar-nav-link${isAbout ? " active" : ""}`}
            aria-current={isAbout ? "page" : undefined}
          >
            {aboutLabel}
          </a>
        </nav>

        <div class="topbar-actions">
          <Search {...props} />
          <span class="topbar-ctrl-sep" aria-hidden="true" />
          <ReaderMode {...props} />
          <LanguageSwitch {...props} />
          <Darkmode {...props} />
        </div>
      </div>
      <div class="reading-progress" aria-hidden="true">
        <div class="reading-progress-bar" />
      </div>
    </div>
  )
}

TopBar.css = [styles, LanguageSwitch.css, Darkmode.css, Search.css, ReaderMode.css].filter(
  Boolean,
) as string[]
TopBar.beforeDOMLoaded = concatenateResources(Darkmode.beforeDOMLoaded, ReaderMode.beforeDOMLoaded)
TopBar.afterDOMLoaded = concatenateResources(Search.afterDOMLoaded, topBarScript)

export default (() => TopBar) satisfies QuartzComponentConstructor
