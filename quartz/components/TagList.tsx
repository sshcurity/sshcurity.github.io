import { FullSlug, resolveRelative } from "../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"

const TagList: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
  const tags = fileData.frontmatter?.tags
  if (tags && tags.length > 0) {
    return (
      <ul class={classNames(displayClass, "tags")}>
        {tags.map((tag) => {
          const linkDest = resolveRelative(fileData.slug!, `tags/${tag}` as FullSlug)
          return (
            <li>
              <a href={linkDest} class="internal tag-link">
                {tag}
              </a>
            </li>
          )
        })}
      </ul>
    )
  } else {
    return null
  }
}

TagList.css = `
.tags {
  list-style: none;
  display: flex;
  padding-left: 0;
  gap: 0.38rem;
  margin: 0.75rem 0 1.25rem 0;
  flex-wrap: wrap;
}

.section-li > .section > .tags {
  justify-content: flex-end;
}

.tags > li {
  display: inline-block;
  white-space: nowrap;
  margin: 0;
  max-width: 100%;
  overflow: hidden;
  overflow-wrap: normal;
}

a.internal.tag-link {
  display: inline-flex;
  align-items: center;
  border-radius: 6px;
  background-color: var(--surfaceSubtle, var(--highlight));
  border: 1px solid var(--lightgray);
  color: var(--darkgray);
  font-family: var(--codeFont);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.3;
  padding: 0.2rem 0.5rem;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
}

a.internal.tag-link:hover {
  color: var(--secondary);
  border-color: var(--secondary);
  background-color: var(--highlight);
}
`

export default (() => TagList) satisfies QuartzComponentConstructor
