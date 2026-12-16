// Product codes read by the camera: EAN/UPC barcodes, or a QR code in the GS1 Digital Link format
// (https://id.gs1.org/01/05901234123457), which the new QR codes on packaging use. Both carry the GTIN that
// identifies the product in Open Food Facts.

/** Whether `digits` is a GTIN-8/12/13/14 with a valid check digit. */
export function isValidGtin(digits: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(digits)) return false;

  const body = digits.slice(0, -1);
  const sum = [...body].reverse().reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 3 : 1), 0);

  return (10 - (sum % 10)) % 10 === Number(digits.at(-1));
}

/** GTIN-14 with leading zeros back to the 13 or 8 digits printed under the barcode. */
function shortGtin(gtin: string): string {
  let code = gtin;
  while (code.length > 13 && code.startsWith("0")) code = code.slice(1);
  if (code.length === 13 && code.startsWith("00000")) code = code.slice(5);
  return code;
}

/** The product's GTIN from a scanned barcode or QR code, or null when it carries none (an ordinary web link). */
export function extractGtin(raw: string): string | null {
  const value = raw.trim();

  if (/^\d+$/.test(value)) {
    return isValidGtin(value) ? shortGtin(value) : null;
  }

  // GS1 Digital Link: the GTIN follows the "01" application identifier in the path.
  const match = value.match(/\/01\/(\d{8,14})(?:[/?#]|$)/);
  if (match && isValidGtin(match[1])) return shortGtin(match[1]);

  return null;
}
