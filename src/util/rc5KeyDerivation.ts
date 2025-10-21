import { MD5 } from "./md5";

export function deriveKeyFromPassphrase(passphrase: string, keyLength: number): Uint8Array {
    if (!Number.isInteger(keyLength) || keyLength <= 0) {
        throw new Error('keyLength must be a positive integer (bytes)');
    }

    const encoder = new TextEncoder();
    const passphraseBytes = encoder.encode(passphrase);

    let hasher = new MD5();
    hasher.addChunk(passphraseBytes);
    let currentHash = hexToBytes(hasher.finalize());

    if (keyLength <= 16) {
        return currentHash.slice(16 - keyLength);
    }

    const key = new Uint8Array(keyLength);
    let offset = 0;

    while (offset < keyLength) {
        const bytesToCopy = Math.min(currentHash.length, keyLength - offset);
        key.set(currentHash.subarray(0, bytesToCopy), offset);
        offset += bytesToCopy;

        if (offset < keyLength) {
            const nextHasher = new MD5();
            nextHasher.addChunk(currentHash);
            currentHash = hexToBytes(nextHasher.finalize());
        }
    }

    return key;
}

function hexToBytes(hex: string): Uint8Array {
    const clean = hex.replace(/[^0-9a-fA-F]/g, '');
    const bytes = new Uint8Array(clean.length / 2);
    for (let i = 0; i < clean.length; i += 2) {
        bytes[i / 2] = parseInt(clean.substr(i, 2), 16);
    }
    return bytes;
}
