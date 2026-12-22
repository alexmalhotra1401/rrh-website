# Moving to rrhconstructionconsulting.com

Old address: rrhconsutructionconsulting.com (misspelled, the live site today)
New address: rrhconstructionconsulting.com

**Follow the order below.** On December 22, 2026 the new domain wasn't connected to the website: it answered "403
Forbidden" and had no working HTTPS. Turning on the old-domain redirect before step 4 passes would send every visitor to
a broken address, and browsers remember permanent redirects.

## 1. Connect the new domain
1. In Vercel, open the project, then **Settings > Domains > Add Existing**. Add `rrhconstructionconsulting.com` and
   `www.rrhconstructionconsulting.com`.
2. At the company where the domain is registered, replace the current website records with the ones Vercel shows:
   an **A** record for the main domain and a **CNAME** for `www`. Remove any domain forwarding or parking. On
   December 22 the main domain pointed to 3.33.130.190, which is not this site.
3. Don't change nameservers or MX records unless you mean to move email too.
4. In Vercel, edit the `www` domain and set **Redirect to** `rrhconstructionconsulting.com`.

## 2. Move email
1. Create the `info@rrhconstructionconsulting.com` mailbox with your email provider. Add the **MX**, **SPF** and **DKIM**
   records the provider gives you, and a **DMARC** record.
2. Send a message to it from another account, and reply.
3. In Resend, add and verify `rrhconstructionconsulting.com` using the DNS records it shows. A domain should have only one
   SPF record per hostname, so merge rather than add a second one.
4. In Vercel, under **Settings > Environment Variables**, set `CONTACT_TO_EMAIL` to `info@rrhconstructionconsulting.com`
   and `CONTACT_FROM_EMAIL` to `website@rrhconstructionconsulting.com`. Check that `RESEND_API_KEY` is set. The next deploy picks them up.
5. Forward the old `info@` address, if it was ever used.

## 3. Deploy this version
Push the code. The site then shows the new email address, and its canonical links and sitemap name the new
domain, so finish steps 1 and 2 first. If `SITE_URL` is set in Vercel, delete it.

## 4. Check the new address
- https://rrhconstructionconsulting.com/ loads with a padlock, and so do /services/, /contact/ and /privacy-policy/
- https://rrhconstructionconsulting.com/digital goes to rrhdigitalsolutions.com
- https://rrhconstructionconsulting.com/sitemap.xml lists only the new address
- A test inquiry from the contact page arrives in the new mailbox

## 5. Redirect the old domain
Only after step 4 passes:
1. Keep the old domain registered and attached to the same Vercel project. Don't set a "Redirect to" on it in Vercel;
   the rule below does the job and keeps the page address.
2. Replace `vercel.json` with the prepared version and deploy:
   ```bash
   mv docs/vercel.after-migration.json vercel.json
   ```
   It is the same file plus one rule: every page on the old domain, with or without `www`, answers with a 301 to the same
   page on the new one. The contact form address is left out so forms already open in a browser still send.
3. Check that the old /services/ and /contact/ pages land on the same pages at the new address.

## 6. Tell search engines and others
- Google Search Console: verify both domains, use **Change of Address** on the old one, and submit the new sitemap.
- Update the Google Business Profile, social profiles, directories, email signatures and printed material.
- Keep the old domain and its redirect for at least a year, and ideally for good, since people may have saved it.
