import React from 'react';
import classes from "./ErrorMessage.module.scss";

interface ErrorMessageProps {
    message: string;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({message}) => {
    return (
        <p className={classes.error}>
            {message}
        </p>
    );
};

export default ErrorMessage;