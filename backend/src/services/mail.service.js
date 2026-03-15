const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'mailpit',
  port: parseInt(process.env.MAIL_PORT || '1025', 10),
  secure: false,
  auth: process.env.MAIL_USER
    ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
    : undefined,
});

/**
 * Envía el correo de recuperación de contraseña.
 * En desarrollo: visible en http://localhost:8025 (Mailpit UI)
 * En producción: configurar MAIL_HOST/USER/PASS con Mailtrap, SendGrid, etc.
 */
async function sendPasswordReset(to, name, token) {
  const year = new Date().getFullYear();

  await transporter.sendMail({
    from:    process.env.MAIL_FROM || 'Gesvent <noreply@gesvent.local>',
    to,
    subject: '🔐 Recupera tu contraseña — Gesvent',
    html: `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Recuperar contraseña</title>
</head>
<body style="margin:0;padding:0;background-color:#F0F4F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F0F4F8;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <div style="background-color:#1E3A5F;border-radius:12px;padding:20px 32px;display:inline-block;">
                <h1 style="margin:0;color:#FFFFFF;font-size:28px;font-weight:800;letter-spacing:2px;">Gesvent</h1>
                <p style="margin:4px 0 0;color:#A8C4E0;font-size:13px;letter-spacing:1px;">GESTIÓN DE EVENTOS</p>
              </div>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background-color:#FFFFFF;border-radius:16px;padding:40px 36px;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

              <h2 style="margin:0 0 8px;color:#1E3A5F;font-size:22px;font-weight:700;">Recupera tu contraseña</h2>
              <p style="margin:0 0 24px;color:#6B7280;font-size:15px;line-height:1.6;">
                Hola <strong style="color:#1E3A5F;">${name}</strong>, recibimos una solicitud para restablecer
                la contraseña de tu cuenta.
              </p>

              <p style="margin:0 0 12px;color:#374151;font-size:14px;font-weight:600;">Tu código de recuperación es:</p>

              <!-- Token box -->
              <div style="background:linear-gradient(135deg,#1E3A5F,#2E86AB);border-radius:12px;padding:28px;text-align:center;margin:0 0 24px;">
                <span style="font-size:38px;font-weight:800;letter-spacing:10px;color:#FFFFFF;font-family:'Courier New',monospace;">${token}</span>
              </div>

              <!-- Warning -->
              <div style="background-color:#FEF3C7;border-left:4px solid #F59E0B;border-radius:0 8px 8px 0;padding:12px 16px;margin-bottom:24px;">
                <p style="margin:0;color:#92400E;font-size:13px;line-height:1.5;">
                  ⏱️ <strong>Este código expira en 30 minutos.</strong><br>
                  Si no solicitaste este cambio, puedes ignorar este correo.
                </p>
              </div>

              <!-- Steps -->
              <p style="margin:0 0 8px;color:#374151;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Pasos para restablecer:</p>
              <ol style="margin:0 0 24px;padding-left:20px;color:#6B7280;font-size:14px;line-height:1.8;">
                <li>Abre la app Gesvent</li>
                <li>En la pantalla de recuperación, ingresa el código</li>
                <li>Crea tu nueva contraseña</li>
              </ol>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top:24px;">
              <p style="margin:0;color:#9CA3AF;font-size:12px;line-height:1.6;">
                Este correo fue enviado automáticamente por Gesvent.<br>
                © ${year} Gesvent — Gestión de Eventos
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    text: `Hola ${name},\n\nTu código de recuperación es: ${token}\n\nExpira en 30 minutos.\n\n— Gesvent`,
  });
}

module.exports = { sendPasswordReset };
