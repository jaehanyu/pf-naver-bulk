// ① 해독: 파일 바이트 → 글자. UTF-8 을 먼저 시도하고, 깨지면 CP949 로 다시 읽는다.
// CP949 는 내장 변환표(encode-cp949.js)로 읽어 브라우저와 node 의 결과가 같다.
import { decodeCp949 } from './encode-cp949.js';

export function decodeBytes(bytes, hint) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (hint === 'cp949') return { text: decodeCp949(u8), encoding: 'cp949' };
  const hasBom = u8.length >= 3 && u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(hasBom ? u8.subarray(3) : u8);
    return { text, encoding: hasBom ? 'utf-8-bom' : 'utf-8' };
  } catch {
    return { text: decodeCp949(u8), encoding: 'cp949' };
  }
}
