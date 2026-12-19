# Yukou authentication email setup

Use the HTML templates in this folder for the shared KiKi Supabase Auth project:

- `yukou-magic-link.html` → Auth → Email Templates → Magic Link
- `yukou-confirmation.html` → Auth → Email Templates → Confirm signup

Suggested subjects:
- Magic link: **Your Yukou sign-in link**
- Confirm signup: **Confirm your Yukou email address**

The templates use inline CSS and a restrained Hrmnx Entertainment wordmark. Email clients often strip external stylesheets, so keep email styling inline.

## Sender identity

The sender display name is not controlled by the HTML template. In the shared Supabase project, set the SMTP sender name to **Hrmnx Entertainment**. Keep the From address on a domain that your mail provider has verified; do not use an address that has not been configured with that provider.

## Spam and delivery

Changing the design or sender label alone does not establish sender reputation. For production delivery:

1. Configure a custom SMTP sender for the shared Auth project.
2. Verify the sending domain with the provider and publish the exact SPF, DKIM and DMARC DNS records it supplies.
3. Set the SMTP sender name to `Hrmnx Entertainment` and use the provider-verified From address.
4. Disable click tracking/link rewriting for authentication emails so the Supabase one-time link is not modified.
5. Keep authentication email content short and separate from marketing messages.

Supabase's built-in SMTP is intended for testing, has strict delivery/rate limits, and is not recommended for production. For newer Free-plan projects, custom email templates also require a custom sender (or an email hook / eligible paid plan). See the [Supabase custom SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp) and [email template guide](https://supabase.com/docs/guides/auth/auth-email-templates).

**Important:** this repository contains the ready-to-paste templates and setup notes. The SMTP credentials, sender name and hosted Auth email templates are project settings; they are not changed by committing these files.
