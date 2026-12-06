import QRCode from 'qrcode';

export async function generateQr(tagId) {
  const url = `${process.env.PUBLIC_APP_URL}/t/${tagId}`;
  const dataUrl = await QRCode.toDataURL(url, {
    width: 512,
    margin: 2,
    errorCorrectionLevel: 'Q',
  });
  return { url, dataUrl };
}
