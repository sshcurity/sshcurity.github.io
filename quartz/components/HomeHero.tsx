import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative } from "../util/path"
import { currentLang } from "../util/i18nRouting"
import styles from "./styles/homeHero.scss"

interface TrackDef {
  num: string
  folderSlug: string
  koTitle: string
  enTitle: string
  koDesc: string
  enDesc: string
  iconPath: string
}

const TRACKS: TrackDef[] = [
  {
    num: "00",
    folderSlug: "모의해킹-기초",
    koTitle: "모의해킹 기초",
    enTitle: "Pentesting Basics",
    koDesc: "IT 기초 · PTES · WSTG · 피벗팅 · OS 권한상승",
    enDesc: "IT fundamentals · PTES · WSTG · pivoting · privesc",
    iconPath: "M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
  },
  {
    num: "01",
    folderSlug: "웹취약점",
    koTitle: "웹 애플리케이션 · API 보안",
    enTitle: "Web & API Security",
    koDesc: "Java 웹 구조 · SQLi · XSS · SSRF · 인증·인가 · BOLA",
    enDesc: "Java web architecture · SQLi · XSS · SSRF · auth · BOLA",
    iconPath: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",
  },
  {
    num: "02",
    folderSlug: "시큐어코딩",
    koTitle: "시큐어코딩",
    enTitle: "Secure Coding",
    koDesc: "암호 모드 설계 · 화이트박스 코드 리뷰 · Semgrep 룰",
    enDesc: "Cryptography design · white-box review · Semgrep rules",
    iconPath: "M16 18l6-6-6-6M8 6l-6 6 6 6",
  },
  {
    num: "03",
    folderSlug: "모바일취약점",
    koTitle: "모바일 보안",
    enTitle: "Mobile Security",
    koDesc: "MASVS · Android/iOS 정적분석 · Frida 동적 계측",
    enDesc: "MASVS · Android/iOS reversing · Frida instrumentation",
    iconPath: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 16h.01",
  },
  {
    num: "04",
    folderSlug: "클라우드인프라",
    koTitle: "클라우드 · 컨테이너 보안",
    enTitle: "Cloud & Container",
    koDesc: "IaC 스캔 · AWS IAM · IMDS SSRF · S3 · K8s 탈출",
    enDesc: "IaC scanning · AWS IAM · IMDS SSRF · S3 · K8s escape",
    iconPath: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z",
  },
  {
    num: "05",
    folderSlug: "OSCP",
    koTitle: "시스템 · AD · OSCP",
    enTitle: "AD & Offensive Security",
    koDesc: "Active Directory · Kerberos 위임 · AD CS · 리포팅",
    enDesc: "Active Directory · Kerberos delegation · AD CS · reporting",
    iconPath: "M4 17l6-6-6-6M12 19h8",
  },
  {
    num: "06",
    folderSlug: "LLM",
    koTitle: "LLM · AI 보안",
    enTitle: "LLM & AI Security",
    koDesc: "Prompt Injection · RAG · Agent 권한 남용 · OWASP LLM",
    enDesc: "Prompt injection · RAG · excessive agency · OWASP LLM",
    iconPath: "M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83",
  },
  {
    num: "07",
    folderSlug: "도구",
    koTitle: "보안 도구 · 자동화",
    enTitle: "Tooling & Automation",
    koDesc: "MCP 연동 · Ghidra · Burp · Frida 워크벤치 · 파이프라인",
    enDesc: "MCP integrations · Ghidra · Burp · Frida workbench",
    iconPath: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
  },
]

