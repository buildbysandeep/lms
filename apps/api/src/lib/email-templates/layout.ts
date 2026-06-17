const APP_NAME = "Excilling LMS";
const PRIMARY = "#004ac6";

export function emailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width"/></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:32px 16px">
    <tr><td align="center">
      <table width="100%" style="max-width:560px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.06)">
        <tr><td style="background:${PRIMARY};padding:24px 32px">
          <p style="margin:0;color:#fff;font-size:20px;font-weight:800">${APP_NAME}</p>
        </td></tr>
        <tr><td style="padding:32px">
          <h1 style="margin:0 0 16px;font-size:22px;color:#111">${title}</h1>
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:20px 32px;background:#f8fafc;border-top:1px solid #e8ecf4">
          <p style="margin:0;font-size:12px;color:#64748b">© ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function emailButton(label: string, url: string): string {
  return `<p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:${PRIMARY};color:#fff;text-decoration:none;padding:14px 28px;border-radius:10px;font-weight:700">${label}</a></p>`;
}

export function emailCodeBlock(code: string): string {
  return `<p style="margin:24px 0;font-size:32px;font-weight:800;letter-spacing:8px;color:${PRIMARY};text-align:center">${code}</p>`;
}

export function emailMuted(text: string): string {
  return `<p style="margin:16px 0 0;font-size:13px;color:#64748b;line-height:1.5">${text}</p>`;
}
