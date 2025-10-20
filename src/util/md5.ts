export class MD5Hasher {
    private A: number = 0x67452301;
    private B: number = 0xefcdab89;
    private C: number = 0x98badcfe;
    private D: number = 0x10325476;

    private buffer = new Uint8Array(64);
    private bufferLength = 0;
    private totalLength = 0;

    private K = new Uint32Array([
        0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
        0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
        0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
        0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
        0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
        0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
        0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
        0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391
    ]);

    private r = new Uint8Array([
        7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
        5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
        4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
        6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
    ]);

    addChunk(chunk: Uint8Array): void {
        let offset = 0;
        this.totalLength += chunk.length;

        if (this.bufferLength > 0) {
            const needed = 64 - this.bufferLength;
            const toCopy = Math.min(needed, chunk.length);
            this.buffer.set(chunk.subarray(0, toCopy), this.bufferLength);
            this.bufferLength += toCopy;
            offset += toCopy;

            if (this.bufferLength === 64) {
                this.processBlock(this.buffer, 0);
                this.bufferLength = 0;
            }
        }

        const remaining = chunk.length - offset;
        const fullBlocks = Math.floor(remaining / 64);

        for (let i = 0; i < fullBlocks; i++) {
            this.processBlock(chunk, offset + i * 64);
        }

        offset += fullBlocks * 64;
        const leftover = chunk.length - offset;
        if (leftover > 0) {
            this.buffer.set(chunk.subarray(offset), 0);
            this.bufferLength = leftover;
        }
    }

    private processBlock(block: Uint8Array, offset: number): void {
        const words: number[] = [];
        const dv = new DataView(block.buffer, block.byteOffset + offset);

        for (let i = 0; i < 16; i++) {
            words.push(dv.getUint32(i * 4, true));
        }

        this.MD5Transform(words);
    }

    // Фіналізація та отримання результату
    finalize(): string {
        // Додаємо паддінг
        const bitLength = this.totalLength * 8;
        const padLength = (56 - ((this.bufferLength + 1) % 64) + 64) % 64;
        const finalLength = this.bufferLength + 1 + padLength + 8;
        const finalBuffer = new Uint8Array(finalLength);

        // Копіюємо буфер
        finalBuffer.set(this.buffer.subarray(0, this.bufferLength), 0);

        // Додаємо біт '1'
        finalBuffer[this.bufferLength] = 0x80;

        // Додаємо довжину (little-endian)
        const dv = new DataView(finalBuffer.buffer);
        dv.setUint32(finalLength - 8, bitLength >>> 0, true);
        dv.setUint32(finalLength - 4, Math.floor(bitLength / 2 ** 32), true);

        for (let i = 0; i < finalBuffer.length; i += 64) {
            this.processBlock(finalBuffer, i);
        }

        return this.toHexString();
    }

    private f(B: number, C: number, D: number, i: number) {
        if (0 <= i && i <= 15) {
            return (B & C) | ((~B) & D);
        }
        if (16 <= i && i <= 31) {
            return (D & B) | ((~D) & C);
        }
        if (32 <= i && i <= 47) {
            return B ^ C ^ D;
        }
        if (48 <= i && i <= 63) {
            return C ^ (B | (~D));
        }
    }

    private getCurrentIndex(i: number) {
        if (0 <= i && i < 16) {
            return i % 16;
        }
        if (16 <= i && i < 32) {
            return (5 * i + 1) % 16;
        }
        if (32 <= i && i < 48) {
            return (3 * i + 5) % 16;
        }
        if (48 <= i && i < 64) {
            return 7 * i % 16;
        }
    }

    private MD5Transform(words: number[]) {
        let A = this.A, B = this.B,C = this.C, D = this.D;

        for (let i = 0; i < 64; i++) {
            const F = this.f(B, C, D, i);
            const g = this.getCurrentIndex(i);
            const temp = D;
            D = C;
            C = B;

            const sum = (A + F! + this.K[i] + words[g!]) >>> 0;
            const rotated = rotateLeft(sum, this.r[i]);
            B = (B + rotated) >>> 0;
            A = temp;
        }

        this.A = (this.A + A) >>> 0;
        this.B = (this.B + B) >>> 0;
        this.C = (this.C + C) >>> 0;
        this.D = (this.D + D) >>> 0;
    }

    private toHexString(): string {
        const toLE = (n: number) => {
            let out = "";
            for (let i = 0; i < 4; i++) {
                out += ((n >>> (i * 8)) & 0xFF).toString(16).padStart(2, "0");
            }
            return out;
        };
        return (toLE(this.A) + toLE(this.B) + toLE(this.C) + toLE(this.D)).toUpperCase();
    }

}

function rotateLeft(value: number, shift: number): number {
    return ((value << shift) | (value >>> (32 - shift))) >>> 0;
}