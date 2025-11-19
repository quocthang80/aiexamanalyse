import React from 'react';

const PdfIcon: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 24 24" 
        fill="currentColor" 
        className={className}
    >
        <path d="M8.267 3.493A3.75 3.75 0 0 0 5.25 6v12A3.75 3.75 0 0 0 9 21.75h6A3.75 3.75 0 0 0 18.75 18V9.75a3 3 0 0 0-.879-2.121l-3.379-3.379A3 3 0 0 0 12.379 3H9a3.75 3.75 0 0 0-.733.493ZM15 3.06a1.5 1.5 0 0 1 1.5 1.5v3.19a.75.75 0 0 0 .75.75H20.25a1.5 1.5 0 0 1 1.06.44l-3.379 3.379a2.25 2.25 0 0 1-1.591.66h-3.38a.75.75 0 0 1-.75-.75V3.06Z" clipRule="evenodd" />
        <path fillRule="evenodd" d="M3 7.5a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 0 1.5h-4.5A.75.75 0 0 1 3 7.5ZM3 12a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 0 1.5h-4.5A.75.75 0 0 1 3 12Zm0 4.5a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1-.75-.75Z" clipRule="evenodd" />
    </svg>
  );
};

export default PdfIcon;
