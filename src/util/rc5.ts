export class RC5Cipher {
    private w: number;
    private r: number;
    private b: number;
    private S: number[] = [];
    private blockSize: number;
    private P: number;
    private Q: number;

    constructor(w: number = 64, r: number = 8, b: number = 16) {
        this.w = w;
        this.r = r;
        this.b = b;
        this.blockSize = (2 * w) / 8;

        if (w === 16) {
            this.P = 0xB7E1;
            this.Q = 0x9E37;
        } else if (w === 32) {
            this.P = 0xB7E15163;
            this.Q = 0x9E3779B9;
        } else if (w === 64) {
            // Для 64-біт використовуємо тільки 32-біт (обмеження JavaScript)
            this.P = 0xB7E15162;
            this.Q = 0x9E3779B9;
        } else {
            throw new Error('Unsupported word size');
        }
    }

    private setupKey(key: Uint8Array): void {
        const u = this.w / 8;
        const c = Math.max(1, Math.ceil(this.b / u));
        const L: number[] = new Array(c).fill(0);

        // ВИПРАВЛЕНО: Правильна конвертація ключа (little-endian)
        for (let i = 0; i < this.b; i++) {
            const wordIndex = Math.floor(i / u);
            const bytePos = i % u;
            L[wordIndex] = (L[wordIndex] | (key[i] << (bytePos * 8))) >>> 0;
        }

        const t = 2 * (this.r + 1);
        this.S = new Array(t);
        this.S[0] = this.P;
        for (let i = 1; i < t; i++) {
            this.S[i] = this.addMod(this.S[i - 1], this.Q, this.w);
        }

        let A = 0, B = 0;
        let i = 0, j = 0;
        const iterations = 3 * Math.max(t, c);

        for (let k = 0; k < iterations; k++) {
            A = this.S[i] = this.rotateLeft(this.addMod(this.addMod(this.S[i], A, this.w), B, this.w), 3, this.w);
            B = L[j] = this.rotateLeft(this.addMod(this.addMod(L[j], A, this.w), B, this.w), this.addMod(A, B, this.w) % this.w, this.w);
            i = (i + 1) % t;
            j = (j + 1) % c;
        }
    }

    private encryptBlock(block: Uint8Array): Uint8Array {
        const u = this.w / 8;
        let A = this.bytesToWord(block.slice(0, u));
        let B = this.bytesToWord(block.slice(u, 2 * u));

        A = this.addMod(A, this.S[0], this.w);
        B = this.addMod(B, this.S[1], this.w);

        for (let i = 1; i <= this.r; i++) {
            A = this.addMod(this.rotateLeft(this.xor(A, B, this.w), B % this.w, this.w), this.S[2 * i], this.w);
            B = this.addMod(this.rotateLeft(this.xor(B, A, this.w), A % this.w, this.w), this.S[2 * i + 1], this.w);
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
            B = this.xor(this.rotateRight(this.subMod(B, this.S[2 * i + 1], this.w), A % this.w, this.w), A, this.w);
            A = this.xor(this.rotateRight(this.subMod(A, this.S[2 * i], this.w), B % this.w, this.w), B, this.w);
        }

        B = this.subMod(B, this.S[1], this.w);
        A = this.subMod(A, this.S[0], this.w);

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

    private rotateLeft(value: number, shift: number, wordSize: number): number {
        shift = shift % wordSize;
        const mask = this.getMask(wordSize);
        return ((value << shift) | (value >>> (wordSize - shift))) & mask;
    }

    private rotateRight(value: number, shift: number, wordSize: number): number {
        shift = shift % wordSize;
        const mask = this.getMask(wordSize);
        return ((value >>> shift) | (value << (wordSize - shift))) & mask;
    }

    private addMod(a: number, b: number, wordSize: number): number {
        const mask = this.getMask(wordSize);
        return ((a >>> 0) + (b >>> 0)) & mask;
    }

    private subMod(a: number, b: number, wordSize: number): number {
        const mask = this.getMask(wordSize);
        return ((a >>> 0) - (b >>> 0)) & mask;
    }

    private xor(a: number, b: number, wordSize: number): number {
        const mask = this.getMask(wordSize);
        return (a ^ b) & mask;
    }

    private getMask(wordSize: number): number {
        if (wordSize >= 32) {
            return 0xFFFFFFFF;
        }
        return (1 << wordSize) - 1;
    }

    // ВИПРАВЛЕНО: Little-endian конвертація
    private bytesToWord(bytes: Uint8Array): number {
        let word = 0;
        for (let i = 0; i < bytes.length; i++) {
            word = (word | (bytes[i] << (i * 8))) >>> 0;
        }
        return word;
    }

    // ВИПРАВЛЕНО: Little-endian конвертація
    private wordToBytes(word: number, numBytes: number): Uint8Array {
        const bytes = new Uint8Array(numBytes);
        for (let i = 0; i < numBytes; i++) {
            bytes[i] = (word >>> (i * 8)) & 0xFF;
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

        // Валідація padding
        if (paddingLength === 0 || paddingLength > this.blockSize) {
            throw new Error('Invalid padding');
        }

        // Перевірка всіх байтів padding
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