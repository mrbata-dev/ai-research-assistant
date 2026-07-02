export interface ParsedDocument {
  text: string;
  pageCount?: number;
}

export async function extractTextFromBuffer(buffer: Buffer, mimeType: string): Promise<ParsedDocument> {
  switch (mimeType) {
    case "application/pdf":
      return extractFromPdf(buffer);
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return extractFromDocx(buffer);
    case "text/plain":
    case "text/markdown":
      return { text: buffer.toString("utf-8") };
    default:
      throw new Error(`Unsupported file type: ${mimeType}`);
  }
}

async function extractFromPdf(buffer: Buffer): Promise<ParsedDocument> {
  try {
    const { PDFParse } = await import("pdf-parse");
    const parser = new (PDFParse as any)({ data: buffer });
    const result = await parser.getText();
    const pageCount = result.totalPages ?? result.numpages;
    return { text: result.text, pageCount };
  } catch (error) {
    throw new Error(`Failed to parse PDF: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

async function extractFromDocx(buffer: Buffer): Promise<ParsedDocument> {
  try {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value, pageCount: undefined };
  } catch (error) {
    throw new Error(`Failed to parse DOCX: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}
