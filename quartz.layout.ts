import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"
import { learningOrderSort } from "./quartz/learningOrder"

const explorerSortFn = learningOrderSort

const isHomePage = (slug: string) => slug === "index" || slug === "ko/index" || slug === "en/index"

// Only real Korean articles: drop index/listing pages, privacy policy, and about page.
const isRealKoArticle = (page: { slug?: string }) => {
  const slug = page.slug ?? ""
  return (
    slug.startsWith("ko/") &&
    !slug.endsWith("/index") &&
    slug !== "ko/privacy-policy" &&
    slug !== "ko/about"
  )
}

const homeLandingBeforeBody = [
  Component.ConditionalRender({
    component: Component.HomeHero(),
    condition: (page) => page.fileData.slug === "ko/index" || page.fileData.slug === "en/index",
  }),
  Component.ConditionalRender({
    component: Component.HomeHeading(),
    condition: (page) => page.fileData.slug === "index",
  }),
  Component.ConditionalRender({
    component: Component.RecentNotes({
      title: "최신 아티클",
      limit: 6,
      showTags: true,
      filter: isRealKoArticle,
    }),
    condition: (page) => page.fileData.slug === "ko/index",
  }),
  Component.ConditionalRender({
    component: Component.RecentNotes({
      title: "Recent Posts (KO)",
      limit: 6,
      showTags: true,
      filter: isRealKoArticle,
    }),
    condition: (page) => page.fileData.slug === "en/index",
  }),
]

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  afterBody: [
    Component.ConditionalRender({
      component: Component.SidebarTags({ limit: 14 }),
      condition: (page) => page.fileData.slug === "ko/index" || page.fileData.slug === "en/index",
    }),
    Component.PageNavigation(),
  ],
  footer: Component.Footer({ links: {} }),
}

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    ...homeLandingBeforeBody,
    Component.ConditionalRender({
      component: Component.Breadcrumbs(),
      condition: (page) => !isHomePage(page.fileData.slug ?? ""),
    }),
    Component.ConditionalRender({
      component: Component.ArticleTitle(),
      condition: (page) => !isHomePage(page.fileData.slug ?? ""),
    }),
    Component.ConditionalRender({
      component: Component.ContentMeta(),
      condition: (page) => !isHomePage(page.fileData.slug ?? ""),
    }),
    Component.TagList(),
    Component.MobileOnly(Component.TableOfContents({ layout: "legacy", defaultOpen: false })),
  ],
  left: [
    Component.MobileOnly(Component.Spacer()),
    Component.Explorer({ sortFn: explorerSortFn }),
  ],
  right: [
    Component.DesktopOnly(Component.TableOfContents()),
    Component.Graph(),
    Component.Backlinks(),
  ],
}

// components for pages that display lists of pages (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [
    ...homeLandingBeforeBody,
    Component.ConditionalRender({
      component: Component.Breadcrumbs(),
      condition: (page) => !isHomePage(page.fileData.slug ?? ""),
    }),
    Component.ConditionalRender({
      component: Component.ArticleTitle(),
      condition: (page) => !isHomePage(page.fileData.slug ?? ""),
    }),
    Component.ConditionalRender({
      component: Component.ContentMeta(),
      condition: (page) => !isHomePage(page.fileData.slug ?? ""),
    }),
  ],
  left: [
    Component.MobileOnly(Component.Spacer()),
    Component.Explorer({ sortFn: explorerSortFn }),
  ],
  right: [],
}
