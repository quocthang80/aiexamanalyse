import { Question } from '../types';

// Declare global variables from CDN scripts to satisfy TypeScript
declare const jspdf: any;
declare const html2canvas: any;
declare const marked: any;
declare const renderMathInElement: any;

/**
 * Renders questions and their solutions to a high-quality, multi-page PDF file.
 * @param questions The list of questions with solutions to export.
 * @param subject The subject of the exam, used for the filename.
 */
export async function exportSolutionsToPdf(questions: Question[], subject: string): Promise<void> {
  const { jsPDF } = jspdf;
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageHeight = pdf.internal.pageSize.getHeight();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  const contentHeight = pageHeight - margin * 2;
  
  // 1. Create a hidden container for high-quality rendering
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.width = '800px'; // A fixed, wider width for consistent layout
  container.style.background = 'white';
  container.style.color = 'black';
  document.body.appendChild(container);

  // 2. Define professional styles for the document
  const styles = `
    <style>
      body, div, p { 
        font-family: 'Times New Roman', Times, serif; 
        font-size: 12pt; 
        line-height: 1.6; 
        color: #000;
      }
      h1 { 
        font-size: 18pt; 
        text-align: center; 
        margin-bottom: 24pt; 
        border-bottom: 1px solid #ccc; 
        padding-bottom: 12pt; 
        font-weight: bold;
      }
      .question-block {
        margin-bottom: 20pt;
        padding-bottom: 15pt;
        border-bottom: 1px solid #eee;
        page-break-inside: avoid; /* Hint for rendering engine */
      }
      .question-title {
        font-size: 14pt;
        font-weight: bold;
        margin-bottom: 10pt;
        color: #111;
      }
      .solution-content {
        font-size: 12pt;
      }
      /* Ensure KaTeX formulas are sized appropriately and look sharp */
      .katex {
        font-size: 1.2em !important; 
      }
      .katex-display {
        margin: 1em 0;
      }
      strong, b { font-weight: bold; }
      em, i { font-style: italic; }
      ul, ol { padding-left: 20px; margin-bottom: 12pt; }
      li { margin-bottom: 6pt; }
    </style>
  `;

  // 3. Generate the full HTML content
  let htmlContent = `
    ${styles}
    <h1>Đề thi và Lời giải chi tiết - Môn ${subject}</h1>
  `;
  questions.forEach((q, index) => {
    // Escape HTML from question text to prevent rendering issues
    const escapedQuestion = q.cau_hoi.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const solutionHtml = q.giai_chi_tiet ? (typeof marked !== 'undefined' ? marked.parse(q.giai_chi_tiet) : q.giai_chi_tiet) : '<p><em>Chưa có lời giải.</em></p>';
    
    htmlContent += `
      <div class="question-block">
        <div class="question-title">Câu ${index + 1}: ${escapedQuestion}</div>
        <div class="solution-content">
            ${solutionHtml}
        </div>
      </div>
    `;
  });
  container.innerHTML = htmlContent;

  // 4. Render KaTeX formulas within the hidden container
  if (typeof renderMathInElement !== 'undefined') {
    renderMathInElement(container, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false },
        { left: '\\[', right: '\\]', display: true },
      ],
      throwOnError: false,
    });
  }
  
  // Wait slightly longer to ensure all web fonts for KaTeX are loaded and rendered
  await new Promise(resolve => setTimeout(resolve, 300));
  
  // 5. Use html2canvas to capture the entire rendered content at a higher resolution
  const canvas = await html2canvas(container, {
    scale: 3, // Increased scale for crisper text and formulas
    useCORS: true,
  });
  
  const imgData = canvas.toDataURL('image/png');
  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;
  const ratio = canvasWidth / contentWidth;
  const scaledHeight = canvasHeight / ratio;

  // 6. Add the captured image to the PDF, correctly splitting it across multiple pages
  let position = 0;
  let pageCount = 0;
  while (position < scaledHeight) {
    if (pageCount > 0) {
      pdf.addPage();
    }
    // Add the same large image to each page, but use a negative y-offset
    // to "scroll" through it, revealing the correct portion for the current page.
    pdf.addImage(imgData, 'PNG', margin, margin - position, contentWidth, scaledHeight, undefined, 'FAST');
    position += contentHeight;
    pageCount++;
  }

  // 7. Save the final PDF
  const safeSubject = subject.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  pdf.save(`loi_giai_${safeSubject}.pdf`);

  // 8. Clean up by removing the hidden container
  document.body.removeChild(container);
}