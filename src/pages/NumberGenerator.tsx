import React, {useState} from 'react';
import {validateFormValues} from "../util/validateFormValues";
import {generateRandomNumberSequence} from "../util/pseodoNumberGenerator";
import FormSection from "../components/FormSection/FormSection";
import Sequence from "../components/Sequence/Sequence";
import classes from "../App.module.scss";

export type GeneratorFormData = {
    m: string;
    a: string;
    c: string;
    x: string;
    n: string;
};

export type FormErrors = {
    [key: string]: string;
};

const initValue = {
    m: '2**30-1',
    a: '17**3',
    c: '10946',
    x: '29',
    n: '',
}

const NumberGenerator = () => {
    const [formData, setFormData] = useState<GeneratorFormData>(initValue);
    const [errors, setErrors] = useState<FormErrors>({});
    const [sequence, setSequence] = useState<number[]>([]);
    const [period, setPeriod] = useState<number | string>(0);

    const handleInputChange = (value: string, name: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, 'general': '' }));

        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };


    const handleGenerate = () => {
        setErrors({});

        try {
            const calculatedM = eval(formData.m);
            const calculatedA = eval(formData.a);
            const calculatedC = eval(formData.c);
            const calculatedX = eval(formData.x);
            const calculatedN = eval(formData.n);

            const validationErrors = validateFormValues(calculatedM, calculatedA, calculatedC, calculatedX, calculatedN);

            if (validationErrors.length === 0) {
                const newSequence = generateRandomNumberSequence(calculatedM, calculatedA, calculatedC, calculatedX, calculatedN);
                const finalPeriod = period === null ? 'no period' : period
                setPeriod(finalPeriod)
                setSequence(newSequence);
            } else {
                const errorMap = validationErrors.reduce<FormErrors>((acc, error) => {
                    acc[error.name] = error.message;
                    return acc;
                }, {});
                setErrors(errorMap);
                setSequence([]);
            }
        } catch (error) {
            setErrors({ general: 'Incorrect format of input' });
        }
    };

    return (
        <>
            <h2 className={classes.title}>Pseudo-random number generator</h2>
            <FormSection
                formData={formData}
                errors={errors}
                onInputChange={handleInputChange}
                onGenerate={handleGenerate}
            />
            <span className={classes.divider}></span>
            <Sequence period={period} sequence={sequence} />
        </>
    );
};

export default NumberGenerator;