import React, { useState } from 'react';
import { RC5Cipher } from "../util/rc5";
import { deriveKeyFromPassphrase } from "../util/rc5KeyDerivation";
import { rc5IVGenerator } from "../util/rc5IVGenerator";
import classes from "../App.module.scss";
import Input from "../components/Input/Input";

type OperationType = 'encrypt' | 'decrypt';

const RC5CipherComponent = () => {
    const [operationType, setOperationType] = useState<OperationType>('encrypt');
    const [passphrase, setPassphrase] = useState<string>('');
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);

    const [wordSize, setWordSize] = useState<number>(64);
    const [rounds, setRounds] = useState<number>(8);
    const [keyLength, setKeyLength] = useState<number>(16);

    const [resultMessage, setResultMessage] = useState<string>('');
    const [resultType, setResultType] = useState<'success' | 'error' | null>(null);

    function handlePassphraseChange(value: string) {
        setPassphrase(value);
        setResultMessage('');
        setResultType(null);
    }

    function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;
        setFile(selectedFile);
        setResultMessage('');
        setResultType(null);
    }

    async function handleProcess() {
        if (!passphrase.trim()) {
            setResultMessage('Please enter a passphrase');
            setResultType('error');
            return;
        }

        if (!file) {
            setResultMessage('Please select a file');
            setResultType('error');
            return;
        }

        setIsProcessing(true);
        setResultMessage('');
        setResultType(null);

        try {
            const fileBuffer = await file.arrayBuffer();
            const fileData = new Uint8Array(fileBuffer);

            // ВИПРАВЛЕНО: параметр b має бути keyLength, а не передаватись окремо
            const key = deriveKeyFromPassphrase(passphrase, keyLength);

            console.log('Key length:', key.length, 'bytes');
            console.log('Word size:', wordSize, 'bits');
            console.log('Rounds:', rounds);

            const cipher = new RC5Cipher(wordSize, rounds, keyLength);

            let resultData: Uint8Array;
            let resultFilename: string;

            if (operationType === 'encrypt') {
                const iv = rc5IVGenerator(cipher.getBlockSize());
                console.log('IV:', iv);
                console.log('Block size:', cipher.getBlockSize());

                resultData = cipher.encryptCBC(fileData, key, iv);

                const baseName = file.name.split('.')[0];
                const extension = file.name.split('.').pop();
                resultFilename = `${baseName}_encrypted.${extension}`;

                setResultMessage(`File encrypted successfully! IV generated and stored in the first block.`);
            } else {
                console.log('Decrypting file of size:', fileData.length);

                resultData = cipher.decryptCBC(fileData, key);

                const baseName = file.name.replace('_encrypted', '');
                resultFilename = `${baseName.split('.')[0]}_decrypted.${baseName.split('.').pop()}`;

                setResultMessage('File decrypted successfully!');
            }

            downloadFile(resultData, resultFilename);
            setResultType('success');

        } catch (error) {
            console.error('Error processing file:', error);
            setResultMessage(`Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`);
            setResultType('error');
        } finally {
            setIsProcessing(false);
        }
    }

    function downloadFile(data: Uint8Array, filename: string) {
        const blob = new Blob([data], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    return (
        <>
            <h2 className={classes.title}>RC5 File Cipher</h2>

            <div className={classes.tabNavigation}>
                <button
                    className={`${classes.tabButton} ${operationType === 'encrypt' ? classes.activeTab : ''}`}
                    onClick={() => setOperationType('encrypt')}
                >
                    Encrypt
                </button>
                <button
                    className={`${classes.tabButton} ${operationType === 'decrypt' ? classes.activeTab : ''}`}
                    onClick={() => setOperationType('decrypt')}
                >
                    Decrypt
                </button>
            </div>

            <div className={classes.tabContent}>
                <div className={classes.formSection}>
                    <h3 className={classes.subtitle}>RC5 Parameters</h3>

                    <div className={classes.parameterRow}>
                        <label className={classes.label}>
                            Word Size (w), bits:
                            <select
                                className={classes.numberInput}
                                value={wordSize}
                                onChange={(e) => setWordSize(Number(e.target.value))}
                            >
                                <option value={16}>16</option>
                                <option value={32}>32</option>
                                <option value={64}>64</option>
                            </select>
                        </label>

                        <label className={classes.label}>
                            Rounds (r):
                            <input
                                type="number"
                                className={classes.numberInput}
                                value={rounds}
                                onChange={(e) => setRounds(Number(e.target.value))}
                                min={1}
                                max={255}
                            />
                        </label>


                        <label className={classes.label}>
                            Key Length (b), bytes:
                            <input
                                type="number"
                                className={classes.numberInput}
                                value={keyLength}
                                onChange={(e) => setKeyLength(Number(e.target.value))}
                                min={1}
                                max={255}
                            />
                        </label>
                    </div>

                    <span className={classes.divider}></span>

                    <Input
                        name="passphrase"
                        label="Passphrase"
                        value={passphrase}
                        onChange={handlePassphraseChange}
                        type="password"
                    />

                    <label className={classes.label}>
                        Select file to {operationType}:
                        <input
                            type="file"
                            className={classes.input}
                            onChange={handleFileSelect}
                        />
                    </label>
                    {file && <p className={classes.fileInfo}>Selected: {file.name} ({(file.size / 1024).toFixed(2)} KB)</p>}

                    <button
                        onClick={handleProcess}
                        className={classes.button}
                        disabled={isProcessing || !passphrase.trim() || !file}
                    >
                        {isProcessing
                            ? `${operationType === 'encrypt' ? 'Encrypting' : 'Decrypting'}...`
                            : `${operationType === 'encrypt' ? 'Encrypt' : 'Decrypt'} File`
                        }
                    </button>
                </div>
                {resultMessage && (
                    <div className={classes.resultSection}>
                        <h4 className={classes.resultTitle}>Result:</h4>
                        <span className={`${classes.output} ${resultType === 'success' ? classes.success : classes.error}`}>
                            {resultType === 'success' ? '✅ ' : '❌ '}
                            {resultMessage}
                        </span>
                    </div>
                )}
            </div>
        </>
    );
};

export default RC5CipherComponent;