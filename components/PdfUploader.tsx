import React, { useState, useCallback, useRef } from 'react';
import Spinner from './Spinner';
import UploadIcon from './UploadIcon';

interface PdfUploaderProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
  disabled: boolean;
}

const PdfUploader: React.FC<PdfUploaderProps> = ({ onFileSelect, isLoading, disabled }) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      if(e.dataTransfer.files[0].type === "application/pdf") {
          onFileSelect(e.dataTransfer.files[0]);
      } else {
        // You could add a user-facing error message here
        console.error("Invalid file type. Please upload a PDF.");
      }
    }
  }, [onFileSelect]);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        onFileSelect(e.target.files[0]);
    }
  };
  
  const handleClick = () => {
      inputRef.current?.click();
  }

  const baseClasses = "relative flex flex-col items-center justify-center w-full p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-200";
  const stateClasses = isDragActive 
    ? "border-sky-500 bg-sky-50 dark:bg-sky-900/30" 
    : "border-slate-300 dark:border-slate-600 hover:border-sky-400 dark:hover:border-sky-500 hover:bg-slate-50 dark:hover:bg-slate-700/50";
  const disabledClasses = disabled ? "opacity-50 cursor-not-allowed" : "";

  return (
    <div
      className={`${baseClasses} ${stateClasses} ${disabledClasses}`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept="application/pdf"
        onChange={handleChange}
        disabled={disabled}
      />
      {isLoading ? (
        <div className="text-center">
            <Spinner />
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Đang trích xuất văn bản...</p>
        </div>
      ) : (
        <div className="text-center">
            <UploadIcon className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500" />
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-sky-600 dark:text-sky-400">Nhấp để tải lên</span> hoặc kéo thả
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Chỉ nhận file PDF</p>
        </div>
      )}
    </div>
  );
};

export default PdfUploader;
