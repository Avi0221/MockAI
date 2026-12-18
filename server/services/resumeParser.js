import { createRequire } from 'module';
import mammoth from 'mammoth';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

export const extractResumeText = async (buffer, originalName, mimetype) => {
  const lower = (originalName || '').toLowerCase();
  const isPdf = mimetype === 'application/pdf' || lower.endsWith('.pdf');
  const isDocx =
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lower.endsWith('.docx');

  if (isPdf) {
    const data = await pdfParse(buffer);
    const cleaned = (data.text || '').replace(/\s+/g, ' ').trim();
    return { text: cleaned, fileType: 'pdf' };
  }

  if (isDocx) {
    const result = await mammoth.extractRawText({ buffer });
    const cleaned = (result.value || '').replace(/\s+/g, ' ').trim();
    return { text: cleaned, fileType: 'docx' };
  }

  throw new Error('Unsupported file format. Please upload a PDF or DOCX file.');
};
