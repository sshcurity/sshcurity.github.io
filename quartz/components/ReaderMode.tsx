// @ts-ignore
import readerModeScript from "./scripts/readermode.inline"
import styles from "./styles/readermode.scss"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { i18n } from "../i18n"
import { classNames } from "../util/lang"
import { currentLang, pageLocale } from "../util/i18nRouting"

const ReaderMode: QuartzComponent = ({ displayClass, cfg, fileData }: QuartzComponentProps) => {
  const locale = pageLocale(fileData.slug ? currentLang(fileData.slug) : undefined, cfg.locale)
  const label = i18n(locale).components.readerMode.title
  return (
    <button
      type="button"
      class={classNames(displayClass, "readermode")}
      aria-label={label}
      title={label}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="readerIcon"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.9"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-label={label}
      >
        <title>{label}</title>
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    </button>
  )
}

ReaderMode.beforeDOMLoaded = readerModeScript
ReaderMode.css = styles

export default (() => ReaderMode) satisfies QuartzComponentConstructor
