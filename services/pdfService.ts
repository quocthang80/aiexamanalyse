import * as pdfjsLib from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs';

// Set the worker script path for the pdf.js library
if (typeof window !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;
}

/**
 * Extracts all text content from a given PDF file.
 * @param file The PDF file to process.
 * @returns A promise that resolves with the extracted text as a single string.
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const uri = URL.createObjectURL(file);
  const loadingTask = pdfjsLib.getDocument(uri);

  try {
    const pdf = await loadingTask.promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      // The `item` can be either a TextItem or a TextMarkedContent. We are interested in `str`.
      const pageText = textContent.items.map(item => ('str' in item ? item.str : '')).join(' ');
      fullText += pageText + '\n\n'; // Add newlines to separate pages
    }
    
    return fullText;
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    if (error instanceof Error) {
        throw new Error(`Failed to read PDF: ${error.message}`);
    }
    throw new Error('An unknown error occurred while processing the PDF.');
  } finally {
    // Clean up the object URL and destroy the loading task to free memory.
    URL.revokeObjectURL(uri);
    loadingTask.destroy();
  }
}
