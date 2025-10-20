import React, { useState } from 'react';
import { MD5Hasher } from "../util/md5";
import classes from "../App.module.scss";
import Input from "../components/Input/Input";
import { saveSequenceToFile } from "../util/saveSequenceToFile";
import { copyToClipboard } from "../util/copyToClipboard";

type TabType = 'text' | 'file' | 'verify';

const DataGuard = () => {
    const [activeTab, setActiveTab] = useState<TabType>('text');

    const [text, setText] = useState<string>('');
    const [textResult, setTextResult] = useState<string>('');
    const [isTextLoading, setIsTextLoading] = useState<boolean>(false);

    const [file, setFile] = useState<File | null>(null);
    const [fileResult, setFileResult] = useState<string>('');
    const [isFileLoading, setIsFileLoading] = useState<boolean>(false);

    const [MD5Hash, setMD5Hash] = useState<string>('');
    const [resultOfComparing, setResultOfComparing] = useState<boolean | null>(null);
    const [fileToCompare, setFileCompare] = useState<File | null>(null);
    const [isComparingLoading, setIsComparingLoading] = useState<boolean>(false);

    function handleTextChange(value: string) {
        setText(value);
        setTextResult('');
    }

    function onTextGenerate() {
        if (!text.trim()) {
            alert('Please enter some text');
            return;
        }

        setIsTextLoading(true);
        setTextResult('');

        try {
            const encoder = new TextEncoder();
            const messageBytes = encoder.encode(text);

            const hasher = new MD5Hasher();
            hasher.addChunk(messageBytes);
            const hash = hasher.finalize();

            setTextResult(hash);
        } catch (error) {
            console.error('Error generating hash:', error);
            alert('Error generating hash. Please try again.');
        } finally {
            setIsTextLoading(false);
        }
    }

    function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        setFile(selectedFile);
        setFileResult('');
        setIsFileLoading(true);

        const hasher = new MD5Hasher();
        const chunkSize = 1024 * 1024; // 1 MB
        let offset = 0;

        const reader = new FileReader();

        reader.onload = (ev) => {
            try {
                const chunk = new Uint8Array(ev.target?.result as ArrayBuffer);
                hasher.addChunk(chunk);
                offset += chunk.byteLength;

                if (offset < selectedFile.size) {
                    readNextChunk();
                } else {
                    const hash = hasher.finalize();
                    setFileResult(hash);
                    setIsFileLoading(false);
                }
            } catch (error) {
                console.error('Error processing file:', error);
                setIsFileLoading(false);
                alert('Error processing file. Please try again.');
            }
        };

        reader.onerror = () => {
            console.error('Error reading file');
            setIsFileLoading(false);
            alert('Error reading file. Please try again.');
        };

        function readNextChunk() {
            const slice = selectedFile!.slice(offset, offset + chunkSize);
            reader.readAsArrayBuffer(slice);
        }

        readNextChunk();
    }

    function handleHashChange(value: string) {
        setMD5Hash(value);
        setResultOfComparing(null);
    }

    function onFileSelectToCompare(e: React.ChangeEvent<HTMLInputElement>) {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        setFileCompare(selectedFile);
        setResultOfComparing(null);
    }

    async function onCompare() {
        if (!fileToCompare) {
            alert('Please select a file to compare');
            return;
        }
        if (MD5Hash.trim() === '') {
            alert('Please enter an MD5 hash');
            return;
        }

        setIsComparingLoading(true);
        setResultOfComparing(null);

        try {
            const hasher = new MD5Hasher();
            const chunkSize = 1024 * 1024; // 1 MB
            let offset = 0;

            const readNextChunk = (): Promise<void> => {
                return new Promise((resolve, reject) => {
                    const slice = fileToCompare.slice(offset, offset + chunkSize);
                    const reader = new FileReader();

                    reader.onload = (ev) => {
                        try {
                            const chunk = new Uint8Array(ev.target?.result as ArrayBuffer);
                            hasher.addChunk(chunk);
                            offset += chunk.byteLength;

                            if (offset < fileToCompare.size) {
                                resolve(readNextChunk());
                            } else {
                                const hash = hasher.finalize();
                                setResultOfComparing(hash === MD5Hash.trim());
                                setIsComparingLoading(false);
                                resolve();
                            }
                        } catch (error) {
                            reject(error);
                        }
                    };

                    reader.onerror = () => reject(reader.error);
                    reader.readAsArrayBuffer(slice);
                });
            };

            await readNextChunk();
        } catch (error) {
            console.error('Error comparing file:', error);
            setIsComparingLoading(false);
            alert('Error comparing file. Please try again.');
        }
    }

    const renderTabContent = () => {
        switch (activeTab) {
            case 'text':
                return (
                    <div className={classes.tabContent}>
                        <div className={classes.formSection}>
                            <Input
                                name="text"
                                label="Input text"
                                value={text}
                                onChange={handleTextChange}
                            />
                            <button
                                onClick={onTextGenerate}
                                className={classes.button}
                                disabled={isTextLoading}
                            >
                                {isTextLoading ? "Generating..." : "Generate hash"}
                            </button>
                        </div>

                        {(textResult || isTextLoading) && (
                            <div className={classes.resultSection}>
                                <h4 className={classes.resultTitle}>Result:</h4>
                                <div className={classes.resultContainer}>
                                    <span className={classes.output}>
                                        {isTextLoading ? "Calculating hash..." : textResult}
                                    </span>
                                    {textResult && (
                                        <div className={classes.buttons}>
                                            <button
                                                className={classes.smallButton}
                                                onClick={() => copyToClipboard(textResult)}
                                            >
                                                Copy
                                            </button>
                                            <button
                                                className={classes.smallButton}
                                                onClick={() => saveSequenceToFile(textResult)}
                                            >
                                                Download
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                );

            case 'file':
                return (
                    <div className={classes.tabContent}>
                        <div className={classes.formSection}>
                            <label className={classes.label}>Choose file to hash</label>
                            <input
                                type="file"
                                className={classes.input}
                                onChange={onFileSelect}
                            />
                            {file && <p className={classes.fileInfo}>Selected: {file.name}</p>}
                        </div>

                        {(fileResult || isFileLoading) && (
                            <div className={classes.resultSection}>
                                <h4 className={classes.resultTitle}>Result:</h4>
                                <div className={classes.resultContainer}>
                                    <span className={classes.output}>
                                        {isFileLoading ? "Calculating hash..." : fileResult}
                                    </span>
                                    {fileResult && (
                                        <div className={classes.buttons}>
                                            <button
                                                className={classes.smallButton}
                                                onClick={() => copyToClipboard(fileResult)}
                                            >
                                                Copy
                                            </button>
                                            <button
                                                className={classes.smallButton}
                                                onClick={() => saveSequenceToFile(fileResult)}
                                            >
                                                Download
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                );

            case 'verify':
                return (
                    <div className={classes.tabContent}>
                        <div className={classes.formSection}>
                            <Input
                                name="md5hash"
                                label="Input MD5 hash"
                                value={MD5Hash}
                                onChange={handleHashChange}
                            />

                            <label className={classes.label}>Choose file to verify</label>
                            <input
                                type="file"
                                className={classes.input}
                                onChange={onFileSelectToCompare}
                            />
                            {fileToCompare && <p className={classes.fileInfo}>Selected: {fileToCompare.name}</p>}

                            <button
                                onClick={onCompare}
                                className={classes.button}
                                disabled={isComparingLoading || !fileToCompare || !MD5Hash.trim()}
                            >
                                {isComparingLoading ? "Verifying..." : "Verify file integrity"}
                            </button>
                        </div>

                        {resultOfComparing !== null && (
                            <div className={classes.resultSection}>
                                <h4 className={classes.resultTitle}>Verification Result:</h4>
                                <span className={`${classes.output} ${resultOfComparing ? classes.success : classes.error}`}>
                                    {resultOfComparing ? '✅ File is correct' : '❌ File is corrupted'}
                                </span>
                            </div>
                        )}
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <>
            <h2 className={classes.title}>Data Integrity Guard</h2>

            <div className={classes.tabNavigation}>
                <button
                    className={`${classes.tabButton} ${activeTab === 'text' ? classes.activeTab : ''}`}
                    onClick={() => setActiveTab('text')}
                >
                    Text Hash
                </button>
                <button
                    className={`${classes.tabButton} ${activeTab === 'file' ? classes.activeTab : ''}`}
                    onClick={() => setActiveTab('file')}
                >
                    File Hash
                </button>
                <button
                    className={`${classes.tabButton} ${activeTab === 'verify' ? classes.activeTab : ''}`}
                    onClick={() => setActiveTab('verify')}
                >
                    Verify File
                </button>
            </div>

            <div className={classes.tabContentWrapper}>
                {renderTabContent()}
            </div>
        </>
    );
};

export default DataGuard;