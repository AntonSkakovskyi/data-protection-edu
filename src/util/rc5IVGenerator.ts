import {generateRandomNumberSequence} from "./pseodoNumberGenerator";

export function rc5IVGenerator(blockSize: number): Uint8Array {
    const m = Math.pow(2, 30) - 1;
    const a = Math.pow(17, 3);
    const c = 10946;
    const x = Date.now() % m;

    const randomSequence = generateRandomNumberSequence(m, a, c, x, blockSize);

    const iv = new Uint8Array(blockSize);
    for (let i = 0; i < blockSize; i++) {
        iv[i] = randomSequence[i] % 256;
    }

    return iv;
}