import React from 'react';

const DocxIcon: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 24 24" 
        fill="currentColor" 
        className={className}
    >
      <path fillRule="evenodd" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h6.75a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-.75.75H6a.75.75 0 0 0-.75.75v9.75a.75.75 0 0 0 .75.75h12a.75.75 0 0 0 .75-.75v-6.75a.75.75 0 0 1 1.5 0v6.75a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6Z" clipRule="evenodd" />
      <path fillRule="evenodd" d="M14.25 5.25a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0V6.56l-3.22 3.22a.75.75 0 1 1-1.06-1.06l3.22-3.22H15a.75.75 0 0 1-.75-.75Z" clipRule="evenodd" />
    </svg>
  );
};

export default DocxIcon;
