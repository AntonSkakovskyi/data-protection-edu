export class RC5 {
    private w: number;
    private r: number;
    private b: number;
    private blockSize: number;

    private S: bigint[] = [];
    private P: bigint;
    private Q: bigint;
    private mask: bigint;
    private wBigInt: bigint;

    constructor(w: number = 64, r: number = 8, b: number = 16) {
        this.w = w;
        this.r = r;
        this.b = b;
        this.blockSize = (2 * w) / 8;
        this.wBigInt = BigInt(w);

        if (w === 16) {
            this.P = 0xB7E1n;
            this.Q = 0x9E37n;
            this.mask = 0xFFFFn;
        } else if (w === 32) {
            this.P = 0xB7E15163n;
            this.Q = 0x9E3779B9n;
            this.mask = 0xFFFFFFFFn;
        } else if (w === 64) {
            this.P = 0xB7E151628AED2A6Bn;
            this.Q = 0x9E3779B97F4A7C15n;
            this.mask = 0xFFFFFFFFFFFFFFFFn;
        } else {
            throw new Error('Unsupported word size');
        }
    }

    private setupKey(key: Uint8Array): void {
        const bytesCountInWord = this.w / 8;
        const keyLengthInWords = Math.max(1, Math.ceil(this.b / bytesCountInWord));

        const L: bigint[] = new Array(keyLengthInWords).fill(0n);

        for (let i = 0; i < this.b; i++) {
            const wordIndex = Math.floor(i  / bytesCountInWord);
            const bytePos = i % bytesCountInWord;
            L[wordIndex] = L[wordIndex] | (BigInt(key[i]) << BigInt(bytePos * 8));
        }

        const t = 2 * (this.r + 1);
        this.S = new Array(t);
        this.S[0] = this.P;
        for (let i = 1; i < t; i++) {
            this.S[i] = this.addMod(this.S[i - 1], this.Q);
        }

        let A = 0n;
        let B = 0n;
        let i = 0, j = 0;
        const iterations = 3 * Math.max(t, keyLengthInWords);

        for (let k = 0; k < iterations; k++) {
            A = this.S[i] = this.rotateLeft(this.addMod(this.addMod(this.S[i], A), B), 3n);

            const shiftVal = this.addMod(A, B);
            B = L[j] = this.rotateLeft(this.addMod(this.addMod(L[j], A), B), shiftVal);

            i = (i + 1) % t;
            j = (j + 1) % keyLengthInWords;
        }
    }

    private encryptBlock(block: Uint8Array): Uint8Array {
        const u = this.w / 8;
        let A = this.bytesToWord(block.slice(0, u));
        let B = this.bytesToWord(block.slice(u, 2 * u));

        A = this.addMod(A, this.S[0]);
        B = this.addMod(B, this.S[1]);

        for (let i = 1; i <= this.r; i++) {
            A = this.addMod(this.rotateLeft(this.xor(A, B), B), this.S[2 * i]);
            B = this.addMod(this.rotateLeft(this.xor(B, A), A), this.S[2 * i + 1]);
        }

        const result = new Uint8Array(this.blockSize);
        this.wordToBytes(A, u).forEach((byte, idx) => result[idx] = byte);
        this.wordToBytes(B, u).forEach((byte, idx) => result[idx + u] = byte);
        return result;
    }

    private decryptBlock(block: Uint8Array): Uint8Array {
        const u = this.w / 8;
        let A = this.bytesToWord(block.slice(0, u));
        let B = this.bytesToWord(block.slice(u, 2 * u));

        for (let i = this.r; i >= 1; i--) {
            const B_old = this.xor(this.rotateRight(this.subMod(B, this.S[2 * i + 1]), A), A);
            const A_old = this.xor(this.rotateRight(this.subMod(A, this.S[2 * i]), B_old), B_old);

            A = A_old;
            B = B_old;
        }

        B = this.subMod(B, this.S[1]);
        A = this.subMod(A, this.S[0]);

        const result = new Uint8Array(this.blockSize);
        this.wordToBytes(A, u).forEach((byte, idx) => result[idx] = byte);
        this.wordToBytes(B, u).forEach((byte, idx) => result[idx + u] = byte);
        return result;
    }

    encryptCBC(plaintext: Uint8Array, key: Uint8Array, iv: Uint8Array): Uint8Array {
        this.setupKey(key);

        const paddedData = this.addPadding(plaintext);
        const numBlocks = paddedData.length / this.blockSize;
        const ciphertext = new Uint8Array(paddedData.length + this.blockSize);

        const encryptedIV = this.encryptBlock(iv);
        ciphertext.set(encryptedIV, 0);

        let previousBlock = iv;
        for (let i = 0; i < numBlocks; i++) {
            const block = paddedData.slice(i * this.blockSize, (i + 1) * this.blockSize);
            const xoredBlock = this.xorBlocks(block, previousBlock);
            const encryptedBlock = this.encryptBlock(xoredBlock);
            ciphertext.set(encryptedBlock, (i + 1) * this.blockSize);
            previousBlock = encryptedBlock;
        }

        return ciphertext;
    }

    decryptCBC(ciphertext: Uint8Array, key: Uint8Array): Uint8Array {
        this.setupKey(key);

        const encryptedIV = ciphertext.slice(0, this.blockSize);
        const iv = this.decryptBlock(encryptedIV);

        const numBlocks = (ciphertext.length - this.blockSize) / this.blockSize;
        const plaintext = new Uint8Array(numBlocks * this.blockSize);

        let previousBlock = iv;
        for (let i = 0; i < numBlocks; i++) {
            const block = ciphertext.slice((i + 1) * this.blockSize, (i + 2) * this.blockSize);
            const decryptedBlock = this.decryptBlock(block);
            const xoredBlock = this.xorBlocks(decryptedBlock, previousBlock);
            plaintext.set(xoredBlock, i * this.blockSize);
            previousBlock = block;
        }

        return this.removePadding(plaintext);
    }

    private rotateLeft(value: bigint, shift: bigint): bigint {
        const s = (shift % this.wBigInt + this.wBigInt) % this.wBigInt;
        if (s === 0n) return value;
        return ((value << s) | (value >> (this.wBigInt - s))) & this.mask;
    }

    private rotateRight(value: bigint, shift: bigint): bigint {
        const s = (shift % this.wBigInt + this.wBigInt) % this.wBigInt;
        if (s === 0n) return value;
        return ((value >> s) | (value << (this.wBigInt - s))) & this.mask;
    }

    private addMod(a: bigint, b: bigint): bigint {
        return (a + b) & this.mask;
    }

    private subMod(a: bigint, b: bigint): bigint {
        return (a - b) & this.mask;
    }

    private xor(a: bigint, b: bigint): bigint {
        return (a ^ b) & this.mask;
    }

    private bytesToWord(bytes: Uint8Array): bigint {
        let word = 0n;
        for (let i = 0; i < bytes.length; i++) {
            word = word | (BigInt(bytes[i]) << BigInt(i * 8));
        }
        return word;
    }

    private wordToBytes(word: bigint, numBytes: number): Uint8Array {
        const bytes = new Uint8Array(numBytes);
        for (let i = 0; i < numBytes; i++) {
            bytes[i] = Number((word >> BigInt(i * 8)) & 0xFFn);
        }
        return bytes;
    }


    private xorBlocks(block1: Uint8Array, block2: Uint8Array): Uint8Array {
        const result = new Uint8Array(block1.length);
        for (let i = 0; i < block1.length; i++) {
            result[i] = block1[i] ^ block2[i];
        }
        return result;
    }

    private addPadding(data: Uint8Array): Uint8Array {
        const paddingLength = this.blockSize - (data.length % this.blockSize);
        const paddedData = new Uint8Array(data.length + paddingLength);
        paddedData.set(data);
        for (let i = data.length; i < paddedData.length; i++) {
            paddedData[i] = paddingLength;
        }
        return paddedData;
    }

    private removePadding(data: Uint8Array): Uint8Array {
        if (data.length === 0) {
            throw new Error('Cannot remove padding from empty data');
        }
        const paddingLength = data[data.length - 1];
        if (paddingLength === 0 || paddingLength > this.blockSize) {
            throw new Error('Invalid padding');
        }
        for (let i = data.length - paddingLength; i < data.length; i++) {
            if (data[i] !== paddingLength) {
                throw new Error('Invalid padding bytes');
            }
        }
        return data.slice(0, data.length - paddingLength);
    }

    getBlockSize(): number {
        return this.blockSize;
    }
}