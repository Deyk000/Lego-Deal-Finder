export const packageBarcodeTypes = ['ean13', 'ean8', 'upc_a', 'upc_e'];

export function packagingIdentifiers(barcodes, lines) {
  const codes = [...new Set(barcodes.map(result => result.data?.trim()).filter(code => /^\d{8,14}$/.test(code)))];
  const numbers = [...new Set(lines.flatMap(line =>
    [...line.matchAll(/\b(\d{4,7})(?:-1)?\b/g)].map(match=>match[1])
  ))];
  return {barcodes:codes.slice(0,8),numbers:numbers.slice(0,24-Math.min(codes.length,8))};
}

export async function inspectPackaging(uri, {readCodes, readText}) {
  const [barcodes,text] = await Promise.allSettled([readCodes(uri),readText(uri)]);
  return packagingIdentifiers(barcodes.status==='fulfilled'?barcodes.value:[],
                              text.status==='fulfilled'?text.value:[]);
}
