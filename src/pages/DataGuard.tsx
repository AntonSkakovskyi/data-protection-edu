import React, { useState } from 'react';
import { getHashOfMessage } from "../util/md5";
import classes from "../App.module.scss";
import Input from "../components/Input/Input";
import { saveSequenceToFile } from "../util/saveSequenceToFile";
import { copyToClipboard } from "../util/copyToClipboard";

const DataGuard = () => {
    const [text, setText] = useState<string>('');
    const [result, setResult] = useState<string>('');
    const [fileName, setFileName] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false)

    function handleInputChange(value: string) {
        setText(value);
        setResult('');
    }

    function onGenerate() {
        setIsLoading(true)

        const result = getHashOfMessage(text);
        setResult(result);
        setIsLoading(false)

    }

    function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        setFileName(file.name);

        const reader = new FileReader();

        setIsLoading(true)

        reader.onload = (ev) => {
            const content = ev.target?.result as string;
            const hash = getHashOfMessage(content);
            setResult(hash);
            setIsLoading(false)
        };
        reader.readAsText(file);
    }


    return (
        <>
            <h2 className={classes.title}>Data integrity guard</h2>

            <div className={classes.formSection}>
                <Input name={text} label="Input text" value={text} onChange={handleInputChange}/>
                <button onClick={onGenerate} className={classes.button}>Generate hash</button>
            </div>

            <span className={classes.divider}></span>

            <div className={classes.formSection}>
                <label className={classes.label}>Choose file</label>
                <input
                    type="file"
                    className={classes.input}
                    onChange={onFileSelect}
                />
                {fileName && <p>Selected: {fileName}</p>}
            </div>



            <span className={classes.divider}></span>

            <div className={classes.header}>
                <div>
                    <h3 className={classes.title}>Result:</h3>
                </div>
                <div className={classes.buttons}>
                    <button className={classes.smallButton} onClick={() => copyToClipboard(result)}>Copy</button>
                    <button className={classes.smallButton} onClick={() => saveSequenceToFile(result)}>Download</button>
                </div>
            </div>

            <span className={classes.output}>{isLoading? "Loading..." : result}</span>
        </>
    );
};

export default DataGuard;
