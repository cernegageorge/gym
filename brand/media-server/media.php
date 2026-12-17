<?php
/**
 * Cernega – pozele de progres ale utilizatorilor.
 *
 * Se copiază, neschimbat, în folderul subdomeniului media.cernega.ro. Pozele stau în STORAGE, în afara folderelor publice,
 * și se pot citi, încărca sau șterge doar cu un link semnat de gym.cernega.ro (HMAC-SHA256, cu termen de expirare).
 *
 * Cereri (toți parametrii în adresă: a = acțiunea, k = cheia fișierului, e = expirarea, s = semnătura):
 * Fiecare utilizator are folderul lui, numit după numele contului și id-ul lui (de exemplu george-cernega-<id>).
 *
 *   POST ?a=put     câmpul "file" (JPEG, PNG sau WebP)  -> salvează poza ca JPEG curat, fără date EXIF/GPS
 *   GET  ?a=get     -> trimite poza
 *   GET  ?a=thumb   -> trimite miniatura de 400 px (sau poza, dacă miniatura lipsește)
 *   GET  ?a=exists  -> 200 dacă poza există, altfel 404
 *   POST ?a=delete  -> șterge poza
 */

declare(strict_types=1);

// Folderul privat stă lângă folderul subdomeniului, nu în el: /home/<cont>/media/media.php -> /home/<cont>/cernega-media-private.
// Scriptul îl găsește singur, deci fișierul se urcă neschimbat.
define('STORAGE', dirname(__DIR__) . '/cernega-media-private');
const ALLOWED_ORIGIN = 'https://gym.cernega.ro';

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_SIDE = 1280;
const THUMB_SIDE = 400;
const KEY_PATTERN = '~^[A-Za-z0-9_-]{1,64}/[A-Za-z0-9-]{1,64}\.jpg$~';

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('Access-Control-Allow-Origin: ' . ALLOWED_ORIGIN);
header('Vary: Origin');

function fail(int $code, string $message)
{
    http_response_code($code);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    echo $message;
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    header('Access-Control-Allow-Methods: POST, GET');
    http_response_code(204);
    exit;
}

$secretFile = STORAGE . '/secret.txt';
$secret = is_readable($secretFile) ? trim((string) file_get_contents($secretFile)) : '';
if (strlen($secret) < 32) {
    fail(500, 'Serverul media nu este configurat.');
}

$action = (string) ($_GET['a'] ?? '');
$key = (string) ($_GET['k'] ?? '');
$expires = (string) ($_GET['e'] ?? '');
$signature = (string) ($_GET['s'] ?? '');

if (!in_array($action, ['put', 'get', 'thumb', 'exists', 'delete'], true)) {
    fail(400, 'Acțiune necunoscută.');
}
if (!preg_match(KEY_PATTERN, $key)) {
    fail(400, 'Cheie invalidă.');
}
if (!ctype_digit($expires) || (int) $expires < time()) {
    fail(403, 'Linkul a expirat.');
}
$expected = hash_hmac('sha256', $action . "\n" . $key . "\n" . $expires, $secret);
if (!hash_equals($expected, $signature)) {
    fail(403, 'Semnătură invalidă.');
}

$path = STORAGE . '/photos/' . $key;
$thumbPath = substr($path, 0, -4) . '.thumb.jpg';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

switch ($action) {
    case 'get':
    case 'thumb':
        $file = ($action === 'thumb' && is_file($thumbPath)) ? $thumbPath : $path;
        if (!is_file($file)) {
            fail(404, 'Poza nu există.');
        }
        header('Content-Type: image/jpeg');
        header('Content-Length: ' . filesize($file));
        header('Cache-Control: private, max-age=3600');
        readfile($file);
        exit;

    case 'exists':
        header('Cache-Control: no-store');
        http_response_code(is_file($path) ? 200 : 404);
        exit;

    case 'delete':
        if ($method !== 'POST') {
            fail(405, 'Folosește POST.');
        }
        foreach ([$path, $thumbPath] as $file) {
            if (is_file($file)) {
                unlink($file);
            }
        }
        http_response_code(200);
        echo 'ok';
        exit;

    case 'put':
        if ($method !== 'POST') {
            fail(405, 'Folosește POST.');
        }
        if (is_file($path)) {
            fail(409, 'Poza există deja.');
        }
        if (!function_exists('imagecreatetruecolor')) {
            fail(500, 'Extensia PHP GD nu este activă (cPanel > Select PHP Version > Extensions > gd).');
        }
        $file = $_FILES['file'] ?? null;
        if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            fail(400, 'Fișierul nu a ajuns (cod ' . (is_array($file) ? (int) $file['error'] : -1) . ').');
        }
        if ($file['size'] > MAX_BYTES) {
            fail(413, 'Poza e prea mare.');
        }
        $info = @getimagesize($file['tmp_name']);
        if ($info === false) {
            fail(415, 'Fișierul nu este o imagine.');
        }
        switch ($info[2]) {
            case IMAGETYPE_JPEG:
                $image = @imagecreatefromjpeg($file['tmp_name']);
                break;
            case IMAGETYPE_PNG:
                $image = @imagecreatefrompng($file['tmp_name']);
                break;
            case IMAGETYPE_WEBP:
                $image = function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($file['tmp_name']) : false;
                break;
            default:
                $image = false;
        }
        if (!$image) {
            fail(415, 'Sunt acceptate doar poze JPEG, PNG sau WebP.');
        }

        // Rotește după orientarea din EXIF, apoi EXIF-ul (inclusiv locația GPS) se pierde la re-salvare.
        if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
            $exif = @exif_read_data($file['tmp_name']);
            $angle = [3 => 180, 6 => -90, 8 => 90][(int) ($exif['Orientation'] ?? 1)] ?? 0;
            if ($angle !== 0) {
                $image = imagerotate($image, $angle, 0);
            }
        }

        $width = imagesx($image);
        $height = imagesy($image);
        $scale = min(1, MAX_SIDE / max($width, $height));
        $newWidth = max(1, (int) round($width * $scale));
        $newHeight = max(1, (int) round($height * $scale));
        $output = imagecreatetruecolor($newWidth, $newHeight);
        imagefill($output, 0, 0, imagecolorallocate($output, 255, 255, 255));
        imagecopyresampled($output, $image, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

        $dir = dirname($path);
        if (!is_dir($dir) && !mkdir($dir, 0700, true)) {
            fail(500, 'Nu pot crea folderul.');
        }
        $thumbScale = min(1, THUMB_SIDE / max($newWidth, $newHeight));
        $thumbWidth = max(1, (int) round($newWidth * $thumbScale));
        $thumbHeight = max(1, (int) round($newHeight * $thumbScale));
        $thumb = imagecreatetruecolor($thumbWidth, $thumbHeight);
        imagecopyresampled($thumb, $output, 0, 0, 0, 0, $thumbWidth, $thumbHeight, $newWidth, $newHeight);

        $temp = $path . '.tmp';
        if (!imagejpeg($thumb, $thumbPath, 75) || !imagejpeg($output, $temp, 80) || !rename($temp, $path)) {
            @unlink($temp);
            @unlink($thumbPath);
            fail(500, 'Nu pot salva poza.');
        }
        chmod($path, 0600);
        chmod($thumbPath, 0600);
        http_response_code(201);
        echo 'ok';
        exit;
}
