// @ts-ignore
import darkmodeScript from "./scripts/darkmode.inline"
import styles from "./styles/darkmode.scss"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { i18n } from "../i18n"
import { classNames } from "../util/lang"
import { currentLang, pageLocale } from "../util/i18nRouting"

const Darkmode: QuartzComponent = ({ displayClass, cfg, fileData }: QuartzComponentProps) => {
  const locale = pageLocale(fileData.slug ? currentLang(fileData.slug) : undefined, cfg.locale)
  const darkLabel = i18n(locale).components.themeToggle.darkMode
  const lightLabel = i18n(locale).components.themeToggle.lightMode
  return (
    <button
      type="button"
      class={classNames(displayClass, "darkmode")}
      aria-label={`${lightLabel} / ${darkLabel}`}
      title={`${lightLabel} / ${darkLabel}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="dayIcon"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.9"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-label={darkLabel}
      >
        <title>{darkLabel}</title>
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="nightIcon"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.9"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-label={lightLabel}
      >
        <title>{lightLabel}</title>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    </button>
  )
}

Darkmode.beforeDOMLoaded = darkmodeScript
Darkmode.css = styles

export default (() => Darkmode) satisfies QuartzComponentConstructor