const HomeHero: QuartzComponent = ({ fileData, allFiles, cfg }: QuartzComponentProps) => {
  const slug = (fileData.slug ?? "ko/index") as FullSlug
  const lang = currentLang(slug) ?? "ko"
  const isEn = lang === "en"

  // Count real Korean articles across tracks (EN uses the same track catalog pre-translation)
  const realKoArticles = allFiles.filter((f) => {
    const s = f.slug ?? ""
    return (
      s.startsWith("ko/") &&
      !s.endsWith("/index") &&
      s !== "ko/about" &&
      s !== "ko/privacy-policy"
    )
  })

  const countByTrack = (folderSlug: string) => {
    const prefix = `ko/${folderSlug}/`
    return realKoArticles.filter((f) => (f.slug ?? "").startsWith(prefix)).length
  }

  return (
    <section class="home-showcase" aria-label={isEn ? "SshCurity Overview" : "SshCurity 개요"}>
      <div class="home-hero">
        <div class="home-hero-eyebrow">
          <span class="eyebrow-dot" aria-hidden="true" />
          <span>
            {isEn
              ? "SECURITY ENGINEERING · RESEARCH ARCHIVE"
              : "보안 엔지니어링 · 실전 리서치 아카이브"}
          </span>
        </div>

        <h1 class="home-hero-title">{cfg.pageTitle}</h1>

        <p class="home-hero-lead">
          {isEn
            ? "From system architecture and core principles to vulnerability assessment, exploit chains, and defensive engineering."
            : "정상 시스템의 원리와 구조 이해에서 시작해, 취약점 진단·공격 체인 검증·시큐어코딩 방어까지 연결하는 실전 보안 기술 기록입니다."}
        </p>

        <div class="home-hero-footer">
          <div class="home-hero-stats" aria-label={isEn ? "Archive stats" : "아카이브 현황"}>
            <div class="hero-stat">
              <strong>{realKoArticles.length}</strong>
              <span>{isEn ? "Articles" : "기술 아티클"}</span>
            </div>
            <span class="hero-stat-sep" aria-hidden="true" />
            <div class="hero-stat">
              <strong>8</strong>
              <span>{isEn ? "Tracks" : "학습 트랙"}</span>
            </div>
            <span class="hero-stat-sep" aria-hidden="true" />
            <div class="hero-stat">
              <strong>4-Step</strong>
              <span>{isEn ? "Theory → Attack → Audit → Defense" : "원리 → 공격 → 진단 → 방어"}</span>
            </div>
          </div>

          <div class="home-hero-actions">
            <a href="/security-issues/" data-router-ignore class="hero-action-btn primary">
              <span>{isEn ? "Security Issues · ATT&CK" : "보안 이슈 · ATT&CK"}</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </a>
            <a href="/CVE-PoC/" data-router-ignore class="hero-action-btn">
              <span>{isEn ? "CVE · PoC Tracker" : "CVE · PoC 트래커"}</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      <div class="home-tracks-section">
        <div class="home-section-head">
          <h2>{isEn ? "Research Tracks" : "분야별 학습 트랙"}</h2>
          <span class="home-section-meta">00 — 07</span>
        </div>

        <div class="home-tracks-grid">
          {TRACKS.map((track) => {
            const count = countByTrack(track.folderSlug)
            const targetSlug = `${lang}/${track.folderSlug}/` as FullSlug
            const href = resolveRelative(slug, targetSlug)
            return (
              <a href={href} class="track-card internal">
                <div class="track-card-top">
                  <span class="track-num">{track.num}</span>
                  <span class="track-icon" aria-hidden="true">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d={track.iconPath} />
                    </svg>
                  </span>
                  <span class="track-count">
                    {isEn ? `${count} posts` : `${count}편`}
                  </span>
                </div>
                <div class="track-card-title">
                  <span>{isEn ? track.enTitle : track.koTitle}</span>
                  <span class="track-arrow" aria-hidden="true">
                    →
                  </span>
                </div>
                <p class="track-card-desc">{isEn ? track.enDesc : track.koDesc}</p>
              </a>
            )
          })}
        </div>
      </div>
    </section>
  )
}

HomeHero.css = styles

export default (() => HomeHero) satisfies QuartzComponentConstructor
