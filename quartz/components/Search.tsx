import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import style from "./styles/search.scss"
// @ts-ignore
import script from "./scripts/search.inline"
import { classNames } from "../util/lang"
import { i18n } from "../i18n"
import { currentLang, pageLocale } from "../util/i18nRouting"

export interface SearchOptions {
  enablePreview: boolean
}

const defaultOptions: SearchOptions = {
  enablePreview: true,
}

export default ((userOpts?: Partial<SearchOptions>) => {
  const Search: QuartzComponent = ({ displayClass, cfg, fileData }: QuartzComponentProps) => {
    const opts = { ...defaultOptions, ...userOpts }
    const lang = fileData.slug ? currentLang(fileData.slug) : undefined
    const locale = i18n(pageLocale(lang, cfg.locale))
    const searchPlaceholder = locale.components.search.searchBarPlaceholder
    return (
      <div class={classNames(displayClass, "search")}>
        <button type="button" class="search-button" aria-label={locale.components.search.title}>
          <svg
            role="img"
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <title>Search</title>
            <g class="search-path">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </g>
          </svg>
          <p>{locale.components.search.title}</p>
          <kbd class="search-shortcut" aria-hidden="true">
            ⌘K
          </kbd>
        </button>
        <div class="search-container">
          <div class="search-space">
            <input
              autocomplete="off"
              class="search-bar"
              name="search"
              type="text"
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
            />
            <div class="search-layout" data-preview={opts.enablePreview}></div>
          </div>
        </div>
      </div>
    )
  }

  Search.afterDOMLoaded = script
  Search.css = style

  return Search
}) satisfies QuartzComponentConstructor
