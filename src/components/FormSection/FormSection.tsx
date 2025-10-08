import React from 'react';
import Input from '../Input/Input';
import classes from "./FormSection.module.scss";
import styles from "../../App.module.scss";
import ErrorMessage from "../ErrorMessage/ErrorMessage";
import {FormErrors, GeneratorFormData} from "../../pages/NumberGenerator";

interface FormSectionProps {
    formData: GeneratorFormData;
    errors: FormErrors;
    onInputChange: (value: string, name: string) => void;
    onGenerate: () => void;
}

const formFields = [
    { name: 'm' as keyof GeneratorFormData, label: 'Comparison module' },
    { name: 'a' as keyof GeneratorFormData, label: 'Multiplier' },
    { name: 'c' as keyof GeneratorFormData, label: 'Increase' },
    { name: 'x' as keyof GeneratorFormData, label: 'Initial value' },
    { name: 'n' as keyof GeneratorFormData, label: 'Sequence length' },
];

const FormSection: React.FC<FormSectionProps> = ({
    formData,
    errors,
    onInputChange,
    onGenerate
}) => {
    return (
        <div className={classes.container} onKeyDown={(e) => { if (e.key === 'Enter') onGenerate(); }}>
            <div className={classes.values}>
                {formFields.map(field => (
                    <Input
                        value={formData[field.name]}
                        label={field.label}
                        name={field.name}
                        error={errors[field.name]}
                        onChange={(value) => onInputChange(value, field.name)}
                    />
                ))}
            </div>
            {errors.general && <ErrorMessage message={errors.general}/>}
            <button onClick={onGenerate} className={styles.button}>Generate sequence</button>
        </div>
    );
};

export default FormSection;
