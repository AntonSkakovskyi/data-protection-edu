import { MD5Hasher } from "./md5";

export function deriveKeyFromPassphrase(passphrase: string, keyLength: number): Uint8Array {
    const encoder = new TextEncoder();
    const passphraseBytes = encoder.encode(passphrase);

    const hasher = new MD5Hasher();
    hasher.addChunk(passphraseBytes);
    const hash = hasher.finalize();

    const hashBytes = hexToBytes(hash);

    if (keyLength === 8) {
        return hashBytes.slice(8, 16);
    } else if (keyLength === 16) {
        return hashBytes;
    } else if (keyLength === 32) {
        const hasher2 = new MD5Hasher();
        hasher2.addChunk(hashBytes);
        const hash2 = hasher2.finalize();
        const hash2Bytes = hexToBytes(hash2);

        const key = new Uint8Array(32);
        key.set(hash2Bytes, 0);
        key.set(hashBytes, 16);
        return key;
    }

    throw new Error('Unsupported key length');
}

function hexToBytes(hex: string): Uint8Array {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
        bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes;
}