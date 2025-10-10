import React, { useState } from 'react';
import {MD5Hasher} from "../util/md5";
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
        if (!text) return;
        setIsLoading(true);

        const encoder = new TextEncoder();
        const messageBytes = encoder.encode(text);

        const hasher = new MD5Hasher();
        hasher.addChunk(messageBytes);
        const hash = hasher.finalize();

        setResult(hash);
        setIsLoading(false);
    }


    function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        setFileName(file.name);
        setIsLoading(true);

        const hasher = new MD5Hasher();
        const chunkSize = 1024 * 1024; // 1 MB
        let offset = 0;

        const reader = new FileReader();

        reader.onload = (ev) => {
            const chunk = new Uint8Array(ev.target?.result as ArrayBuffer);
            hasher.addChunk(chunk);
            offset += chunk.byteLength;

            if (offset < file.size) {
                readNextChunk();
            } else {
                const hash = hasher.finalize();
                setResult(hash);
                setIsLoading(false);
            }
        };

        function readNextChunk() {
            const slice = file!.slice(offset, offset + chunkSize);
            reader.readAsArrayBuffer(slice);
        }

        readNextChunk();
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
