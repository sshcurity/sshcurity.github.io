import { FilePath, joinSegments } from "../../util/path"
import { QuartzEmitterPlugin } from "../types"
import fs from "fs"
import path from "path"
import { dirname } from "path"

// 로컬 전용 정적 도구(보안이슈 트래커, CVE·PoC 트래커)의 index.html 및
// 지연 로드 데이터 조각(data-*.js)을 빌드마다 public/ 아래로 복사한다.
const TOOL_DIRS: { srcDir: string; destDir: string }[] = [
  { srcDir: "보안이슈", destDir: "security-issues" },
  { srcDir: "CVE-PoC", destDir: "CVE-PoC" },
]

export const LocalTools: QuartzEmitterPlugin = () => ({
  name: "LocalTools",
  async *emit({ argv }) {
    for (const { srcDir, destDir } of TOOL_DIRS) {
      const absSrcDir = path.join(process.cwd(), srcDir)
      if (!fs.existsSync(absSrcDir)) continue

      const entries = await fs.promises.readdir(absSrcDir, { withFileTypes: true })
      const filesToCopy = entries
        .filter((e) => e.isFile() && (e.name === "index.html" || /^data-.*\.js$/.test(e.name)))
        .map((e) => e.name)

      for (const fileName of filesToCopy) {
        const src = path.join(absSrcDir, fileName)
        const dest = joinSegments(argv.output, destDir, fileName) as FilePath
        await fs.promises.mkdir(dirname(dest), { recursive: true })
        await fs.promises.copyFile(src, dest)
        yield dest
      }
    }
  },
  async *partialEmit() {},
})
