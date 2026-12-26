================================================================================
FIREBASE EMAIL TEMPLATE & ACTION URL SUBMISSION — JOURNAL (bjournal.us.ci)
================================================================================

--------------------------------------------------------------------------------
0. CUSTOM ACTION URL (FOR PASSWORD RESET & AUTH ACTIONS)
--------------------------------------------------------------------------------
Action URL:
https://bjournal.us.ci/reset-password

Business Purpose:
To route Firebase Authentication actions (password reset via oobCode and email
verification) directly to our own custom page on https://bjournal.us.ci/reset-password
instead of the default firebaseapp.com/__/auth/action page, providing a
consistent, branded experience on our own domain.

Intended Audience:
All %APP_NAME% users who click the %LINK% action button in any authentication
email (Password reset, Email verification, Email change, or MFA notification).

Note:
All templates below keep the dynamic %LINK% placeholder unchanged so Firebase
automatically generates https://bjournal.us.ci/reset-password?mode=...&oobCode=...


--------------------------------------------------------------------------------
1. EMAIL ADDRESS VERIFICATION
--------------------------------------------------------------------------------
Business Purpose:
To verify that a newly registered user owns the email address associated with
their %APP_NAME% account before granting full publishing and commenting access,
preventing spam and unauthorized sign-ups.

Intended Audience:
New %APP_NAME% users who have just created an account using email/password or
users whose email address requires verification.

Subject:
Verify your email for %APP_NAME%

Body (HTML):
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your email for %APP_NAME%</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',Helvetica,Arial,sans-serif;color:#1d1d1f;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid rgba(15,23,42,0.08);border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid rgba(15,23,42,0.06);">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:10px;">
                    <img src="https://bjournal.us.ci/app-logo.png" alt="Journal" width="28" height="28" style="display:block;border-radius:8px;" />
                  </td>
                  <td valign="middle">
                    <span style="font-size:18px;font-weight:600;letter-spacing:-0.02em;color:#0f172a;">Journal<span style="color:#94a3b8;">.</span></span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:28px 32px;">
              <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:600;letter-spacing:-0.02em;color:#1d1d1f;">Verify your email address</h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;">Hello,</p>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#334155;">
                Follow this link to verify your email address (<strong>%EMAIL%</strong>) for your <strong>%APP_NAME%</strong> account.
              </p>

              <!-- Primary CTA -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center" style="border-radius:9999px;background-color:#0071e3;">
                    <a href="%LINK%" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:9999px;">
                      Verify Email Address
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#64748b;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 20px 0;font-size:12px;line-height:1.5;word-break:break-all;color:#0071e3;">
                <a href="%LINK%" style="color:#0071e3;text-decoration:underline;">%LINK%</a>
              </p>

              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#64748b;">
                If you didn't ask to verify this address, you can safely ignore this email.
              </p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">
                Thanks,<br />
                Your <strong>%APP_NAME%</strong> team
              </p>
            </td>
          </tr>

          <!-- Footer & Unsubscribe -->
          <tr>
            <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid rgba(15,23,42,0.06);font-size:12px;line-height:1.6;color:#64748b;">
              <p style="margin:0 0 6px 0;">
                Sent by <strong>%APP_NAME%</strong> · <a href="https://bjournal.us.ci" style="color:#475569;text-decoration:none;">bjournal.us.ci</a> · Support: <a href="mailto:support@bjournal.us.ci" style="color:#475569;text-decoration:underline;">support@bjournal.us.ci</a>
              </p>
              <p style="margin:0;">
                Don't want to receive these emails?
                <a href="mailto:support@bjournal.us.ci?subject=Unsubscribe%20(%EMAIL%)" style="color:#475569;text-decoration:underline;">Unsubscribe</a>
                or
                <a href="https://bjournal.us.ci/profile" style="color:#475569;text-decoration:underline;">Manage email preferences</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>


