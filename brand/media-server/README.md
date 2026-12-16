# Serverul de poze (media.cernega.ro)

`media.php` păstrează pozele de progres ale utilizatorilor pe găzduirea cPanel. Aplicația de pe Vercel semnează fiecare link
cu un secret comun. Fără o semnătură validă și neexpirată, scriptul nu dă și nu primește nicio poză.

## Instalare (o singură dată)

1. **Folderul privat.** În File Manager, în folderul contului (`/home/<cont>/`, NU în `public_html`), creează
   `cernega-media-private`. Calea completă se vede sus în File Manager.
2. **Secretul.** Generează un șir aleatoriu de 64 de caractere, de exemplu în PowerShell:
   `-join ((1..64) | % { '{0:x}' -f (Get-Random -Max 16) })`. Pune-l, singur pe un rând, în fișierul
   `cernega-media-private/secret.txt`. Nu-l trimite nimănui pe chat sau e-mail.
3. **Scriptul.** Deschide `media.php`, înlocuiește `/home/CONT/cernega-media-private` cu calea de la pasul 1 și urcă fișierul
   în folderul subdomeniului `media.cernega.ro`.
4. **PHP.** În cPanel → *Select PHP Version* (sau *MultiPHP Manager*): PHP 7.4 sau mai nou, cu extensiile `gd` și `exif`
   bifate.
5. **SSL.** cPanel → *SSL/TLS Status* → *Run AutoSSL*, ca `https://media.cernega.ro` să aibă certificat.
6. **Vercel.** În proiect → *Settings* → *Environment Variables* (Production), adaugă:
   - `MEDIA_URL` = `https://media.cernega.ro/media.php`
   - `MEDIA_SECRET` = același șir ca în `secret.txt`

   apoi *Redeploy*. Cât timp lipsesc, secțiunea de poze nu apare.

## Verificare

`https://media.cernega.ro/media.php` deschis direct în browser trebuie să răspundă „Acțiune necunoscută.”. Dacă scrie
„Serverul media nu este configurat.”, calea din script sau `secret.txt` nu e corectă.
