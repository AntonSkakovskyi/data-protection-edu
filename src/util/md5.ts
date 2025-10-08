interface State {
    A: number,
    B: number,
    C: number,
    D: number
}

function f(B: number, C: number , D: number , i: number){
    if(0 <= i  && i <= 15){
        return (B & C) | ((~B) & D)
    }
    if(16 <= i  && i <= 31){
        return (D & B) | ((~D) & C)
    }
    if(32 <= i  && i <= 47){
        return B ^ C ^ D
    }
    if(48 <= i  && i <= 63){
        return C ^ (B | (~D))
    }
}

function getCurrentIndex(i: number){
    if(0 <= i  && i < 16){
        return i % 16
    }
    if(16 <= i  && i < 32){
        return (5 * i + 1)% 16
    }
    if(32 <= i  && i < 48){
        return (3 * i + 5) % 16
    }
    if(48 <= i  && i < 64){
        return 7 * i % 16
    }
}

const state = {
    A: 0x67452301,
    B: 0xEFCDAB89,
    C: 0x98BADCFE,
    D: 0x10325476
};

const K: number[] = Array.from({length: 64}, (_, i) =>
    Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0
);

const r: number[] = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
];

export function getHashOfMessage(message: string){
    const preparedMessage = prepareMessage(message);
    const message512Blocks =  splitInto32BitWords(preparedMessage);

    let result = {...state};

    for(let block of message512Blocks){
        result = MD5(result, block);
    }

    return toHexString(result);
}

export function prepareMessage(message: string){
    const messageInBits = stringToBits(message)

    let preparedMessage = messageInBits + '1'

    while((preparedMessage.length % 512) !== 448){
        preparedMessage += '0'
    }

    const lengthInBits = numberToBitsLittleEndian(messageInBits.length);

    return preparedMessage + lengthInBits
}

function stringToBits(str: string): string {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(str);

    const bits = Array.from(bytes)
        .map(byte => byte.toString(2).padStart(8, "0"))
        .join("");

    return bits;
}

function numberToBitsLittleEndian(value: number): string {
    const len = BigInt(value);
    const bytes = [];

    for (let i = 0; i < 8; i++) {
        const byte = Number((len >> BigInt(i * 8)) & 0xFFn);
        bytes.push(byte.toString(2).padStart(8, "0"));
    }

    return bytes.join("");
}

function splitInto32BitWords(bits: string): number[][] {
    const blocks: number[][] = [];

    for (let i = 0; i < bits.length; i += 512) {
        const blockBits = bits.slice(i, i + 512);
        const words: number[] = [];

        for (let j = 0; j < 512; j += 32) {
            const wordBits = blockBits.slice(j, j + 32);

            let word = 0;
            for (let k = 0; k < 4; k++) {
                const byteBits = wordBits.slice(k * 8, (k + 1) * 8);
                const byte = parseInt(byteBits, 2);
                word |= (byte << (k * 8));
            }

            words.push(word >>> 0);
        }

        blocks.push(words);
    }

    return blocks;
}


function MD5(state: State, words: number[]){
    let currentState = {...state};

    for (let i = 0; i < 64; i++) {
        currentState = performIteration(currentState, i, words);
    }

    return {
        A: (state.A + currentState.A) >>> 0,
        B: (state.B + currentState.B) >>> 0,
        C: (state.C + currentState.C) >>> 0,
        D: (state.D + currentState.D) >>> 0
    };
}

function performIteration(currentState: State, i: number, words: number[]): State{
    const nextBHash = calculateNextBHash(currentState.A, currentState.B, currentState.C, currentState.D, i, words)
    return { A: currentState.D, B: nextBHash, C: currentState.B, D: currentState.C };
}


function calculateNextBHash(A: number, B: number, C: number , D: number, i: number, words: number[] ){
    const term = (f(B, C, D, i)! + A + words[getCurrentIndex(i)!]) >>> 0;

    return redBox(term, i, B);
}

function redBox(value: number, i: number, B: number){
    const term1 = (value + K[i]) >>> 0;

    const term2 = rotateLeft(term1, r[i])

    return (term2 + B) >>> 0;
}

function rotateLeft(value: number, shift: number): number {
    return ((value << shift) | (value >>> (32 - shift))) >>> 0;
}

function toHexString(state: State): string {
    const toLE = (n: number) => {
        const bytes = [];
        for (let i = 0; i < 4; i++) {
            bytes.push(((n >>> (i * 8)) & 0xFF).toString(16).padStart(2, '0'));
        }
        return bytes.join('');
    };

    return (toLE(state.A) + toLE(state.B) + toLE(state.C) + toLE(state.D)).toUpperCase();
}
