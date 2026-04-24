import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function buildCertificatePdf(input: {
  recipientName: string;
  courseTitle: string;
  certificateNumber: string;
  issuedAt: Date;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([792, 612]);
  const { width, height } = page.getSize();
  const titleFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const bodyFont = await doc.embedFont(StandardFonts.Helvetica);

  page.drawRectangle({
    x: 36,
    y: 36,
    width: width - 72,
    height: height - 72,
    borderColor: rgb(0, 0.29, 0.65),
    borderWidth: 2,
  });

  page.drawText("Certificate of completion", {
    x: width / 2 - titleFont.widthOfTextAtSize("Certificate of completion", 22) / 2,
    y: height - 120,
    size: 22,
    font: titleFont,
    color: rgb(0, 0.2, 0.45),
  });

  page.drawText("Presented to", {
    x: width / 2 - bodyFont.widthOfTextAtSize("Presented to", 12) / 2,
    y: height - 180,
    size: 12,
    font: bodyFont,
    color: rgb(0.3, 0.3, 0.35),
  });

  page.drawText(input.recipientName, {
    x: width / 2 - titleFont.widthOfTextAtSize(input.recipientName.slice(0, 48), 20) / 2,
    y: height - 220,
    size: 20,
    font: titleFont,
    color: rgb(0.05, 0.05, 0.1),
  });

  page.drawText(`For successfully completing`, {
    x: width / 2 - bodyFont.widthOfTextAtSize("For successfully completing", 12) / 2,
    y: height - 270,
    size: 12,
    font: bodyFont,
    color: rgb(0.3, 0.3, 0.35),
  });

  const courseLine = input.courseTitle.length > 60 ? `${input.courseTitle.slice(0, 57)}…` : input.courseTitle;
  page.drawText(courseLine, {
    x: width / 2 - titleFont.widthOfTextAtSize(courseLine, 16) / 2,
    y: height - 300,
    size: 16,
    font: titleFont,
    color: rgb(0.05, 0.05, 0.1),
  });

  const issued = input.issuedAt.toISOString().slice(0, 10);
  page.drawText(`Issued ${issued} · ${input.certificateNumber}`, {
    x: width / 2 - bodyFont.widthOfTextAtSize(`Issued ${issued} · ${input.certificateNumber}`, 10) / 2,
    y: 80,
    size: 10,
    font: bodyFont,
    color: rgb(0.35, 0.35, 0.4),
  });

  return doc.save();
}
