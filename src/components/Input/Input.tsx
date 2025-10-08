import React from 'react';
import classes from "./Input.module.scss";
import ErrorMessage from "../ErrorMessage/ErrorMessage";

interface InputProps {
    name?: string;
    label: string;
    value?: string;
    type?: string;
    error?: string;
    onChange: (value: string) => void;
}

const Input: React.FC<InputProps> = ({name, label, value, type = 'text', error, onChange}) => {
    return (
        <div className={classes.container}>
            <label htmlFor={name} className={classes.label}>{label}</label>
            <input className={classes.input} id={name} type={type} value={value} onChange={(e) => onChange(e.target.value)}/>
            {error && <ErrorMessage message={error}/>}
        </div>
    );
};

export default Input;