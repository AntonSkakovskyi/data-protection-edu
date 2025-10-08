export function generateRandomNumberSequence(m: number, a: number, c: number, x: number, n: number) {
    const result: number[] = [];
    let current = x;

    for (let i = 0; i < n; i++) {
        current = (a * current + c) % m;
        result.push(current);
    }

    return result;
}



export function findPeriodOfNumberSequence(m: number, a: number, c: number, x: number) {
    const seen = new Set<number>();
    let prev = x;

    let period = 0;

    while (true) {
        let current = (a * prev + c) % m;

        if (current === prev && period > 1) {
            return null
        }

        if (seen.has(current)) break;

        seen.add(current);
        period++;
    }

    return period;
}


export function test(m: number, a: number, c: number, x: number) {
    const result: number[] = []

    let prev = x;
    let period = 0;

    while (true) {
        let current = (a * prev + c) % m;

        if (current === prev && period > 1) {
            return null
        }

        if(result.findIndex(el => el === current) !== -1){
            return period
        }

        result.push(current);
        prev = current
        period++;
    }
}
