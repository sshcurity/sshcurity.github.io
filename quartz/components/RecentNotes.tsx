import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, SimpleSlug, resolveRelative } from "../util/path"
import { QuartzPluginData } from "../plugins/vfile"
import { byDateAndAlphabetical } from "./PageList"
import style from "./styles/recentNotes.scss"
import { Date, getDate } from "./Date"
import { GlobalConfiguration } from "../cfg"
import { i18n } from "../i18n"
import { classNames } from "../util/lang"
import { currentLang, pageLocale } from "../util/i18nRouting"
import readingTime from "reading-time"

interface Options {
  title?: string
  limit: number
  linkToMore: SimpleSlug | false
  showTags: boolean
  filter: (f: QuartzPluginData) => boolean
  sort: (f1: QuartzPluginData, f2: QuartzPluginData) => number
}

const defaultOptions = (cfg: GlobalConfiguration): Options => ({
  limit: 6,
  linkToMore: false,
  showTags: true,
  filter: () => true,
  sort: byDateAndAlphabetical(cfg),
})

const TRACK_LABELS: Record<string, { ko: string; en: string }> = {
  "모의해킹-기초": { ko: "모의해킹 기초", en: "Basics" },
  웹취약점: { ko: "웹 · API 보안", en: "Web & API" },
  시큐어코딩: { ko: "시큐어코딩", en: "Secure Coding" },
  모바일취약점: { ko: "모바일 보안", en: "Mobile" },
  클라우드인프라: { ko: "클라우드 · K8s", en: "Cloud & K8s" },
  OSCP: { ko: "AD · OSCP", en: "AD & OSCP" },
  LLM: { ko: "LLM · AI 보안", en: "LLM & AI" },
  도구: { ko: "보안 도구", en: "Tooling" },
}

function cleanExcerpt(raw?: string): string {
  if (!raw) return ""
  const cleaned = raw
    .replace(/\[!\w+\][^\n]*/g, "")
    .replace(/⏱️?\s*5초\s*핵심\s*요약[:\s-]*/g, "")
    .replace(/한\s*줄\s*비유[:\s-]*/g, "")
    .replace(/[⏱️💡🧭🌐🛡️📱☁️🏰🤖⚙️🚨✅⚠️🗺️]/g, "")
    .replace(/\s+/g, " ")
    .trim()
  return cleaned.length > 150 ? cleaned.slice(0, 148).trimEnd() + "…" : cleaned
}

export default ((userOpts?: Partial<Options>) => {
  const RecentNotes: QuartzComponent = ({
    allFiles,
    fileData,
    displayClass,
    cfg,
  }: QuartzComponentProps) => {
    const opts = { ...defaultOptions(cfg), ...userOpts }
    const pages = allFiles.filter(opts.filter).sort(opts.sort)
    const remaining = Math.max(0, pages.length - opts.limit)
    const lang = currentLang(fileData.slug ?? ("index" as FullSlug))
    const isEn = lang === "en"
    const dateLocale = pageLocale(lang, cfg.locale)

    return (
      <section class={classNames(displayClass, "recent-notes")}>
        <div class="recent-notes-head">
          <h3>{opts.title ?? i18n(cfg.locale).components.recentNotes.title}</h3>
          <span class="recent-notes-count">
            {isEn ? `Latest ${Math.min(opts.limit, pages.length)}` : `최신 ${Math.min(opts.limit, pages.length)}편`}
          </span>
        </div>
        <ul class="recent-ul">
          {pages.slice(0, opts.limit).map((page) => {
            const title = page.frontmatter?.title ?? i18n(cfg.locale).propertyDefaults.title
            const tags = (page.frontmatter?.tags ?? []).slice(0, 3)
            const parts = (page.slug ?? "").split("/")
            const trackKey = parts[0] === "ko" || parts[0] === "en" ? parts[1] : parts[0]
            const trackLabel = trackKey
              ? (TRACK_LABELS[trackKey]?.[isEn ? "en" : "ko"] ?? trackKey.replace(/-/g, " "))
              : undefined
            const mins = page.text ? Math.max(1, Math.ceil(readingTime(page.text).minutes)) : undefined
            const excerpt = cleanExcerpt(
              (page.frontmatter?.description as string | undefined) ?? page.description,
            )

            return (
              <li class="recent-li">
                <a href={resolveRelative(fileData.slug!, page.slug!)} class="recent-card internal">
                  <div class="recent-card-meta">
                    {trackLabel && <span class="recent-track-badge">{trackLabel}</span>}
                    <span class="recent-meta-right">
                      {page.dates && <Date date={getDate(cfg, page)!} locale={dateLocale} />}
                      {mins && (
                        <>
                          <span class="meta-dot" aria-hidden="true">
                            ·
                          </span>
                          <span>{isEn ? `${mins} min read` : `${mins}분 읽기`}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <h4 class="recent-card-title">
                    <span>{title}</span>
                    <span class="recent-card-arrow" aria-hidden="true">
                      →
                    </span>
                  </h4>
                  {excerpt && <p class="recent-card-excerpt">{excerpt}</p>}
                  {opts.showTags && tags.length > 0 && (
                    <div class="recent-card-tags">
                      {tags.map((tag) => (
                        <span class="recent-tag-pill">#{tag}</span>
                      ))}
                    </div>
                  )}
                </a>
              </li>
            )
          })}
        </ul>
        {opts.linkToMore && remaining > 0 && (
          <p class="recent-more">
            <a href={resolveRelative(fileData.slug!, opts.linkToMore)}>
              {i18n(cfg.locale).components.recentNotes.seeRemainingMore({ remaining })}
            </a>
          </p>
        )}
      </section>
    )
  }

  RecentNotes.css = style
  return RecentNotes
}) satisfies QuartzComponentConstructor
