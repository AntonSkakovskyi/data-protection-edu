import React from 'react';
import classes from "../../App.module.scss";
import {saveSequenceToFile} from "../../util/saveSequenceToFile";
import {copyToClipboard} from "../../util/copyToClipboard";

interface SequenceProps {
    sequence: number[];
    period: number | string;
}

const Sequence: React.FC<SequenceProps> = ({ sequence, period }) => {
    if (sequence.length === 0) {
        return null;
    }

    return (
        <div>
            <div className={classes.header}>
                <div>
                    <h3 className={classes.title}>Period: {period}</h3>
                    <h3 className={classes.title}>Generated Sequence:</h3>
                </div>
                <div className={classes.buttons}>
                    <button className={classes.smallButton} onClick={() => copyToClipboard(sequence.join(', '))}>Copy</button>
                    <button className={classes.smallButton} onClick={() => saveSequenceToFile(sequence.join(', '))}>Download</button>
                </div>
            </div>
            <div className={classes.output}>
                {sequence.join(', ')}
            </div>
        </div>
    );
};

export default Sequence;