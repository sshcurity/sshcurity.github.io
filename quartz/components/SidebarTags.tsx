import { FullSlug, resolveRelative } from "../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { currentLang } from "../util/i18nRouting"

interface Options {
  title?: string
  limit: number
}

const defaultOptions: Options = {
  limit: 12,
}

export default ((userOpts?: Partial<Options>) => {
  const opts = { ...defaultOptions, ...userOpts }

  const SidebarTags: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
    const counts = new Map<string, number>()
    for (const file of allFiles) {
      for (const tag of file.frontmatter?.tags ?? []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }

    const topTags = [...counts.entries()]
      .sort(([aTag, a], [bTag, b]) => b - a || aTag.localeCompare(bTag))
      .slice(0, opts.limit)

    if (topTags.length === 0) return null

    const lang = fileData.slug ? currentLang(fileData.slug) : undefined
    const defaultTitle = lang === "en" ? "Top Tags" : "주요 태그"

    return (
      <div class={classNames(displayClass, "sidebar-tags")}>
        <h3>{opts.title ?? defaultTitle}</h3>
        <ul class="sidebar-tags-list">
          {topTags.map(([tag, count]) => {
            const linkDest = resolveRelative(fileData.slug!, `tags/${tag}` as FullSlug)
            return (
              <li>
                <a href={linkDest} class="internal tag-link">
                  {tag} <span class="tag-count">{count}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    )
  }

  SidebarTags.css = `
  .sidebar-tags {
    margin: 1.5rem 0 1rem 0;
    padding: 1.15rem 1.25rem;
    border-radius: 12px;
    border: 1px solid var(--lightgray);
    background-color: var(--surface, var(--light));
  }
  .sidebar-tags h3 {
    margin: 0 0 0.7rem 0;
    font-family: var(--codeFont);
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--gray);
  }
  .sidebar-tags-list {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    padding-left: 0;
    margin: 0;
  }
  .sidebar-tags-list a.tag-link {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    border-radius: 6px;
    background-color: var(--light);
    border: 1px solid var(--lightgray);
    color: var(--darkgray) !important;
    font-family: var(--codeFont);
    padding: 0.22rem 0.55rem;
    font-size: 0.76rem;
    font-weight: 500;
    transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
  }
  .sidebar-tags-list a.tag-link:hover {
    color: var(--secondary) !important;
    border-color: var(--secondary);
    background-color: var(--highlight);
  }
  .sidebar-tags-list .tag-count {
    color: var(--gray);
    font-size: 0.7rem;
  }
  `

  return SidebarTags
}) satisfies QuartzComponentConstructor
