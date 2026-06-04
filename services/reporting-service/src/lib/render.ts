import PDFDocument from 'pdfkit'
import type { ReportData } from './reports.js'

export type RenderedReport = {
  content: string
  encoding: 'utf-8' | 'base64'
  contentType: string
  extension: 'csv' | 'pdf'
}

function csvCell(value: unknown): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

export function renderCsv(report: ReportData): RenderedReport {
  const lines: string[] = []
  lines.push(csvCell(`IgnisSafe Pro — ${report.title}`))
  lines.push([csvCell('Generated'), csvCell(new Date(report.generatedAt).toISOString())].join(','))
  lines.push('')
  lines.push(csvCell('Summary'))
  for (const metric of report.summary) {
    lines.push([csvCell(metric.label), csvCell(metric.value)].join(','))
  }
  lines.push('')
  lines.push(csvCell('Details'))
  lines.push(report.columns.map(csvCell).join(','))
  for (const row of report.rows) {
    lines.push(row.map(csvCell).join(','))
  }

  return {
    content: lines.join('\r\n'),
    encoding: 'utf-8',
    contentType: 'text/csv',
    extension: 'csv',
  }
}

const INK = '#0f172a'
const MUTED = '#64748b'
const BRAND = '#dc2626'

export function renderPdf(report: ReportData): Promise<RenderedReport> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 })
    const chunks: Buffer[] = []
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('error', reject)
    doc.on('end', () =>
      resolve({
        content: Buffer.concat(chunks).toString('base64'),
        encoding: 'base64',
        contentType: 'application/pdf',
        extension: 'pdf',
      }),
    )

    doc.fontSize(22).fillColor(BRAND).text('IgnisSafe Pro')
    doc.fontSize(15).fillColor(INK).text(report.title)
    doc
      .fontSize(9)
      .fillColor(MUTED)
      .text(`Generated: ${new Date(report.generatedAt).toLocaleString()}`)
    doc.moveDown()

    doc.fontSize(13).fillColor(INK).text('Summary')
    doc.moveDown(0.3)
    doc.fontSize(10).fillColor('#334155')
    for (const metric of report.summary) {
      doc.text(`${metric.label}: `, { continued: true }).fillColor(INK).text(String(metric.value))
      doc.fillColor('#334155')
    }
    doc.moveDown()

    doc.fontSize(13).fillColor(INK).text('Details')
    doc.moveDown(0.3)
    doc.fontSize(9).fillColor(MUTED).text(report.columns.join('  |  '))
    doc.moveDown(0.2)
    doc.fillColor('#334155')
    if (report.rows.length === 0) {
      doc.text('No records available.')
    } else {
      for (const row of report.rows) {
        doc.text(row.map((cell) => (cell === '' ? '-' : cell)).join('  |  '))
      }
    }

    doc.end()
  })
}

export function renderReport(report: ReportData, format: 'csv' | 'pdf'): Promise<RenderedReport> {
  return format === 'csv' ? Promise.resolve(renderCsv(report)) : renderPdf(report)
}