--------------------------------------------------------------------------------
2. PASSWORD RESET
--------------------------------------------------------------------------------
Business Purpose:
To allow users who forgot their password or requested a password change to
securely reset their %APP_NAME% account password on our site
(https://bjournal.us.ci/reset-password) via a time-limited link.

Intended Audience:
Existing %APP_NAME% users who initiated a "Forgot Password" or password reset
request.

Subject:
Reset your password for %APP_NAME%

Body (HTML):
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your password for %APP_NAME%</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',Helvetica,Arial,sans-serif;color:#1d1d1f;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid rgba(15,23,42,0.08);border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid rgba(15,23,42,0.06);">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:10px;">
                    <img src="https://bjournal.us.ci/app-logo.png" alt="Journal" width="28" height="28" style="display:block;border-radius:8px;" />
                  </td>
                  <td valign="middle">
                    <span style="font-size:18px;font-weight:600;letter-spacing:-0.02em;color:#0f172a;">Journal<span style="color:#94a3b8;">.</span></span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:28px 32px;">
              <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:600;letter-spacing:-0.02em;color:#1d1d1f;">Reset your password</h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;">Hello,</p>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#334155;">
                Follow this link to reset your <strong>%APP_NAME%</strong> password for your <strong>%EMAIL%</strong> account on Journal.
              </p>

              <!-- Primary CTA -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center" style="border-radius:9999px;background-color:#0071e3;">
                    <a href="%LINK%" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:9999px;">
                      Reset Password on Journal
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#64748b;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 20px 0;font-size:12px;line-height:1.5;word-break:break-all;color:#0071e3;">
                <a href="%LINK%" style="color:#0071e3;text-decoration:underline;">%LINK%</a>
              </p>

              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#64748b;">
                If you didn't ask to reset your password, you can ignore this email.
              </p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">
                Thanks,<br />
                Your <strong>%APP_NAME%</strong> team
              </p>
            </td>
          </tr>

          <!-- Footer & Unsubscribe -->
          <tr>
            <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid rgba(15,23,42,0.06);font-size:12px;line-height:1.6;color:#64748b;">
              <p style="margin:0 0 6px 0;">
                Sent by <strong>%APP_NAME%</strong> · <a href="https://bjournal.us.ci" style="color:#475569;text-decoration:none;">bjournal.us.ci</a> · Support: <a href="mailto:support@bjournal.us.ci" style="color:#475569;text-decoration:underline;">support@bjournal.us.ci</a>
              </p>
              <p style="margin:0;">
                Don't want to receive these emails?
                <a href="mailto:support@bjournal.us.ci?subject=Unsubscribe%20(%EMAIL%)" style="color:#475569;text-decoration:underline;">Unsubscribe</a>
                or
                <a href="https://bjournal.us.ci/profile" style="color:#475569;text-decoration:underline;">Manage email preferences</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>


--------------------------------------------------------------------------------
3. EMAIL ADDRESS CHANGE
--------------------------------------------------------------------------------
Business Purpose:
To notify the user's previous email address when an email change occurs on their
%APP_NAME% account and provide an immediate recovery link if the change was
unauthorized.

Intended Audience:
Existing %APP_NAME% users whose account email address was recently updated.

Subject:
Your sign-in email was changed for %APP_NAME%

Body (HTML):
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your sign-in email was changed for %APP_NAME%</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',Helvetica,Arial,sans-serif;color:#1d1d1f;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid rgba(15,23,42,0.08);border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid rgba(15,23,42,0.06);">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:10px;">
                    <img src="https://bjournal.us.ci/app-logo.png" alt="Journal" width="28" height="28" style="display:block;border-radius:8px;" />
                  </td>
                  <td valign="middle">
                    <span style="font-size:18px;font-weight:600;letter-spacing:-0.02em;color:#0f172a;">Journal<span style="color:#94a3b8;">.</span></span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:28px 32px;">
              <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:600;letter-spacing:-0.02em;color:#1d1d1f;">Sign-in email updated</h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;">Hello,</p>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;">
                Your sign-in email for <strong>%APP_NAME%</strong> was changed from <strong>%EMAIL%</strong> to <strong>%NEW_EMAIL%</strong>.
              </p>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#334155;">
                If you didn't ask to change your email, follow this link to reset your sign-in email back to your original address:
              </p>

              <!-- Primary CTA -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center" style="border-radius:9999px;background-color:#0071e3;">
                    <a href="%LINK%" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:9999px;">
                      Revert Email Change
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#64748b;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 20px 0;font-size:12px;line-height:1.5;word-break:break-all;color:#0071e3;">
                <a href="%LINK%" style="color:#0071e3;text-decoration:underline;">%LINK%</a>
              </p>

              <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">
                Thanks,<br />
                Your <strong>%APP_NAME%</strong> team
              </p>
            </td>
          </tr>

          <!-- Footer & Unsubscribe -->
          <tr>
            <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid rgba(15,23,42,0.06);font-size:12px;line-height:1.6;color:#64748b;">
              <p style="margin:0 0 6px 0;">
                Sent by <strong>%APP_NAME%</strong> · <a href="https://bjournal.us.ci" style="color:#475569;text-decoration:none;">bjournal.us.ci</a> · Support: <a href="mailto:support@bjournal.us.ci" style="color:#475569;text-decoration:underline;">support@bjournal.us.ci</a>
              </p>
              <p style="margin:0;">
                Don't want to receive these emails?
                <a href="mailto:support@bjournal.us.ci?subject=Unsubscribe%20(%EMAIL%)" style="color:#475569;text-decoration:underline;">Unsubscribe</a>
                or
                <a href="https://bjournal.us.ci/profile" style="color:#475569;text-decoration:underline;">Manage email preferences</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>


--------------------------------------------------------------------------------
4. MULTI-FACTOR ENROLLMENT NOTIFICATION
--------------------------------------------------------------------------------
Business Purpose:
To alert an account owner when a new multi-factor authentication (2FA) second
factor is added to their %APP_NAME% account, and give them a direct link to
remove it if they did not authorize the change.

Intended Audience:
Existing %APP_NAME% users who have enabled or updated multi-factor
authentication on their account.

Subject:
New multi-factor sign-in method added to %APP_NAME%

Body (HTML):
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New multi-factor sign-in method added to %APP_NAME%</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',Helvetica,Arial,sans-serif;color:#1d1d1f;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid rgba(15,23,42,0.08);border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid rgba(15,23,42,0.06);">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:10px;">
                    <img src="https://bjournal.us.ci/app-logo.png" alt="Journal" width="28" height="28" style="display:block;border-radius:8px;" />
                  </td>
                  <td valign="middle">
                    <span style="font-size:18px;font-weight:600;letter-spacing:-0.02em;color:#0f172a;">Journal<span style="color:#94a3b8;">.</span></span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:28px 32px;">
              <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:600;letter-spacing:-0.02em;color:#1d1d1f;">Multi-factor authentication added</h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;">Hello,</p>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;">
                Your <strong>%APP_NAME%</strong> account (<strong>%EMAIL%</strong>) was recently updated with a new multi-factor sign-in method (<strong>%SECOND_FACTOR%</strong>).
              </p>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#334155;">
                If you added this sign-in method, you can ignore this email. If you did not authorize this change, follow this link immediately to remove it and secure your account:
              </p>

              <!-- Primary CTA -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center" style="border-radius:9999px;background-color:#0071e3;">
                    <a href="%LINK%" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:9999px;">
                      Remove Unauthorized Factor
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#64748b;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 20px 0;font-size:12px;line-height:1.5;word-break:break-all;color:#0071e3;">
                <a href="%LINK%" style="color:#0071e3;text-decoration:underline;">%LINK%</a>
              </p>

              <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">
                Thanks,<br />
                Your <strong>%APP_NAME%</strong> team
              </p>
            </td>
          </tr>

          <!-- Footer & Unsubscribe -->
          <tr>
            <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid rgba(15,23,42,0.06);font-size:12px;line-height:1.6;color:#64748b;">
              <p style="margin:0 0 6px 0;">
                Sent by <strong>%APP_NAME%</strong> · <a href="https://bjournal.us.ci" style="color:#475569;text-decoration:none;">bjournal.us.ci</a> · Support: <a href="mailto:support@bjournal.us.ci" style="color:#475569;text-decoration:underline;">support@bjournal.us.ci</a>
              </p>
              <p style="margin:0;">
                Don't want to receive these emails?
                <a href="mailto:support@bjournal.us.ci?subject=Unsubscribe%20(%EMAIL%)" style="color:#475569;text-decoration:underline;">Unsubscribe</a>
                or
                <a href="https://bjournal.us.ci/profile" style="color:#475569;text-decoration:underline;">Manage email preferences</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>