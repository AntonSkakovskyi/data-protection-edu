type Error = {
    name: string;
    message: string;
}

export function validateFormValues(m: number, a: number, c: number, x: number, n: number) {
    const errors:Error[] = [];

    if (m <= 0) errors.push({name: 'm', message: 'm must be greater than 0'});
    if (a < 0 || a > m) errors.push({name: 'a', message: 'a must be greater than 0 and less than m'});
    if (c < 0 || c > m) errors.push({name: 'c', message: 'c must be greater than 0 and less than m'});
    if (x < 0 || x > m) errors.push({name: 'x', message: 'x must be greater than 0 and less than m'});
    if (n < 1) errors.push({name: 'n', message: 'n must be greater than 0'});

    return errors
}