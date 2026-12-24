import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { currentLang, resolveAlternateSlug } from "../util/i18nRouting"
import { FullSlug, joinSegments, pathToRoot } from "../util/path"

const LanguageSwitch: QuartzComponent = ({
  fileData,
  allFiles,
  displayClass,
}: QuartzComponentProps) => {
  const slug = (fileData.slug ?? ("index" as FullSlug)) as FullSlug
  const lang = currentLang(slug)
  const baseDir = pathToRoot(slug)

  // Always provide a valid destination: fall back to the target language's home
  // page when no direct translated counterpart exists yet.
  const koHref = lang
    ? (resolveAlternateSlug(slug, "ko", allFiles) ?? ("ko/" as FullSlug))
    : ("ko/" as FullSlug)
  const enHref = lang
    ? (resolveAlternateSlug(slug, "en", allFiles) ?? ("en/" as FullSlug))
    : ("en/" as FullSlug)

  return (
    <div class={classNames(displayClass, "lang-switch")} role="group" aria-label="Language">
      <a
        href={joinSegments(baseDir, koHref)}
        class={lang !== "en" ? "lang-current" : ""}
        aria-current={lang !== "en" ? "true" : undefined}
      >
        KO
      </a>
      <a
        href={joinSegments(baseDir, enHref)}
        class={lang === "en" ? "lang-current" : ""}
        aria-current={lang === "en" ? "true" : undefined}
      >
        EN
      </a>
    </div>
  )
}

LanguageSwitch.css = `
.lang-switch {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  gap: 2px;
  height: 34px;
  box-sizing: border-box;
  border-radius: 8px;
  background-color: var(--surfaceSubtle, var(--highlight));
  border: 1px solid var(--lightgray);
  font-size: 0.74rem;
  font-family: var(--codeFont);
  letter-spacing: 0.02em;
}
.lang-switch a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 0.5rem;
  border-radius: 6px;
  color: var(--gray);
  font-weight: 500;
  text-decoration: none;
  transition: color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
}
.lang-switch a:hover {
  color: var(--dark);
}
.lang-switch a.lang-current {
  color: var(--dark);
  font-weight: 700;
  background-color: var(--light);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}
:root[saved-theme="dark"] .lang-switch a.lang-current {
  background-color: var(--surface, #111722);
  color: var(--dark);
  box-shadow: 0 0 0 1px var(--borderStrong, #364964);
}
`

export default (() => LanguageSwitch) satisfies QuartzComponentConstructor
