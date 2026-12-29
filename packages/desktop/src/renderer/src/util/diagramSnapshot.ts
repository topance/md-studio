export interface CapturedDiagramImage {
  base64: string
  width: number
  height: number
}

function rasterizeSvgToPng(svgEl: SVGSVGElement): Promise<CapturedDiagramImage | null> {
  return new Promise((resolve) => {
    try {
      const rect = svgEl.getBoundingClientRect()
      const vb = svgEl.viewBox?.baseVal
      const rawWidth = Math.ceil(rect.width || vb?.width || Number(svgEl.getAttribute('width')) || 640)
      const rawHeight = Math.ceil(rect.height || vb?.height || Number(svgEl.getAttribute('height')) || 360)
      if (rawWidth <= 0 || rawHeight <= 0) {
        resolve(null)
        return
      }

      const clone = svgEl.cloneNode(true) as SVGSVGElement
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink')
      clone.setAttribute('width', String(rawWidth))
      clone.setAttribute('height', String(rawHeight))
      if (!clone.getAttribute('viewBox')) {
        clone.setAttribute('viewBox', `0 0 ${rawWidth} ${rawHeight}`)
      }

      const serialized = new XMLSerializer().serializeToString(clone)
      const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`
      const img = new Image()
      const scale = 2

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          canvas.width = rawWidth * scale
          canvas.height = rawHeight * scale
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            resolve(null)
            return
          }
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.scale(scale, scale)
          ctx.drawImage(img, 0, 0, rawWidth, rawHeight)
          const dataUrl = canvas.toDataURL('image/png')
          const base64 = dataUrl.replace(/^data:image\/png;base64,/, '')
          resolve({ base64, width: rawWidth, height: rawHeight })
        } catch {
          resolve(null)
        }
      }
      img.onerror = () => resolve(null)
      img.src = svgUrl
    } catch {
      resolve(null)
    }
  })
}

/**
 * Captures rendered Mermaid/Flowchart/Sequence/PlantUML SVG diagrams in document order
 * as crisp 2x PNG payloads so the native Word (.docx) exporter can embed them as images.
 */
export async function captureRenderedDiagrams(
  root: HTMLElement | null
): Promise<Array<CapturedDiagramImage | null>> {
  if (!root) return []
  const figures = Array.from(root.querySelectorAll<HTMLElement>('figure.mu-diagram-block'))
  const results: Array<CapturedDiagramImage | null> = []
  for (const fig of figures) {
    const svg = fig.querySelector<SVGSVGElement>('svg')
    if (svg) {
      results.push(await rasterizeSvgToPng(svg))
    } else {
      results.push(null)
    }
  }
  return results
}
